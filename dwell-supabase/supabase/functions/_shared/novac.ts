// Shared helpers for the Novac payment functions.
// Secret keys are read from Edge Function secrets (supabase secrets set ...). Never write a key in this file.
import {createClient} from "https://esm.sh/@supabase/supabase-js@2";

export const NOVAC_BASE = Deno.env.get("NOVAC_BASE") ?? "https://api.novacpayment.com/api/v1";
// SIMULATE=true: no call to Novac. Useful until the test keys are in place.
export const SIMULATE = Deno.env.get("NOVAC_SIMULATE") === "true";
// Novac may count amounts in naira or in kobo. Confirm with a test payment, then set NOVAC_AMOUNT_SCALE (1 or 100).
export const AMOUNT_SCALE = Number(Deno.env.get("NOVAC_AMOUNT_SCALE") ?? "1");

export const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_URL") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {...cors, "Content-Type": "application/json"}});

// Full-power client. Server only: it skips row security, which is how only the server can mark a booking paid.
export const serviceClient = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// The signed-in person from the Authorization header, or null.
export async function getUser(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  if (!token) return null;
  const {data} = await serviceClient().auth.getUser(token);
  return data.user ?? null;
}

// Asks Novac whether a payment really went through. Never trust the browser or a webhook body on its own.
// Docs: GET /checkout/transaction/{transactionRef} with the key as a Bearer token.
export async function verifyWithNovac(reference: string): Promise<{paid: boolean; amount: number | null}> {
  const res = await fetch(`${NOVAC_BASE}/checkout/transaction/${encodeURIComponent(reference)}`, {
    headers: {Authorization: `Bearer ${Deno.env.get("NOVAC_SECRET_KEY")}`},
  });
  const raw = await res.json().catch(() => ({}));
  console.log("novac verify", res.status, JSON.stringify(raw)); // check the real shape during sandbox testing
  // The response body is not documented yet. Only a clear success word counts as paid; adjust after one sandbox payment.
  const word = String(raw?.data?.statusMessage ?? raw?.data?.status ?? raw?.data?.transactionStatus ?? "").toLowerCase();
  const amt = Number(raw?.data?.amount);
  return {paid: res.ok && ["success", "successful", "paid", "completed"].includes(word), amount: Number.isFinite(amt) ? amt / AMOUNT_SCALE : null};
}

// Marks the payment successful and the booking "held". Safe to call twice.
export async function confirmPayment(reference: string) {
  const db = serviceClient();
  const {data: pay} = await db.from("payments").select("amount, currency, status").eq("reference", reference).maybeSingle();
  if (!pay) return {ok: false, error: "Unknown payment reference."};
  if (pay.status === "successful") return {ok: true};
  if (!SIMULATE) {
    const v = await verifyWithNovac(reference);
    if (!v.paid) return {ok: false, paid: false};
    if (v.amount !== null && v.amount !== Number(pay.amount)) return {ok: false, error: "Amount does not match."};
  }
  const {error} = await db.rpc("confirm_payment", {p_reference: reference, p_amount: pay.amount, p_currency: pay.currency});
  if (error) return {ok: false, error: error.message};
  return {ok: true};
}
