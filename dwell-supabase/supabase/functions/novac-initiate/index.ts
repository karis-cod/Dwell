import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const NOVAC_BASE = Deno.env.get("NOVAC_BASE") ?? "https://api.novacpayment.com/api/v1";
const SIMULATE = Deno.env.get("NOVAC_SIMULATE") === "true";
const AMOUNT_SCALE = Number(Deno.env.get("NOVAC_AMOUNT_SCALE") ?? "1");
// Sites allowed to call this function and to be sent back to after checkout.
const ALLOWED = ["https://dwelll.netlify.app", "http://localhost:5173", Deno.env.get("APP_URL") ?? ""].filter(Boolean);
const serviceClient = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
async function getUser(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  if (!token) return null;
  const { data } = await serviceClient().auth.getUser(token);
  return data.user ?? null;
}

// POST { booking_id } -> { checkout_url, reference }. Renter only, booking must be accepted.
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const site = ALLOWED.includes(origin) ? origin : ALLOWED[0];
  const cors = { "Access-Control-Allow-Origin": site, "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in first" }, 401);
  const { booking_id } = await req.json().catch(() => ({}));
  if (!booking_id) return json({ error: "Missing booking" }, 400);
  const db = serviceClient();
  const { data: b } = await db.from("bookings").select("id, renter_id, status, amount").eq("id", booking_id).maybeSingle();
  if (!b || b.renter_id !== user.id) return json({ error: "Booking not found" }, 404);
  if (b.status !== "accepted") return json({ error: "This booking is not ready for payment" }, 409);
  const reference = "DW" + crypto.randomUUID().replaceAll("-", "").slice(0, 24);
  const redirectUrl = `${site}/booking/${b.id}`;
  const { error: insErr } = await db.rpc("create_payment", { p_booking: b.id, p_reference: reference });
  if (insErr) return json({ error: "Could not start payment" }, 500);
  if (SIMULATE) return json({ checkout_url: `${redirectUrl}?reference=${reference}&status=simulated`, reference });
  const fullName: string = user.user_metadata?.full_name?.trim() || "Dwell Renter";
  const [firstName, ...rest] = fullName.split(/\s+/);
  const res = await fetch(`${NOVAC_BASE}/initiate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("NOVAC_PUBLIC_KEY")}` },
    body: JSON.stringify({
      transactionReference: reference,
      amount: Number(b.amount) * AMOUNT_SCALE,
      currency: "NGN",
      redirectUrl,
      checkoutCustomerData: { email: user.email, firstName, lastName: rest.join(" ") || "Renter", phoneNumber: user.user_metadata?.phone ?? "" },
      checkoutCustomizationData: { paymentDescription: "Dwell: held until you get your key", checkoutModalTitle: "Dwell" },
    }),
  });
  const raw = await res.json().catch(() => null);
  const checkout_url = raw?.data?.paymentRedirectUrl;
  if (!res.ok || !raw?.status || !checkout_url) {
    console.error("Novac initiate failed", res.status, JSON.stringify(raw));
    return json({ error: "Payment provider did not start checkout. Try again." }, 502);
  }
  return json({ checkout_url, reference });
});
