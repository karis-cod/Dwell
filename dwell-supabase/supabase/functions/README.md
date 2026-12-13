# Novac payment functions

| Function | What it does |
|---|---|
| `novac-initiate` | Renter taps Pay. Creates a transaction row and a Novac checkout link. |
| `novac-verify` | Browser returns from Novac. Server asks Novac if it was paid, then `confirm_payment` sets the booking to `held`. |
| `novac-webhook` | Novac calls it when a payment finishes. Logs to `payment_events`, then verifies the same way. |

## Secrets (set with `supabase secrets set NAME=value`; never commit them)
`NOVAC_PUBLIC_KEY`, `NOVAC_SECRET_KEY`, `APP_URL`, optional `NOVAC_BASE`, `NOVAC_AMOUNT_SCALE`, `NOVAC_SIMULATE=true` (skip Novac while testing).
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase.

## Frontend
The website only needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. It calls these functions with the signed-in user's token. See `../SETUP.md`.

## Still to confirm with a Novac sandbox payment
1. Plain checkout initiate endpoint: the docs show `/paymentlink/initiate`; `novac-initiate` calls `/initiate`.
2. Verify response shape: `novac-verify` logs it. Adjust the success check after one test payment.
3. Amount unit (naira or kobo): `NOVAC_AMOUNT_SCALE`.
Test card: 5555 5555 5555 4444, 12/30, CVC 123, PIN 1234, any 6-digit OTP.
