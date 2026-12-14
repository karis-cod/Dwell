import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const NOVAC_BASE = Deno.env.get("NOVAC_BASE") ?? "https://api.novacpayment.com/api/v1";
const SIMULATE = Deno.env.get("NOVAC_SIMULATE") === "true";
const AMOUNT_SCALE = Number(Deno.env.get("NOVAC_AMOUNT_SCALE") ?? "1");
const ALLOWED = ["https://dwelll.netlify.app", "http://localhost:5173", Deno.env.get("APP_URL") ?? ""].filter(Boolean);
const serviceClient = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
async function getUser(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  if (!token) return null;
  const { data } = await serviceClient().auth.getUser(token);
  return data.user ?? null;
}
// Documented by Novac: GET /checkout/{transactionRef}/verify -> { status: true, data: { status: "successful", transactionReference, amount, currency, ... } }
async function verifyWithNovac(reference: string, expectedCurrency: string): Promise<{ paid: boolean; amount: number | null }> {
  const res = await fetch(`${NOVAC_BASE}/checkout/${encodeURIComponent(reference)}/verify`, { headers: { Authorization: `Bearer ${Deno.env.get("NOVAC_SECRET_KEY")}` } });
  const raw = await res.json().catch(() => null);
  if (!res.ok || !raw?.data) { console.error("Novac verify failed", res.status, JSON.stringify(raw)); return { paid: false, amount: null }; }
  const v = raw.data;
  const paid = String(v.status).toLowerCase() === "successful" && v.transactionReference === reference && v.currency === expectedCurrency;
  return { paid, amount: Number.isFinite(Number(v.amount)) ? Number(v.amount) / AMOUNT_SCALE : null };
}
async function confirmPayment(reference: string) {
  const db = serviceClient();
  const { data: pay } = await db.from("payments").select("amount, currency, status").eq("reference", reference).maybeSingle();
  if (!pay) return { ok: false, error: "Unknown payment reference." };
  if (pay.status === "successful") return { ok: true };
  if (!SIMULATE) {
    const v = await verifyWithNovac(reference, pay.currency);
    if (!v.paid) return { ok: false, paid: false };
    if (v.amount !== Number(pay.amount)) return { ok: false, error: "Amount does not match." };
  }
  const { error } = await db.rpc("confirm_payment", { p_reference: reference, p_amount: pay.amount, p_currency: pay.currency });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// POST { reference } -> { status }. Called when the renter comes back from checkout.
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const site = ALLOWED.includes(origin) ? origin : ALLOWED[0];
  const cors = { "Access-Control-Allow-Origin": site, "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in first." }, 401);
  const { reference } = await req.json().catch(() => ({}));
  if (!reference || typeof reference !== "string") return json({ error: "Missing reference." }, 400);
  const db = serviceClient();
  const { data: pay } = await db.from("payments").select("booking_id").eq("reference", reference).maybeSingle();
  if (!pay) return json({ error: "Unknown payment reference." }, 404);
  const { data: b } = await db.from("bookings").select("renter_id").eq("id", pay.booking_id).single();
  if (!b || b.renter_id !== user.id) return json({ error: "This is not your booking." }, 403);
  const r = await confirmPayment(reference);
  if ((r as { error?: string }).error) return json({ error: (r as { error?: string }).error }, 400);
  const { data: after } = await db.from("bookings").select("status").eq("id", pay.booking_id).single();
  return json({ status: after?.status, paid: r.ok });
});
