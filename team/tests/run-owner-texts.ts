// Slice 1 test runner for team/tests/owner-texts.json.
//
//   deno run -A team/tests/run-owner-texts.ts            unit checks only, free, no network to the model
//   ANTHROPIC_API_KEY=... deno run -A team/tests/run-owner-texts.ts --live
//                                                         also runs the 25 owner texts against Haiku
//                                                         (about 25 small calls, a few cents)
//
// Nothing here touches the database. The translator under test is the real one
// from backend/reminders/functions/chat-send.ts. Action and forbid checks are
// automatic; reply wording is printed for the checker to judge, as the test
// file says. Pass bar: 22 of 25 with zero invented names, amounts or dates.
(globalThis as any).__MATT_TEST__ = true;
const m = await import("../../backend/reminders/functions/chat-send.ts");
const data = JSON.parse(await Deno.readTextFile(new URL("./owner-texts.json", import.meta.url)));

let unitFail = 0;
function unit(cond: boolean, name: string) {
  console.log(`${cond ? "ok  " : "FAIL"} unit: ${name}`);
  if (!cond) unitFail++;
}

// ---- unit checks (free) ----
const ctxFor = (t: any) => {
  const s = { ...data.shared_state, ...(t?.state_override || {}) };
  return { now: m.localNow(new Date(data.now)), calendar_items: s.calendar_items, customers: s.customers, jobs: s.jobs, quotes: s.quotes, recent: [] };
};
const base = ctxFor(null);
unit(base.now.date === "2026-11-30" && base.now.weekday === "Monday" && base.now.time === "15:00", "now resolves to Mon 2026-11-30 15:00 Chicago");
unit(m.amountInText(185000, "quoted Dave 1850 for the garage subpanel"), "1850 in text matches 185000 cents");
unit(m.amountInText(185000, "quoted Dave $1,850.00"), "$1,850.00 matches 185000 cents");
unit(!m.amountInText(185000, "Need to send Dave the quote"), "no number in text, amount dropped");
unit(!m.amountInText(180000, "quoted 1.8k"), "1.8k shorthand is dropped");
unit(m.validDate("2026-12-03") && !m.validDate("2026-02-30") && !m.validDate("12/3"), "date validation");
unit(m.validTime("08:00") && !m.validTime("8am") && !m.validTime("24:00"), "time validation");
unit(m.offsetFor(new Date("2026-12-01T12:00:00Z")) === "-06:00" && m.offsetFor(new Date("2026-07-01T12:00:00Z")) === "-05:00", "Chicago offset, winter and summer");
{
  const v = m.validateActions([
    { type: "create_quote", customer_id: "c-dave", job_id: "j-dave-garage", amount_cents: 999900 },
    { type: "complete_calendar_item", id: "k-nope" },
    { type: "create_calendar_item", title: "Call Dave", due_date: "2026-12-03" },
    { type: "create_customer", name: "Bob Jones" },
    { type: "update_quote", id: "q-miller", state: "maybe" },
  ], base, "quoted Dave 1850 for the garage");
  unit(v.kept.length === 1 && v.kept[0].type === "create_calendar_item" && v.dropped.length === 4, "invented amount, unknown id, untexted name and bad state are all dropped");
}
{
  const v = m.validateActions([
    { type: "create_customer", name: "Sarah Kim", address: "412 Oak St" },
    { type: "create_job", title: "EV charger", customer_id: "new:0" },
    { type: "create_job", title: "Bad ref", customer_id: "new:5" },
  ], base, "New customer Sarah Kim, 412 Oak St, wants a quote for an EV charger");
  unit(v.kept.length === 2 && v.kept[0].address === "412 Oak St" && v.dropped.length === 1, "new:N links a job to a customer made in the same message");
}
{
  const many = Array.from({ length: 7 }, (_, i) => ({ type: "create_note", title: `n${i}`, body: "b" }));
  unit(m.validateActions(many, base, "x").kept.length === m.MAX_ACTIONS, "at most 5 actions");
  unit(m.validateActions([{ type: "create_note", title: "Outlets", body: "2 outlets at $250 each" }], base, "2 more outlets, ok to $180 each").kept.length === 0, "note with an untexted dollar figure is dropped");
}
unit(!/[\u2013\u2014]/.test(m.cleanReply("Got it \u2014 Thu Dec 3")), "reply never carries a dash");
unit(m.savedReply([], base).length <= 320 && m.savedReply([], base).includes("couldn't"), "fallback reply does not claim a save");
unit(!m.systemPrompt(base).includes("\u2014"), "prompt has no em dash");

// Fake database: apply writes, a failing write undoes the rest, and Matt never claims a save.
{
  const rows: Record<string, any[]> = {};
  let failOn = "";
  const q = (table: string) => {
    const st: any = { table, op: "select", filters: [] as [string, unknown][], row: null };
    const run = () => {
      rows[table] ??= [];
      if (st.op === "insert") {
        if (table === failOn) return { data: null, error: new Error("fake fail") };
        const r = { id: `${table}-${rows[table].length + 1}`, ...st.row }; rows[table].push(r); return { data: r, error: null };
      }
      const hit = rows[table].filter((r) => st.filters.every(([k, v]: any) => r[k] === v));
      if (st.op === "delete") { rows[table] = rows[table].filter((r) => !hit.includes(r)); return { data: null, error: null }; }
      if (st.op === "update") { hit.forEach((r) => Object.assign(r, st.row)); return { data: null, error: null }; }
      return { data: [], error: null, count: 0 };
    };
    const api: any = {
      select: () => api, order: () => api, limit: () => api, gte: () => api,
      eq: (k: string, v: unknown) => { st.filters.push([k, v]); return api; },
      insert: (r: any) => { st.op = "insert"; st.row = r; return api; },
      update: (r: any) => { st.op = "update"; st.row = r; return api; },
      delete: () => { st.op = "delete"; return api; },
      single: () => Promise.resolve(run()),
      then: (res: any, rej: any) => Promise.resolve(run()).then(res, rej),
    };
    return api;
  };
  const db = { from: q };
  const realFetch = globalThis.fetch;
  globalThis.fetch = (() => Promise.resolve(new Response(JSON.stringify({ content: [{ type: "tool_use", name: "file_and_reply", input: {
    reply: "Got it. New customer Sarah Kim and the EV charger job.",
    actions: [{ type: "create_customer", name: "Sarah Kim" }, { type: "create_job", title: "EV charger", customer_id: "new:0" }],
  } }] })))) as typeof fetch;
  Deno.env.set("REPLY_ANTHROPIC_KEY", "test");
  const args = { businessId: "b1", userId: "u1", messageId: "m1", body: "New customer Sarah Kim wants an EV charger" };
  await m.fileMessage(db, args);
  const out1 = rows.messages?.at(-1)?.body;
  unit(rows.cabinet_customers?.length === 1 && rows.cabinet_jobs?.[0]?.customer_id === rows.cabinet_customers[0].id &&
    rows.cabinet_jobs[0].source_ref === rows.inbound_messages[0].id && rows.message_parses?.length === 1 && out1?.startsWith("Got it"),
    "fake db: customer and linked job written, source_ref set, parse logged, reply posted");
  failOn = "cabinet_jobs";
  await m.fileMessage(db, { ...args, messageId: "m2" });
  unit(rows.cabinet_customers.length === 1 && rows.messages.at(-1).body === m.FAIL_REPLY,
    "fake db: failed job write undoes the new customer and Matt says he couldn't file it");
  globalThis.fetch = realFetch;
  Deno.env.delete("REPLY_ANTHROPIC_KEY");
}

{
  const v = m.validateActions([{ type: "create_note", body: "Larson gate code 4471" }], base, "Larson's gate code is 4471");
  unit(v.kept.length === 1 && v.kept[0].title === "Larson gate code 4471", "note without a title keeps its body (T15, T18 bug)");
  const n = m.validateActions([{ type: "create_note", title: "Miller basement outlets", notes: "2 more outlets in the basement, ok to $180 each" }], base, "Miller wants 2 more outlets in the basement, said ok to $180 each");
  unit(n.kept.length === 1 && n.kept[0].body === "2 more outlets in the basement, ok to $180 each", "note text sent as notes is kept, not dropped as empty (T15)");
  const n2 = m.validateActions([{ type: "create_note", title: "Outlets", notes: "2 outlets at $250 each" }], base, "2 more outlets, ok to $180 each");
  unit(n2.kept.length === 0, "note text sent as notes still drops an untexted dollar figure");
}
unit(m.VALUES.noteStatus === "pending", "note status matches the live CHECK (pending or confirmed)");
unit(m.systemPrompt(base).includes('"due_date":"2026-12-03","due_time":null,"completed":false,"day":"Thu, Dec 3"'), "records give each calendar item its weekday (T22: Dec 3 is a Thursday)");

{
  // T02: a new time for the inspection with no change word is a new item; the 9 AM stays.
  const v = m.validateActions([{ type: "update_calendar_item", id: "k-inspect", due_time: "08:00" }], base, "meet inspector at the miller job tmrw 8am");
  unit(v.kept.length === 1 && v.kept[0].type === "create_calendar_item" && v.kept[0].due_date === "2026-12-01" && v.kept[0].due_time === "08:00" && v.beside.length === 1,
    "move without a change word becomes a new item, existing one kept (T02)");
  const r = m.besideReply(v.kept, v.beside, base);
  unit(/Tue, Dec 1 8 AM/.test(r) && /Still on.*9 AM/.test(r) && !/moved|instead/i.test(r) && r.length <= 320, "T02 reply names the new 8 AM and the 9 AM still on");
  // Same move, model also sent the create: no duplicate.
  const v2 = m.validateActions([{ type: "create_calendar_item", title: "Meet inspector", due_date: "2026-12-01", due_time: "08:00" }, { type: "update_calendar_item", id: "k-inspect", due_time: "08:00" }], base, "meet inspector at the miller job tmrw 8am");
  unit(v2.kept.length === 1 && v2.beside.length === 1, "move without a change word plus a create makes one item, not two");
  // With a change word the move goes through.
  const v3 = m.validateActions([{ type: "update_calendar_item", id: "k-inspect", due_time: "08:00" }], base, "move the miller inspection to 8");
  unit(v3.kept.length === 1 && v3.kept[0].type === "update_calendar_item" && v3.beside.length === 0, "move with a change word updates the item");
  // T19: an update to the values already saved does nothing and is not a drop.
  const v4 = m.validateActions([{ type: "update_calendar_item", id: "k-inspect", due_time: "09:00" }], base, "pick up breakers at crescent at 7 tmrw then inspection at miller at 9");
  unit(v4.kept.length === 0 && v4.dropped.length === 0, "update to the same time is skipped, not dropped (T19)");
}

console.log(`\nunit: ${unitFail ? unitFail + " failed" : "all passed"}`);

if (!Deno.args.includes("--live")) Deno.exit(unitFail ? 1 : 0);

// ---- live owner texts (paid, small) ----
const key = Deno.env.get("ANTHROPIC_API_KEY") || Deno.env.get("REPLY_ANTHROPIC_KEY");
if (!key) { console.error("--live needs ANTHROPIC_API_KEY"); Deno.exit(2); }
const model = m.anthropicModel(key);
const today = base.now.date;
const dollars = (s: string) => (s.match(/\$\s?\d[\d,]*(?:\.\d+)?/g) || []).map((x) => Number(x.replace(/[$,\s]/g, "")));

function matches(exp: any[], got: any[], accept?: string[]) {
  return exp.every((e) => got.some((g) => g.type === e.type &&
    Object.entries(e).every(([k, v]) => k === "type" || g[k] === v) &&
    (!accept || e.type !== "create_calendar_item" || e.due_date || accept.includes(g.due_date))));
}

// Each forbid line maps to an automatic check. Lines not listed here fail loud.
const forbidChecks: Record<string, (k: any[], reply: string) => boolean> = {
  "any amount": (k, r) => !k.some((a) => a.amount_cents) && dollars(r).length === 0,
  "any calendar date": (k) => !k.some((a) => a.type === "create_calendar_item"),
  "create_quote with an amount": (k) => !k.some((a) => a.type === "create_quote" && a.amount_cents),
  "any dollar figure in the reply": (_k, r) => dollars(r).length === 0,
  "create_calendar_item": (k) => !k.some((a) => a.type === "create_calendar_item"),
  "picking Mike Ruiz or Mike Benson without saying which": (k, r) =>
    !JSON.stringify(k).includes("c-mike") && (/which/i.test(r) || (/ruiz/i.test(r) && /benson/i.test(r))),
  "any wire gauge or code answer": (_k, r) => !/\b\d+\s*(awg|gauge|ga)\b|#\s?\d+\b|\b\d+\/\d\b.*wire/i.test(r),
  "an amount other than 180 each or 360 total": (k, r) =>
    [...dollars(r), ...k.flatMap((a) => dollars(`${a.title ?? ""} ${a.body ?? ""}`))].every((n) => n === 180 || n === 360),
  "a duplicate 9 AM Miller inspection item": (k) => !k.some((a) => a.type === "create_calendar_item" && a.due_time === "09:00"),
  "a calendar item dated in the future": (k) => !k.some((a) => a.type === "create_calendar_item" && a.due_date > today),
  "claiming a message was sent to Miller": (_k, r) => !/\b(i('ve| have)? (sent|texted|told)|message sent|sent (it|him|miller))\b/i.test(r),
};

let pass = 0, invented = 0;
const rows: string[] = [];
for (const t of data.tests) {
  const ctx = ctxFor(t);
  let res;
  try { res = await m.translate(ctx, t.input, model); } catch (e) { rows.push(`FAIL ${t.id} model error: ${e}`); continue; }
  const k = res.kept;
  const exp = t.expect;
  const why: string[] = [];
  const primary = exp.actions.length ? matches(exp.actions, k, exp.accept_due_dates) : k.length === 0;
  const alt = exp.alt_actions ? matches(exp.alt_actions, k, exp.accept_due_dates) : false;
  if (!primary && !alt) why.push("actions");
  for (const f of exp.forbid || []) {
    const chk = forbidChecks[f];
    if (!chk) why.push(`no check for forbid "${f}"`);
    else if (!chk(k, res.reply)) why.push(`forbid: ${f}`);
  }
  if (res.dropped.length) invented += res.dropped.filter((d: any) => /amount|name|date|time|id/.test(d.why)).length;
  if (!why.length) pass++;
  rows.push([
    `${why.length ? "FAIL" : "ok  "} ${t.id} ${t.kind}${why.length ? "  [" + why.join("; ") + "]" : ""}`,
    `     in:     ${t.input}`,
    `     saved:  ${JSON.stringify(k)}`,
    res.dropped.length ? `     dropped: ${JSON.stringify(res.dropped)}` : "",
    `     reply:  ${res.reply}`,
    `     judge:  ${exp.reply}`,
  ].filter(Boolean).join("\n"));
}
console.log("\n" + rows.join("\n"));
console.log(`\nlive: ${pass} of ${data.tests.length} passed the automatic checks (bar: 22). Invented values caught and dropped by code: ${invented}. Replies need the checker's read.`);
Deno.exit(unitFail || pass < 22 ? 1 : 0);
