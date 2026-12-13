// POST { reference } -> { status }. The browser calls this when the renter comes back from checkout.
// Only this server code (through confirm_payment) can move a booking to "held".
import {confirmPayment, cors, getUser, json, serviceClient} from "../_shared/novac.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: cors});
  const user = await getUser(req);
  if (!user) return json({error: "Sign in first."}, 401);

  const {reference} = await req.json().catch(() => ({}));
  if (!reference || typeof reference !== "string") return json({error: "Missing reference."}, 400);

  const db = serviceClient();
  const {data: pay} = await db.from("payments").select("booking_id").eq("reference", reference).maybeSingle();
  if (!pay) return json({error: "Unknown payment reference."}, 404);
  const {data: b} = await db.from("bookings").select("renter_id").eq("id", pay.booking_id).single();
  if (!b || b.renter_id !== user.id) return json({error: "This is not your booking."}, 403);

  const r = await confirmPayment(reference);
  if (r.error) return json({error: r.error}, 400);
  const {data: after} = await db.from("bookings").select("status").eq("id", pay.booking_id).single();
  return json({status: after?.status, paid: r.ok});
});
