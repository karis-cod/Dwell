# Blessed's work in progress

`Booking.tsx` was uploaded into `src`, but it imports `../lib/api`, `../lib/format` and `../lib/ui` versions that are not in this repo yet, so `npm run build` failed.
It is kept here, unchanged, so nothing is lost and the build passes.

To use it: add the Supabase-backed `lib/api.ts`, `lib/format.ts` and `lib/ui.tsx` it expects, then move it to `src/pages/Booking.tsx`.

The matching server function (`novac-initiate`) now lives in `dwell-supabase/supabase/functions/novac-initiate/index.ts`. It imports `../_shared/novac.ts`, which has not been uploaded yet.
