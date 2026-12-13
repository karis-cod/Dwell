# Connect Dwell to Supabase and Novac (about 20 minutes)

The website now uses the real database, real sign-in and real file uploads. Nothing is fake. It only needs a Supabase project.

## 1. Create the project
1. supabase.com > New project (name: dwell). Save the database password somewhere private.
2. **SQL Editor**: run each file in `supabase/migrations/` in order, `0001` to `0007`.
3. **SQL Editor**: run `supabase/seed.sql`. It creates sample listers, renters, an admin, 5 places, chats and bookings in every stage. All sample users use the password `Password123!`.
   - Renter: `tunde@dwell.test`, `ada@dwell.test`  - Lister: `bola@dwell.test`, `ade@dwell.test`  - Admin: `admin@dwell.test`
4. **Authentication > Providers > Email**: turn **Confirm email OFF** for the hackathon (turn it ON for real users). Add your site URL and `http://localhost:5173` under Authentication > URL Configuration.
5. **Database > Replication** (only if chat does not update live): make sure `messages`, `offers`, `bookings` are in the `supabase_realtime` publication.

## 2. Connect the website
In `dwell/` copy `.env.example` to `.env` and fill the two values from **Project Settings > API**:
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...   (the publishable / anon key only)
```
Restart `npm run dev`. On Vercel, add the same two variables. **Never** put the service-role/secret key or any Novac key in `.env` or in the repo.

## 3. Deploy the payment functions
Needs the Supabase CLI (`npm i -g supabase` or `npx supabase`).
```
supabase login
supabase link --project-ref YOUR-REF
supabase secrets set NOVAC_SECRET_KEY=... NOVAC_PUBLIC_KEY=... APP_URL=https://your-site.vercel.app
supabase functions deploy novac-initiate novac-verify novac-webhook
```
Start with `NOVAC_SIMULATE=true` (`supabase secrets set NOVAC_SIMULATE=true`). The app then shows its own sandbox checkout, and the full flow works with no Novac call. Remove it (`supabase secrets unset NOVAC_SIMULATE`) to use Novac's real test checkout.
In the Novac dashboard set the webhook URL to `https://YOUR-REF.supabase.co/functions/v1/novac-webhook`.

## 4. Make yourself useful
- Admin is only ever set by hand: `update profiles set role='admin', verification='verified' where id='USER-ID';`
- Listers who sign up start unverified. Admin approves them and their listings on the Admin page.

## Still to confirm with one Novac sandbox payment
1. Plain checkout start endpoint (docs show `/paymentlink/initiate`; `novac-initiate` calls `/initiate`).
2. Shape of the verify response (`novac-verify` logs it; fix `verifyWithNovac` in `_shared/novac.ts` if needed).
3. Amount unit, naira or kobo (`NOVAC_AMOUNT_SCALE`, 1 or 100).
Test card: 5555 5555 5555 4444, 12/30, CVC 123, PIN 1234, any 6-digit OTP.
