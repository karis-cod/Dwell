// POST { booking_id } → { checkout_url, reference }
// Renter only, booking must be "accepted". Creates a payment record, then asks Novac for a checkout link.
import { AMOUNT_SCALE, cors, getUser, json, NOVAC_BASE, serviceClient, SIMULATE } from "../_shared/novac.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const user = await getUser(req);
  if (!user) return json({ error: "Sign in first" }, 401);

  const { booking_id } = await req.json().catch(() => ({}));
  if (!booking_id) return json({ error: "Missing booking" }, 400);

  const db = serviceClient();
  const { data: b } = await db.from("bookings").select("id, renter_id, status, amount").eq("id", booking_id).maybeSingle();
  if (!b || b.renter_id !== user.id) return json({ error: "Booking not found" }, 404);
  if (b.status !== "accepted") return json({ error: "This booking is not ready for payment" }, 409);

  const appUrl = Deno.env.get("APP_URL")!;
  const reference = "DW" + crypto.randomUUID().replaceAll("-", "").slice(0, 24); // 26 chars (Novac needs 16+)
  // Novac adds ?reference=...&status=... to this URL when the renter comes back.
  const redirectUrl = `${appUrl}/booking/${b.id}`;

  // create_payment only works for an accepted booking and records the reference we will verify later.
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
      checkoutCustomerData: {
        email: user.email,
        firstName,
        lastName: rest.join(" ") || "Renter",          // Novac requires a last name
        phoneNumber: user.user_metadata?.phone ?? "",
      },
      checkoutCustomizationData: {
        paymentDescription: "Dwell: held until you get your key",
        checkoutModalTitle: "Dwell",
      },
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
