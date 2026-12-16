// ad-lead: the contact form on breakerops.com/ads.
// Saves the lead first, then emails Jake. Sends nothing to the visitor.
// Public form, so no sign-in: honeypot, strict checks and an hourly cap.
// If the email fails the lead is still saved, with alerted_at left empty.
const ALERT_TO = "jake@breakerops.com";
const HOURLY_CAP = 30;
const ORIGINS = ["https://www.breakerops.com", "https://breakerops.com"];
const ADS = ["Google", "ChatGPT", "Copilot", "Not sure yet"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const env = (k: string) => Deno.env.get(k) ?? "";
const clean = (v: unknown, n: number) =>
  // deno-lint-ignore no-control-regex
  (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, n);

function db(path: string, init: RequestInit = {}) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  return fetch(`${env("SUPABASE_URL")}/rest/v1/ad_leads${path}`, {
    ...init,
    signal: AbortSignal.timeout(8000),
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      ...(init.headers ?? {}),
    },
  });
}

export async function handler(req: Request): Promise<Response> {
  const origin = req.headers.get("origin") ?? "";
  const headers = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    Vary: "Origin",
  };
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 4000) return json({ error: "too long" }, 413);
    let p: Record<string, unknown>;
    try { p = JSON.parse(raw) ?? {}; } catch { return json({ error: "bad request" }, 400); }
    if (p.hp) return json({ ok: true });

    const id = clean(p.id, 36);
    const name = clean(p.name, 120);
    const phone = clean(p.phone, 40);
    const email = clean(p.email, 254);
    const ads = Array.isArray(p.ads) ? ADS.filter((a) => (p.ads as unknown[]).includes(a)) : [];
    const digits = phone.replace(/\D/g, "").length;
    if (!UUID.test(id) || !name) return json({ error: "name" }, 400);
    if (!phone === !email) return json({ error: "contact" }, 400);
    if (phone && (!/^[\d\s()+.-]+$/.test(phone) || digits < 10 || digits > 15)) return json({ error: "phone" }, 400);
    if (email && !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(email)) return json({ error: "email" }, 400);
    if (!ads.length || ads.length > 3) return json({ error: "ads" }, 400);

    const since = encodeURIComponent(new Date(Date.now() - 3600_000).toISOString());
    const recent = await db(`?select=id&created_at=gte.${since}&limit=${HOURLY_CAP}`);
    if (!recent.ok) return json({ error: "save" }, 500);
    if ((await recent.json()).length >= HOURLY_CAP) return json({ error: "busy" }, 429);

    const saved = await db("", {
      method: "POST",
      body: JSON.stringify({ id, name, phone: phone || null, email: email || null, ads_on: ads }),
    });
    if (saved.status === 409) { await saved.body?.cancel(); return json({ ok: true }); } // same press sent twice
    if (!saved.ok) { console.error("ad-lead save", saved.status); return json({ error: "save" }, 500); }

    try {
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "BreakerOps <auth@breakerops.com>",
          to: ALERT_TO,
          ...(email ? { reply_to: email } : {}),
          subject: `New ads lead: ${name}`,
          text: `Name: ${name}\n${phone ? `Phone: ${phone}` : `Email: ${email}`}\nAds on: ${ads.join(", ")}\n\nFrom the contact form on breakerops.com.`,
        }),
      });
      if (sent.ok) await db(`?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ alerted_at: new Date().toISOString() }) });
      else console.error("ad-lead alert", sent.status);
    } catch (e) { console.error("ad-lead alert", (e as Error).name); }
    return json({ ok: true }, 201);
  } catch (e) {
    console.error("ad-lead", (e as Error).name);
    return json({ error: "save" }, 500);
  }
}

if (!(globalThis as any).__AD_LEAD_TEST__) Deno.serve(handler);
