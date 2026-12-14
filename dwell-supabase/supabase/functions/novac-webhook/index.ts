import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Novac calls this when a payment finishes, even if the renter closed the tab.
// Payload: { notify, notifyType, data: { transactionReference, ... } }
// The body is never trusted: it only supplies the reference. Novac's verify endpoint decides.
const NOVAC_BASE = Deno.env.get("NOVAC_BASE") ?? "https://api.novacpayment.com/api/v1";
const SIMULATE = Deno.env.get("NOVAC_SIMULATE") === "true";
const AMOUNT_SCALE = Number(Deno.env.get("NOVAC_AMOUNT_SCALE") ?? "1");
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const payload = await req.json().catch(() => null);
  const reference = payload?.data?.transactionReference;
  if (typeof reference !== "string" || reference.length < 16 || reference.length > 50) return json({ received: true });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: pay, error: readError } = await db.from("payments").select("amount, currency, status").eq("reference", reference).maybeSingle();
  if (readError) return json({ error: "Try again" }, 500); // any non-200 makes Novac retry
  if (!pay) return json({ received: true });
  await db.from("payment_events").insert({ reference, payload });
  if (pay.status === "successful" || SIMULATE) return json({ received: true });

  const res = await fetch(`${NOVAC_BASE}/checkout/${encodeURIComponent(reference)}/verify`, {
    headers: { Authorization: `Bearer ${Deno.env.get("NOVAC_SECRET_KEY")}` },
  });
  const raw = await res.json().catch(() => null);
  if (!res.ok || !raw?.data) {
    console.error("Novac verify failed", res.status, JSON.stringify(raw));
    return json({ error: "Try again" }, 500);
  }
  const v = raw.data;
  const paid = String(v.status).toLowerCase() === "successful" &&
    v.transactionReference === reference &&
    Number(v.amount) / AMOUNT_SCALE === Number(pay.amount) &&
    v.currency === pay.currency;
  if (!paid) {
    console.log("Not confirmed", reference, v.status, v.amount, v.currency);
    return json({ received: true });
  }
  const { error } = await db.rpc("confirm_payment", { p_reference: reference, p_amount: pay.amount, p_currency: pay.currency });
  if (error) {
    console.error("confirm_payment failed", error.message);
    return json({ error: "Try again" }, 500);
  }
  return json({ received: true });
});
