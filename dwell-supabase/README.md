# Dwell database (for review, Blessed owns it)

Run in order: supabase/migrations/0001 to 0006, then supabase/seed.sql. Seed users share the password Password123!
(tunde@, ada@ renters; bola@, ade@, kunle@ listers; admin@dwell.test). All @dwell.test.

Tables: profiles, properties, rooms, property_images, verification_requests, conversations, offers, messages,
bookings, payments, payment_events, disputes, reviews. View: public_listers.

Front end calls (never write money tables directly): request_booking, accept_booking, release_booking, settle_booking,
cancel_booking, open_dispute, respond_offer, resolve_dispute (admin). Edge Functions only (service role): create_payment, confirm_payment.

Sign-up: supabase.auth.signUp({email,password,options:{data:{full_name,phone,role:'renter'|'lister',lister_type:'landlord'|'agent'}}}).
Admin: make by hand: update profiles set role='admin' where id='...';
Demo: Auth > Email > turn OFF Confirm email (config.toml has it too).
