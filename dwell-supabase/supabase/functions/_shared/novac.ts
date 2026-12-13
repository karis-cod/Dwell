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
