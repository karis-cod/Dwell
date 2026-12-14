# Set up Supabase and Novac

1. Create a Supabase project.
2. SQL Editor: run each file in `supabase/migrations/` in order. For a demo project only, then run `supabase/seed.sql`.
3. Authentication: for the hackathon turn "Confirm email" off. Add your site URL and `http://localhost:5173`.
4. In `dwell/.env` and in Netlify environment variables, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Nothing secret goes there.
5. Edge Function secrets: `NOVAC_PUBLIC_KEY`, `NOVAC_SECRET_KEY`, `APP_URL`. Optional: `NOVAC_SIMULATE=true` (sandbox checkout inside the app, no Novac call), `NOVAC_AMOUNT_SCALE` (default 1).
6. Deploy from this folder:

        npx supabase login
        npx supabase link --project-ref YOUR-REF
        npx supabase functions deploy novac-initiate novac-verify
        npx supabase functions deploy novac-webhook --no-verify-jwt

7. Novac dashboard > Settings > API settings > test webhook URL:
   `https://YOUR-REF.supabase.co/functions/v1/novac-webhook`

The site URL `https://dwelll.netlify.app` is also listed inside `novac-initiate` and `novac-verify`. Change it there if the site moves.

Admin is set by hand: `update profiles set role='admin', verification='verified' where id='USER-ID';`

## Chat (migration 0009)
Run `0009_chat_v2.sql` before the new site goes live, otherwise Messages shows a "needs a database update" notice. It adds file and voice-note messages, lister-only offers, the private `chat-files` bucket and the chat rules (no contact details, no off-platform payment, no meeting talk until the renter has paid). Blocked attempts are logged and shown to admins under Admin > Chat monitor. Voice notes and images are stored privately and reviewed by admins; they are not auto-screened.

## First Novac test
Pay a small amount (for example ₦100) with the test card. If the booking amount looks 100x off, set `NOVAC_AMOUNT_SCALE=100` and redeploy `novac-verify`.
