// Novac calls this when a payment finishes, even if the renter closed the tab.
// The webhook has no documented signature, so the body is only used to find the reference.
// The real answer always comes from asking Novac (inside confirmPayment).
import {confirmPayment, cors, json, serviceClient} from "../_shared/novac.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: cors});
  const payload = await req.json().catch(() => null);
  if (!payload) return json({error: "Bad body"}, 400);
  const reference = String(payload.transactionReference ?? payload.data?.transactionReference ?? payload.reference ?? payload.data?.reference ?? "");
  await serviceClient().from("payment_events").insert({reference: reference || null, payload});
  if (reference.length >= 16) await confirmPayment(reference);
  return json({received: true}); // always 200 so Novac does not keep retrying
});
