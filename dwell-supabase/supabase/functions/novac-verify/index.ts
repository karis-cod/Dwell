// Confirms a payment with Novac and, only if Novac says it succeeded, moves the booking to "held".
// The browser can ask, but only this function decides. Never trust the ?status= in the return URL.
import {cors, getUser, json, NOVAC_BASE, serviceClient, SIMULATE} from "../_shared/novac.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: cors});
  const user = await getUser(req);
  if (!user) return json({error: "Sign in first."}, 401);

  const {reference} = await req.json().catch(() => ({}));
  if (!reference || typeof reference !== "string") return json({error: "Missing reference."}, 400);

  const db = serviceClient();
  const {data: tx} = await db.from("transactions").select("id, booking_id, amount, status").eq("reference", reference).maybeSingle();
  if (!tx) return json({error: "Unknown payment reference."}, 404);

  const {data: b} = await db.from("bookings").select("id, renter_id, status").eq("id", tx.booking_id).single();
  if (!b || b.renter_id !== user.id) return json({error: "This is not your booking."}, 403);
  if (b.status !== "accepted") return json({status: b.status}); // already handled, safe to call twice

  let paid = SIMULATE;
  if (!SIMULATE) {
    // Per Novac docs: GET /checkout/transaction/{transactionRef} with the key as Bearer token.
    const res = await fetch(`${NOVAC_BASE}/checkout/transaction/${encodeURIComponent(reference)}`, {
      headers: {Authorization: `Bearer ${Deno.env.get("NOVAC_SECRET_KEY")}`},
    });
    const raw = await res.json().catch(() => ({}));
    console.log("novac verify", res.status, JSON.stringify(raw)); // check the real shape during sandbox testing
    // The response body is not documented yet. Treat only a clear success word as paid; adjust after a sandbox test.
    const word = String(raw?.data?.statusMessage ?? raw?.data?.status ?? raw?.data?.transactionStatus ?? "").toLowerCase();
    paid = res.ok && ["success", "successful", "paid", "completed"].includes(word);
  }
  if (!paid) return json({status: "accepted", paid: false});

  await db.from("transactions").update({status: "paid"}).eq("id", tx.id);
  await db.from("bookings").update({status: "held"}).eq("id", b.id).eq("status", "accepted");
  return json({status: "held", paid: true});
});
