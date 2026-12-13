-- Profiles are private. This view lets people see the NAME of the person on the other side of
-- their own bookings and chats (and themselves), and lets admins see everyone. No phone or other fields.
create view counterparties as
select p.id, p.full_name from profiles p
where p.id = auth.uid()
   or is_admin()
   or exists(select 1 from bookings b where (b.renter_id=p.id and b.lister_id=auth.uid()) or (b.lister_id=p.id and b.renter_id=auth.uid()))
   or exists(select 1 from conversations c where (c.renter_id=p.id and c.lister_id=auth.uid()) or (c.lister_id=p.id and c.renter_id=auth.uid()));
grant select on counterparties to authenticated;
