# Novac payment functions

| Function | What it does |
|---|---|
| `novac-initiate` | Renter taps Pay. Creates a transaction row and a Novac checkout link. |
| `novac-verify` | Browser returns from Novac. Server asks Novac if it was paid, then sets the booking to `held`. |

## Secrets (set with `supabase secrets set NAME=value`; never commit them)
`NOVAC_PUBLIC_KEY`, `NOVAC_SECRET_KEY`, `APP_URL`, optional `NOVAC_BASE`, `NOVAC_AMOUNT_SCALE`, `NOVAC_SIMULATE=true` (skip Novac while testing).
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase.

## Frontend env (only these two are safe in the browser)
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_NOVAC_MODE=live` to switch off the sandbox checkout in `src/lib/api.ts`.
Live mode must also send the signed-in user's token instead of the anon key (the Supabase client does this once connected).

## Still to confirm with a Novac sandbox payment
1. Plain checkout initiate endpoint: the docs show `/paymentlink/initiate`; `novac-initiate` calls `/initiate`.
2. Verify response shape: `novac-verify` logs it. Adjust the success check after one test payment.
3. Amount unit (naira or kobo): `NOVAC_AMOUNT_SCALE`.
Test card: 5555 5555 5555 4444, 12/30, CVC 123, PIN 1234, any 6-digit OTP.
