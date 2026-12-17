-- A room can only have one live booking. Say so clearly, and stop new requests on a taken room.
create or replace function accept_booking(p_booking uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from bookings b join bookings o on o.room_id=b.room_id and o.id<>b.id
            where b.id=p_booking and b.lister_id=auth.uid() and b.status='requested'
              and o.status in ('accepted','held','released','disputed')) then
    raise exception 'This room already has an accepted booking. Cancel that one first, or decline this request.';
  end if;
  perform booking_step(p_booking,'requested','accepted','lister');
end $$;

create or replace function request_booking(p_room uuid, p_offer uuid default null) returns uuid language plpgsql security definer set search_path=public as $$
declare r rooms; p properties; amt int; bid uuid; o offers;
begin
  select * into r from rooms where id=p_room; select * into p from properties where id=r.property_id;
  if r.id is null or p.status<>'approved' or r.status<>'available' then raise exception 'room not available'; end if;
  if (select role from profiles where id=auth.uid())<>'renter' then raise exception 'only renters can book'; end if;
  -- Asking twice opens the booking you already have.
  select id into bid from bookings where room_id=p_room and renter_id=auth.uid()
    and status in ('requested','accepted','held','released','disputed')
    order by (status<>'requested') desc, created_at desc limit 1;
  if bid is not null then return bid; end if;
  if exists(select 1 from bookings where room_id=p_room and status in ('accepted','held','released','disputed')) then
    raise exception 'room not available';
  end if;
  amt:=r.total;
  if p_offer is not null then
    select * into o from offers where id=p_offer;
    if o.status<>'accepted' or not in_conversation(o.conversation_id) then raise exception 'offer not accepted'; end if;
    amt:=o.amount;
  end if;
  insert into bookings(room_id,renter_id,lister_id,offer_id,amount) values(p_room,auth.uid(),p.lister_id,p_offer,amt) returning id into bid;
  return bid;
end $$;
