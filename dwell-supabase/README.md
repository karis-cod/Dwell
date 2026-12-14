# Dwell backend

- `supabase/migrations/`: tables, row security, storage. Run in order.
- `supabase/seed.sql`: sample data for a fresh project only. Never run it on a real one.
- `supabase/functions/`: Novac payment functions.

Money tables are never written by the browser. Setup: [SETUP.md](SETUP.md).
