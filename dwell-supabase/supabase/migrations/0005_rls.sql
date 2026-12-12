do $$ declare t text; begin
  foreach t in array array['profiles','properties','rooms','property_images','verification_requests','conversations','offers','messages','bookings','payments','payment_events','disputes','reviews'] loop
    execute format('alter table %I enable row level security',t);
    execute format('revoke all on %I from anon, authenticated',t);
  end loop; end $$;
-- Reads and the few direct writes users need. Money tables have no write grants at all.
grant select on profiles,properties,rooms,property_images,verification_requests,conversations,offers,messages,bookings,payments,disputes,reviews to authenticated;
grant select on properties,rooms,property_images,reviews to anon;
grant select on public_listers to anon, authenticated;
grant update(full_name,phone,avatar_url) on profiles to authenticated;
grant insert,update on properties to authenticated; grant insert,update,delete on rooms,property_images to authenticated;
grant insert on verification_requests,conversations,offers,messages,reviews to authenticated;

create policy profiles_read on profiles for select to authenticated using (id=auth.uid() or is_admin());
create policy profiles_update on profiles for update to authenticated using (id=auth.uid() or is_admin()) with check (id=auth.uid() or is_admin());
grant update(role,verification,lister_type) on profiles to authenticated; -- guarded by trigger; admin only in practice

create policy properties_read on properties for select using (status='approved' or lister_id=auth.uid() or is_admin());
create policy properties_insert on properties for insert to authenticated with check (lister_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='lister'));
create policy properties_update on properties for update to authenticated using (lister_id=auth.uid() or is_admin()) with check (lister_id=auth.uid() or is_admin());

create policy rooms_read on rooms for select using (can_see_property(property_id));
create policy rooms_write on rooms for all to authenticated using (owns_property(property_id) or is_admin()) with check (owns_property(property_id) or is_admin());
create policy images_read on property_images for select using (can_see_property(property_id));
create policy images_write on property_images for all to authenticated using (owns_property(property_id) or is_admin()) with check (owns_property(property_id) or is_admin());

create policy verif_read on verification_requests for select to authenticated using (user_id=auth.uid() or is_admin());
create policy verif_insert on verification_requests for insert to authenticated with check (user_id=auth.uid() and status='pending');
grant update on verification_requests to authenticated;
create policy verif_admin on verification_requests for update to authenticated using (is_admin()) with check (is_admin());

create policy conv_read on conversations for select to authenticated using (auth.uid() in (renter_id,lister_id));
create policy conv_insert on conversations for insert to authenticated with check (
  renter_id=auth.uid() and lister_id=(select p.lister_id from rooms r join properties p on p.id=r.property_id where r.id=room_id and p.status='approved'));
create policy offers_read on offers for select to authenticated using (in_conversation(conversation_id));
create policy offers_insert on offers for insert to authenticated with check (proposer_id=auth.uid() and status='pending' and in_conversation(conversation_id));
create policy msg_read on messages for select to authenticated using (in_conversation(conversation_id));
create policy msg_insert on messages for insert to authenticated with check (sender_id=auth.uid() and in_conversation(conversation_id));

create policy bookings_read on bookings for select to authenticated using (auth.uid() in (renter_id,lister_id) or is_admin());
create policy payments_read on payments for select to authenticated using (is_admin() or exists(select 1 from bookings b where b.id=booking_id and b.renter_id=auth.uid()));
create policy disputes_read on disputes for select to authenticated using (is_admin() or exists(select 1 from bookings b where b.id=booking_id and auth.uid() in (b.renter_id,b.lister_id)));

create policy reviews_read on reviews for select using (can_see_property(property_id));
create policy reviews_insert on reviews for insert to authenticated with check (reviewer_id=auth.uid() and exists(
  select 1 from bookings b where b.id=booking_id and b.renter_id=auth.uid() and b.status='settled' and b.room_id in (select id from rooms where property_id=reviews.property_id)));

-- Functions: users call the booking ones; only service_role may touch payment ones.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function is_admin(),can_see_property(uuid),owns_property(uuid),in_conversation(uuid) to anon, authenticated;
grant execute on function respond_offer(uuid,boolean),request_booking(uuid,uuid),accept_booking(uuid),release_booking(uuid),settle_booking(uuid),cancel_booking(uuid),open_dispute(uuid,text),resolve_dispute(uuid,boolean,text) to authenticated;
grant execute on function create_payment(uuid,text),confirm_payment(text,int,text) to service_role;
revoke execute on function booking_step(uuid,booking_status,booking_status,text) from authenticated;

do $$ begin if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  alter publication supabase_realtime add table messages, offers, bookings; end if; end $$;
