-- The two views run with owner rights, so writing through them would skip row security.
-- They are for reading only.
revoke insert, update, delete, truncate on public.public_listers, public.counterparties from anon, authenticated;
