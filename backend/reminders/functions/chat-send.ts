// chat-send: customer -> Matt message from the in-app chat page. Verifies the
// caller's user JWT, rate limits (10/min, 200/day per user, DB-side counts),
// inserts through RLS with the caller's token (so the is_member check stays in
// the database).
//
// Two paths after the insert:
// - Businesses on MATT_ALLOWLIST (slice 1, team/SPEC.md): the translator. Log
//   the message in inbound_messages, ask Claude Haiku for actions with one
//   forced tool, validate every action in code, apply with the service role,
//   record the parse, and post Matt's reply into messages. No desk email.
// - Everyone else: unchanged. Notify the desk email via Resend with minimal
//   content (no customer message text leaves the database), and for the owner
//   account the frozen reply lane relay (best-effort, off today).
import { createClient } from "jsr:@supabase/supabase-js@2";

// ---------------------------------------------------------------------------
// Slice 1 settings. Status values are pending Oscar's live constraint check.
// ---------------------------------------------------------------------------
export const MATT_ALLOWLIST = ["c91e6dbc-7cba-479d-8c8d-ea2ffd84967e"]; // Jake's business
export const OWNER_USER_ID = "80f2d1a2-7634-40e8-abf6-904e0aae73b4";
export const MODEL = "claude-haiku-4-5";
export const PARSER_VERSION = "matt-llm-v1";
export const DAILY_MODEL_LIMIT = 50;
export const MAX_ACTIONS = 5;
export const TZ = "America/Chicago";
export const VALUES = {
  createdBy: "matt",
  jobOpen: "open",
  quoteOpen: "open",
  quoteClosed: ["won", "lost"],
  noteStatus: "pending", // live CHECK allows pending or confirmed (Oscar, PR #39)
};
export const FAIL_REPLY = "Got your message. I couldn't file it just now.";
export const LIMIT_REPLY = "Got your message. I'll file it tomorrow.";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface Ctx {
  now: { date: string; time: string; weekday: string };
  calendar_items: { id: string; title: string; due_date: string; due_time: string | null; completed?: boolean }[];
  customers: { id: string; name: string }[];
  jobs: { id: string; title: string; customer_id: string | null; status?: string }[];
  quotes: { id: string; job_id: string | null; customer_id: string | null; amount_cents: number | null; state: string; quoted_at: string }[];
  recent: { direction: string; body: string }[];
}
export type Action = Record<string, any> & { type: string };

// ---------------------------------------------------------------------------
// Pure helpers (tested by team/tests/run-owner-texts.ts)
// ---------------------------------------------------------------------------
export function localNow(d: Date): Ctx["now"] {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "long",
  }).formatToParts(d).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}`, weekday: parts.weekday };
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function validDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function validTime(s: unknown): s is string {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

// Numbers as written in the owner's text, with $ and commas removed.
export function numbersIn(text: string): number[] {
  return (text.replace(/[$,]/g, "").match(/\d+(?:\.\d+)?/g) || []).map(Number);
}

// Spec: keep amount_cents only if amount_cents / 100 appears in the text.
export function amountInText(cents: unknown, text: string): boolean {
  if (typeof cents !== "number" || !Number.isInteger(cents) || cents <= 0) return false;
  return numbersIn(text).some((n) => Math.round(n * 100) === cents);
}

// Every dollar figure in a written field must be one the owner texted.
export function dollarsInText(field: string, text: string): boolean {
  const figs = (field.match(/\$\s?\d[\d,]*(?:\.\d+)?/g) || []).map((f) => Number(f.replace(/[$,\s]/g, "")));
  const said = numbersIn(text);
  return figs.every((f) => said.includes(f));
}

// A name is kept only if each word of it was texted or is already a known customer.
export function nameInText(name: string, text: string): boolean {
  const t = text.toLowerCase();
  const words = name.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every((w) => t.includes(w));
}

// Words that mean the owner is changing an existing item's day or time.
export const CHANGE_WORDS = /\b(move[sd]?|moving|change[sd]?|changing|instead|actually|cancel+(ed|ing)?|reschedul\w*|push(ed)?|bump(ed)?|switch(ed)?|postpone[sd]?|make it)\b/i;

const str = (v: unknown, max = 300) => typeof v === "string" && v.trim() ? v.trim().slice(0, max) : "";

// Validate in code, not in the model. Returns the actions to apply and the
// ones dropped with a reason. "new:N" refers to the create_customer or
// create_job at position N in the same list.
export function validateActions(raw: unknown, ctx: Ctx, text: string): { kept: Action[]; dropped: { action: unknown; why: string }[]; beside: Ctx["calendar_items"] } {
  const kept: Action[] = [];
  const dropped: { action: unknown; why: string }[] = [];
  const kept_beside: Ctx["calendar_items"] = []; // existing items left in place by a move without a change word
  const keptAt = new Set<number>();
  const list = Array.isArray(raw) ? raw : [];
  const has = (rows: { id: string }[], id: unknown) => typeof id === "string" && rows.some((r) => r.id === id);
  const newRef = (id: unknown, type: string, upto: number) => {
    const m = typeof id === "string" ? /^new:(\d+)$/.exec(id) : null;
    if (!m) return false;
    const n = Number(m[1]);
    return n < upto && list[n]?.type === type && keptAt.has(n);
  };
  list.forEach((a: any, i: number) => {
    const before = kept.length;
    validateOne(a, i);
    if (kept.length > before) keptAt.add(i);
  });
  return { kept, dropped, beside: kept_beside };

  function validateOne(a: any, i: number) {
    const drop = (why: string) => dropped.push({ action: a, why });
    if (i >= MAX_ACTIONS) return drop("too many actions");
    if (!a || typeof a !== "object" || typeof a.type !== "string") return drop("bad shape");
    switch (a.type) {
      case "create_calendar_item": {
        const title = str(a.title, 200);
        if (!title) return drop("no title");
        if (!validDate(a.due_date)) return drop("bad date");
        if (a.due_time != null && !validTime(a.due_time)) return drop("bad time");
        if (!dollarsInText(title, text)) return drop("amount not in text");
        kept.push({ type: a.type, title, due_date: a.due_date, due_time: a.due_time ?? null, notes: str(a.notes, 500) || null });
        return;
      }
      case "update_calendar_item": {
        if (!has(ctx.calendar_items, a.id)) return drop("unknown calendar id");
        const k = ctx.calendar_items.find((c) => c.id === a.id)!;
        const out: Action = { type: a.type, id: a.id };
        if (a.due_date != null) { if (!validDate(a.due_date)) return drop("bad date"); out.due_date = a.due_date; }
        if (a.due_time != null) { if (!validTime(a.due_time)) return drop("bad time"); out.due_time = a.due_time; }
        if (str(a.title)) out.title = str(a.title, 200);
        if (Object.keys(out).length === 2) return drop("nothing to change");
        // Same values as already saved: nothing to do (T19).
        if (["due_date", "due_time", "title"].every((f) => out[f] === undefined || out[f] === (k as any)[f])) return;
        // Moving an item needs the owner to say so. Without a change word, a new
        // time is a new item and the existing one stays (T02).
        const moves = (out.due_date !== undefined && out.due_date !== k.due_date) || (out.due_time !== undefined && out.due_time !== k.due_time);
        if (moves && !CHANGE_WORDS.test(text)) {
          const nu = { type: "create_calendar_item", title: out.title || k.title, due_date: out.due_date ?? k.due_date, due_time: out.due_time ?? k.due_time, notes: null };
          const same = (c: { type?: string; due_date: string; due_time: string | null }) => c.due_date === nu.due_date && c.due_time === nu.due_time;
          if (!list.some((b: any) => b?.type === "create_calendar_item" && same({ due_date: b.due_date, due_time: b.due_time ?? null }))) kept.push(nu);
          kept_beside.push(k);
          return;
        }
        kept.push(out);
        return;
      }
      case "complete_calendar_item": {
        if (!has(ctx.calendar_items, a.id)) return drop("unknown calendar id");
        kept.push({ type: a.type, id: a.id });
        return;
      }
      case "create_customer": {
        const name = str(a.name, 120);
        if (!name || !nameInText(name, text)) return drop("name not in text");
        const phone = str(a.phone, 40);
        const address = str(a.address, 200);
        kept.push({
          type: a.type, name,
          phone: phone && text.includes(phone) ? phone : null,
          address: address && text.toLowerCase().includes(address.toLowerCase()) ? address : null,
        });
        return;
      }
      case "create_job": {
        const title = str(a.title, 200);
        if (!title) return drop("no title");
        const cid = a.customer_id ?? null;
        if (cid !== null && !has(ctx.customers, cid) && !newRef(cid, "create_customer", i)) return drop("unknown customer id");
        kept.push({ type: a.type, title, customer_id: cid });
        return;
      }
      case "create_quote": {
        const cid = a.customer_id ?? null, jid = a.job_id ?? null;
        if (cid !== null && !has(ctx.customers, cid) && !newRef(cid, "create_customer", i)) return drop("unknown customer id");
        if (jid !== null && !has(ctx.jobs, jid) && !newRef(jid, "create_job", i)) return drop("unknown job id");
        if (cid === null && jid === null) return drop("quote with no customer or job");
        let cents: number | null = null;
        if (a.amount_cents != null) {
          if (!amountInText(a.amount_cents, text)) return drop("amount not in text");
          cents = a.amount_cents;
        }
        kept.push({ type: a.type, customer_id: cid, job_id: jid, amount_cents: cents });
        return;
      }
      case "update_quote": {
        if (!has(ctx.quotes, a.id)) return drop("unknown quote id");
        if (!VALUES.quoteClosed.includes(a.state)) return drop("bad state");
        kept.push({ type: a.type, id: a.id, state: a.state });
        return;
      }
      case "create_note": {
        // Haiku sometimes puts a note's text in `notes`. Take it rather than lose a change order (T15, T22).
        const body = str(a.body, 2000) || str(a.notes, 2000);
        if (!body) return drop("empty note");
        // A note without a title keeps its body; the title is the body's first words.
        const title = str(a.title, 120) || body.split(/\s+/).slice(0, 6).join(" ").slice(0, 120);
        if (!dollarsInText(`${title} ${body}`, text)) return drop("amount not in text");
        kept.push({ type: a.type, title, body });
        return;
      }
      default:
        return drop("unknown type");
    }
  }
}

const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;
};

function savedBits(kept: Action[], ctx: Ctx): string[] {
  return kept.map((a) => {
    switch (a.type) {
      case "create_calendar_item": return `${a.title}, ${fmtDate(a.due_date)}${a.due_time ? " " + fmtTime(a.due_time) : ""}`;
      case "update_calendar_item": {
        const k = ctx.calendar_items.find((c) => c.id === a.id);
        return `moved ${a.title || k?.title}${a.due_date ? " to " + fmtDate(a.due_date) : ""}${a.due_time ? " " + fmtTime(a.due_time) : ""}`;
      }
      case "complete_calendar_item": return `${ctx.calendar_items.find((c) => c.id === a.id)?.title} marked done`;
      case "create_customer": return `new customer ${a.name}`;
      case "create_job": return `job ${a.title}`;
      case "create_quote": return a.amount_cents ? `quote $${(a.amount_cents / 100).toLocaleString("en-US")}` : "quote, no amount yet";
      case "update_quote": return `quote marked ${a.state}`;
      case "create_note": return `note: ${a.title}`;
      default: return "";
    }
  }).filter(Boolean);
}

// Used when an action was dropped: the reply states only what was saved.
export function savedReply(kept: Action[], ctx: Ctx): string {
  const bits = savedBits(kept, ctx);
  const head = bits.length ? `Saved: ${bits.join("; ")}.` : "I didn't save anything from that.";
  return `${head} Part of it I couldn't file. Can you send that part again with the details?`.slice(0, 320);
}

// Used when a move without a change word became a new item: say what was saved
// and that the existing item is still on, so the model's "moved" wording never reaches the owner.
export function besideReply(kept: Action[], beside: Ctx["calendar_items"], ctx: Ctx): string {
  const still = beside.map((k) => `${k.title}, ${fmtDate(k.due_date)}${k.due_time ? " " + fmtTime(k.due_time) : ""}`);
  return `Got it. Saved: ${savedBits(kept, ctx).join("; ")}. Still on, as far as I know: ${still.join("; ")}.`.slice(0, 320);
}

// Matt's voice: no dashes, under 320 characters.
export function cleanReply(s: unknown): string {
  return String(s ?? "").replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/\s+/g, " ").trim().slice(0, 320);
}

export function systemPrompt(ctx: Ctx): string {
  const week = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `${addDays(ctx.now.date, n)} ${fmtDate(addDays(ctx.now.date, n)).split(",")[0]}`).join(", ");
  return [
    "You are Matt, the office assistant for a small electrical contractor. The owner texts you; you file what he says and confirm it.",
    `Now: ${ctx.now.weekday} ${ctx.now.date} ${ctx.now.time}, America/Chicago. Next days: ${week}.`,
    "Rules:",
    "- Remember, organize and remind. No electrical, code, tax, legal, insurance, HR or payroll advice; say briefly that is not something you answer.",
    "- Use only what was texted or is in the records below. Never invent a name, price, date, time or commitment.",
    "- Weekday names mean the next one on or after today (\"Thursday\" said on Monday is this Thursday). \"Next <weekday>\" means the one in the following week unless today makes that unclear; state the exact date you chose.",
    "- A bare day number (\"the 10th\") is the next date with that day number.",
    "- If one key detail is missing or ambiguous, save what is certain and ask one short question.",
    "- If a name fits more than one customer (two Mikes), never pick one. Ask which by full name in the reply, e.g. \"Which Mike, Ruiz or Benson?\"",
    "- A to-do with no day texted: do not guess a date. Ask when in the reply.",
    "- Questions about the schedule or quotes: answer from the records only, adding \"as far as I know\". Do not file anything for a question.",
    "- Things that already happened (finished, called, done) are notes or completions, never future calendar items. If an open calendar item matches, complete it.",
    "- Update an existing item only when the owner clearly changes it (actually, move, change, instead, cancel). Otherwise a new thing is a new item, even near an existing one; never change an existing item's time on a guess. If a new time is texted for something already on the calendar without saying move or change, add the new item and mention the existing one in the reply. Do not create an item that already exists at the same date and time.",
    "- Agreed prices, change orders and facts (gate codes, panel brands, preferences) are notes. Keep quantities and materials exactly as texted.",
    "- A customer accepting or declining a quote: update_quote with won or lost if the quote is listed, and a short note.",
    "- You cannot text, email or call customers. If asked to, file nothing, say so, and offer to save a reminder. Never claim a message was sent.",
    "- Never add a task, call or step the owner did not ask for. Mention an existing item only when the owner's text is about it, and then use its \"day\" exactly as listed.",
    "- Small talk gets a short human reply and no actions.",
    "- To refer to a customer or job you create in this same reply, use \"new:N\" where N is that action's position in the list (0-based).",
    "- Amounts are integer cents: $1,850 is 185000. Only use an amount the owner texted.",
    "- Reply: one short text, plain words, no emojis, no dashes, under 320 characters. State what you saved with the resolved date, e.g. \"Got it. Call Dave about the panel quote, Thu Dec 3.\" Say exactly what was saved, no more (\"Noted, finished yesterday\", not \"job is done\").",
    "",
    "Records (as far as Matt knows):",
    JSON.stringify({ calendar_items: ctx.calendar_items.map((k) => ({ ...k, day: validDate(k.due_date) ? fmtDate(k.due_date) : null })), customers: ctx.customers, jobs: ctx.jobs, quotes: ctx.quotes }),
    "",
    "Recent chat (oldest first):",
    ctx.recent.map((m) => `${m.direction === "in" ? "Owner" : "Matt"}: ${m.body}`).join("\n") || "(none)",
  ].join("\n");
}

export const TOOL = {
  name: "file_and_reply",
  description: "File the owner's message as records and give Matt's reply.",
  input_schema: {
    type: "object",
    properties: {
      reply: { type: "string", description: "Matt's one short reply to the owner." },
      actions: {
        type: "array",
        maxItems: MAX_ACTIONS,
        items: {
          type: "object",
          properties: {
            type: { type: "string", enum: ["create_calendar_item", "update_calendar_item", "complete_calendar_item", "create_customer", "create_job", "create_quote", "update_quote", "create_note"] },
            id: { type: "string", description: "Existing record id, for update and complete actions." },
            title: { type: "string", description: "Short label. Required for calendar items, jobs and notes." },
            due_date: { type: "string", description: "YYYY-MM-DD" },
            due_time: { type: "string", description: "HH:MM 24h, only if a time was texted" },
            notes: { type: "string", description: "Calendar items only. A note's text goes in body." },
            name: { type: "string" },
            phone: { type: "string" },
            address: { type: "string" },
            customer_id: { type: "string", description: "Existing customer id or new:N" },
            job_id: { type: "string", description: "Existing job id or new:N" },
            amount_cents: { type: "integer" },
            state: { type: "string", enum: ["won", "lost"] },
            body: { type: "string", description: "The note's text, for create_note." },
          },
          required: ["type"],
        },
      },
    },
    required: ["reply", "actions"],
  },
};

export type ModelFn = (system: string, text: string) => Promise<{ reply: string; actions: unknown[] }>;

export function anthropicModel(key: string, fetchFn = fetch): ModelFn {
  return async (system, text) => {
    const res = await fetchFn("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 800, system, tools: [TOOL],
        tool_choice: { type: "tool", name: TOOL.name },
        messages: [{ role: "user", content: text }],
      }),
    });
    if (!res.ok) throw new Error(`model ${res.status}`);
    const out = await res.json();
    const use = (out.content || []).find((c: any) => c.type === "tool_use" && c.name === TOOL.name);
    if (!use?.input) throw new Error("no tool output");
    return { reply: String(use.input.reply ?? ""), actions: Array.isArray(use.input.actions) ? use.input.actions : [] };
  };
}

// The translator: message in, validated actions and Matt's reply out. No writes.
export async function translate(ctx: Ctx, text: string, model: ModelFn) {
  const raw = await model(systemPrompt(ctx), text);
  const { kept, dropped, beside } = validateActions(raw.actions, ctx, text);
  const reply = dropped.length ? savedReply(kept, ctx)
    : beside.length ? besideReply(kept, beside, ctx)
    : cleanReply(raw.reply) || savedReply(kept, ctx);
  return { raw, kept, dropped, reply };
}

// ---------------------------------------------------------------------------
// Database side (service role)
// ---------------------------------------------------------------------------
// deno-lint-ignore no-explicit-any
type DB = any; // supabase-js client with the service role

async function loadContext(db: DB, businessId: string, now: Ctx["now"]): Promise<Ctx> {
  const must = <T>(r: { data: T | null; error: unknown }) => { if (r.error) throw r.error; return (r.data ?? []) as T; };
  const [cal, cust, jobs, quotes, recent] = await Promise.all([
    db.from("calendar_items").select("id,title,due_date,due_time").eq("business_id", businessId)
      .eq("completed", false).gte("due_date", addDays(now.date, -7)).order("due_date").limit(100),
    db.from("cabinet_customers").select("id,name").eq("business_id", businessId).order("name").limit(300),
    db.from("cabinet_jobs").select("id,title,customer_id").eq("business_id", businessId).eq("status", VALUES.jobOpen).limit(100),
    db.from("cabinet_quotes").select("id,job_id,customer_id,amount_cents,state,quoted_at").eq("business_id", businessId).eq("state", VALUES.quoteOpen).limit(50),
    db.from("messages").select("direction,body,created_at").eq("business_id", businessId).order("created_at", { ascending: false }).limit(11),
  ]);
  const cals = must<any[]>(cal).map((c) => ({ ...c, due_time: c.due_time ? String(c.due_time).slice(0, 5) : null }));
  const qs = must<any[]>(quotes).map((q) => ({ ...q, quoted_at: String(q.quoted_at).slice(0, 10) }));
  // The newest row is the message being filed; it goes in as the user turn.
  const rec = must<any[]>(recent).slice(1).reverse().map((m) => ({ direction: m.direction, body: m.body }));
  return { now, calendar_items: cals, customers: must(cust), jobs: must(jobs), quotes: qs, recent: rec };
}

// Apply in order; on any failure undo what this message wrote, then rethrow.
async function apply(db: DB, kept: Action[], ctx: Ctx, ids: { businessId: string; userId: string; inboundId: string; at: string }) {
  const undo: (() => Promise<unknown>)[] = [];
  const written: { type: string; table: string; id: string }[] = [];
  const created: Record<number, string> = {};
  const ref = (v: string | null) => (v && v.startsWith("new:") ? created[Number(v.slice(4))] ?? null : v);
  const stamp = new Date().toISOString();
  const ins = async (table: string, row: Record<string, unknown>) => {
    const { data, error } = await db.from(table).insert(row).select("id").single();
    if (error || !data) throw error ?? new Error(`insert ${table}`);
    const id = (data as any).id as string;
    undo.push(() => db.from(table).delete().eq("id", id));
    return id;
  };
  const upd = async (table: string, id: string, patch: Record<string, unknown>, before: Record<string, unknown>) => {
    const { error } = await db.from(table).update(patch).eq("id", id).eq("business_id", ids.businessId);
    if (error) throw error;
    undo.push(() => db.from(table).update(before).eq("id", id).eq("business_id", ids.businessId));
  };
  try {
    for (let n = 0; n < kept.length; n++) {
      const a = kept[n];
      const key = `msg:${ids.inboundId}:${n}`;
      let table = "", id = "";
      switch (a.type) {
        case "create_calendar_item":
          table = "calendar_items";
          id = await ins(table, { user_id: ids.userId, business_id: ids.businessId, title: a.title, due_date: a.due_date, due_time: a.due_time, notes: a.notes, external_key: key, completed: false });
          break;
        case "update_calendar_item": {
          table = "calendar_items"; id = a.id;
          const k = ctx.calendar_items.find((c) => c.id === a.id)!;
          const patch: Record<string, unknown> = {}, before: Record<string, unknown> = {};
          for (const f of ["title", "due_date", "due_time"]) if (a[f] !== undefined) { patch[f] = a[f]; before[f] = (k as any)[f]; }
          await upd(table, id, patch, before);
          break;
        }
        case "complete_calendar_item":
          table = "calendar_items"; id = a.id;
          await upd(table, id, { completed: true }, { completed: false });
          break;
        case "create_customer":
          table = "cabinet_customers";
          id = await ins(table, { business_id: ids.businessId, name: a.name, phone: a.phone, address: a.address, notes: "", created_by: VALUES.createdBy, updated_at: stamp, version: 1 });
          created[n] = id;
          break;
        case "create_job":
          table = "cabinet_jobs";
          id = await ins(table, { business_id: ids.businessId, customer_id: ref(a.customer_id), title: a.title, status: VALUES.jobOpen, source_ref: ids.inboundId, created_by: VALUES.createdBy, updated_at: stamp, version: 1 });
          created[n] = id;
          break;
        case "create_quote":
          table = "cabinet_quotes";
          id = await ins(table, { business_id: ids.businessId, job_id: ref(a.job_id), customer_id: ref(a.customer_id), amount_cents: a.amount_cents, state: VALUES.quoteOpen, quoted_at: ids.at, nudge_count: 0, source_ref: ids.inboundId, version: 1, updated_at: stamp });
          break;
        case "update_quote": {
          table = "cabinet_quotes"; id = a.id;
          const q = ctx.quotes.find((x) => x.id === a.id)!;
          await upd(table, id, { state: a.state, updated_at: stamp }, { state: q.state });
          break;
        }
        case "create_note":
          table = "info_notes";
          id = await ins(table, { business_id: ids.businessId, source_key: key, title: a.title, body: a.body, status: VALUES.noteStatus, superseded: false, updated_at: stamp });
          break;
      }
      written.push({ type: a.type, table, id });
    }
    return written;
  } catch (e) {
    for (const u of undo.reverse()) { try { await u(); } catch (_) { /* logged below */ } }
    throw e;
  }
}

async function postReply(db: DB, businessId: string, userId: string, body: string) {
  const { error } = await db.from("messages").insert({ business_id: businessId, user_id: userId, direction: "out", body });
  if (error) console.error("matt reply insert failed", error);
}

// Runs after the owner's message is saved. Never throws.
export async function fileMessage(db: DB, args: { businessId: string; userId: string; messageId: string; body: string }) {
  const at = new Date();
  const now = localNow(at);
  let inboundId = "";
  try {
    const { data: inb, error: inbErr } = await db.from("inbound_messages").insert({
      business_id: args.businessId, provider: "app", provider_message_id: args.messageId, channel: "chat",
      from_phone: "app", to_phone: null, body: args.body, payload: { message_id: args.messageId, user_id: args.userId }, received_at: at.toISOString(),
    }).select("id").single();
    if (inbErr || !inb) throw inbErr ?? new Error("inbound insert");
    inboundId = (inb as any).id;

    // Daily call limit: today's chat rows in the source log, America/Chicago day.
    const dayStart = new Date(`${now.date}T00:00:00${offsetFor(at)}`).toISOString();
    const { count, error: cntErr } = await db.from("inbound_messages").select("id", { count: "exact", head: true })
      .eq("business_id", args.businessId).eq("channel", "chat").gte("received_at", dayStart);
    if (cntErr) throw cntErr;
    if ((count ?? 0) > DAILY_MODEL_LIMIT) { await postReply(db, args.businessId, args.userId, LIMIT_REPLY); return; }

    const key = Deno.env.get("REPLY_ANTHROPIC_KEY");
    if (!key) throw new Error("REPLY_ANTHROPIC_KEY missing");
    const ctx = await loadContext(db, args.businessId, now);
    const t = await translate(ctx, args.body, anthropicModel(key));
    const written = await apply(db, t.kept, ctx, { businessId: args.businessId, userId: args.userId, inboundId, at: at.toISOString() });
    const { error: parseErr } = await db.from("message_parses").insert({
      business_id: args.businessId, inbound_message_id: inboundId, parser_version: PARSER_VERSION,
      kind: t.kept.length ? "filed" : "reply_only",
      output: { model: MODEL, raw: t.raw, kept: t.kept, dropped: t.dropped, written, reply: t.reply },
    });
    if (parseErr) console.error("message_parses insert failed", parseErr);
    if (t.dropped.length) console.warn("matt dropped actions", JSON.stringify(t.dropped));
    await postReply(db, args.businessId, args.userId, t.reply);
  } catch (e) {
    console.error("matt filing failed", inboundId, e);
    await postReply(db, args.businessId, args.userId, FAIL_REPLY);
  }
}

// UTC offset string for America/Chicago at a moment, e.g. "-06:00".
export function offsetFor(d: Date): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(d).find((p) => p.type === "timeZoneName")?.value || "GMT-06:00";
  const m = /GMT([+-]\d{2}:\d{2})/.exec(name);
  return m ? m[1] : "+00:00";
}

// ---------------------------------------------------------------------------
// HTTP handler
// ---------------------------------------------------------------------------
const cors = {
  "Access-Control-Allow-Origin": "https://www.breakerops.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });
const background = (p: Promise<unknown>) => { try { (globalThis as any).EdgeRuntime?.waitUntil?.(p); } catch (_) { /* ignore */ } };

async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply({ error: "method not allowed" }, 405);
  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  if (!token) return reply({ error: "auth required" }, 401);
  let payload;
  try { payload = await req.json(); } catch { return reply({ error: "invalid request" }, 400); }
  const businessId = typeof payload?.business_id === "string" ? payload.business_id : "";
  const body = typeof payload?.body === "string" ? payload.body.trim() : "";
  if (!businessId || !body || body.length > 4000) return reply({ error: "invalid request" }, 400);
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return reply({ error: "forbidden" }, 403);
  // Rate limit: count this user's recent customer messages (DB-side).
  const minAgo = new Date(Date.now() - 60_000).toISOString();
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const { count: perMin } = await admin.from("messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", data.user.id).eq("direction", "in").gte("created_at", minAgo);
  if ((perMin ?? 0) >= 10) return reply({ error: "rate limited" }, 429);
  const { count: perDay } = await admin.from("messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", data.user.id).eq("direction", "in").gte("created_at", dayAgo);
  if ((perDay ?? 0) >= 200) return reply({ error: "rate limited" }, 429);
  const filing = MATT_ALLOWLIST.includes(businessId);
  // Fail loud if the desk-notify key is missing on the desk path: better to
  // break the send visibly than to silently stop alerting the desk.
  if (!filing && !Deno.env.get("RESEND_API_KEY")) return reply({ error: "server misconfigured: RESEND_API_KEY missing" }, 500);
  // Insert as the caller so the messages_member_write policy (is_member) applies.
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: ins, error: insErr } = await asUser.from("messages").insert({ business_id: businessId, user_id: data.user.id, direction: "in", body }).select("id").single();
  if (insErr) return reply({ error: "send failed" }, 500);

  if (filing) {
    // Slice 1: Matt files it. Membership was just proven by the RLS insert.
    background(fileMessage(admin, { businessId, userId: data.user.id, messageId: ins.id, body }));
    return reply({ ok: true });
  }

  // Frozen reply lane relay, owner account only (off today; removed in the
  // cleanup PR after slice 1). Best-effort, never changes the response.
  if (data.user.id === OWNER_USER_ID && ins?.id) {
    background((async () => {
      const { data: jobId, error: enqErr } = await asUser.rpc("matt_reply_enqueue", { p_inbound: ins.id });
      if (enqErr || typeof jobId !== "string" || !jobId) return;
      await fetch(`${url}/functions/v1/reply-actual-production-v1`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: Deno.env.get("SUPABASE_ANON_KEY")!, Authorization: `Bearer ${token}` },
        body: JSON.stringify({ job: jobId, run: crypto.randomUUID() }),
      });
    })().catch(() => {}));
  }
  // Desk notify via Resend: identifiers only, never the customer's text.
  background(fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "BreakerOps <auth@breakerops.com>",
      to: "nick@breakerops.com",
      subject: "New BreakerOps chat message",
      text: `New chat message in business ${businessId} at ${new Date().toISOString()}. Open the desk view to read and reply.`,
    }),
  }).catch(() => {}));
  return reply({ ok: true });
}

// The test runner sets __MATT_TEST__ before importing, so it gets the
// translator without starting a server.
if (!(globalThis as any).__MATT_TEST__) Deno.serve(handler);
