create type booking_status as enum ('requested','accepted','held','released','settled','cancelled','disputed','refunded');
create type payment_status as enum ('initiated','successful','failed');
create type dispute_status as enum ('open','refunded','paid_out');

create table bookings(
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id),
  renter_id uuid not null references profiles(id),
  lister_id uuid not null references profiles(id),
  offer_id uuid references offers(id),
  amount integer not null check (amount>0),
  status booking_status not null default 'requested',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (renter_id<>lister_id)
);
-- One live booking per room: a second accepted/held/released/disputed booking fails.
create unique index one_live_booking_per_room on bookings(room_id) where status in ('accepted','held','released','disputed');
create index on bookings(renter_id); create index on bookings(lister_id);

create table payments(
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id),
  reference text not null unique check (char_length(reference)>=16),
  amount integer not null check (amount>0),
  currency text not null default 'NGN',
  status payment_status not null default 'initiated',
  created_at timestamptz not null default now()
);
create table payment_events(   -- webhook log. Service role only, no user policy.
  id uuid primary key default gen_random_uuid(),
  reference text, payload jsonb not null, received_at timestamptz not null default now()
);
create table disputes(
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id),
  raised_by uuid not null references profiles(id),
  reason text not null check (char_length(reason) between 5 and 1000),
  status dispute_status not null default 'open',
  admin_note text, resolved_by uuid references profiles(id),
  created_at timestamptz not null default now(), resolved_at timestamptz
);
create unique index one_open_dispute on disputes(booking_id) where status='open';
create table reviews(
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id),
  property_id uuid not null references properties(id),
  reviewer_id uuid not null references profiles(id),
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment)<=1000),
  created_at timestamptz not null default now()
);

-- Every booking and money change goes through these functions. Users never write the tables directly.
create function request_booking(p_room uuid, p_offer uuid default null) returns uuid language plpgsql security definer set search_path=public as $$
declare r rooms; p properties; amt int; bid uuid; o offers;
begin
  select * into r from rooms where id=p_room; select * into p from properties where id=r.property_id;
  if r.id is null or p.status<>'approved' or r.status<>'available' then raise exception 'room not available'; end if;
  if (select role from profiles where id=auth.uid())<>'renter' then raise exception 'only renters can book'; end if;
  amt:=r.total;
  if p_offer is not null then
    select * into o from offers where id=p_offer;
    if o.status<>'accepted' or not in_conversation(o.conversation_id) then raise exception 'offer not accepted'; end if;
    amt:=o.amount;
  end if;
  insert into bookings(room_id,renter_id,lister_id,offer_id,amount) values(p_room,auth.uid(),p.lister_id,p_offer,amt) returning id into bid;
  return bid;
end $$;

create function booking_step(p_booking uuid, p_from booking_status, p_to booking_status, p_actor text) returns void language plpgsql security definer set search_path=public as $$
declare b bookings;
begin
  select * into b from bookings where id=p_booking for update;
  if b.id is null or b.status<>p_from then raise exception 'wrong booking status'; end if;
  if (p_actor='renter' and b.renter_id<>auth.uid()) or (p_actor='lister' and b.lister_id<>auth.uid()) then raise exception 'not allowed'; end if;
  update bookings set status=p_to, updated_at=now() where id=p_booking;
end $$;
create function accept_booking(p_booking uuid) returns void language sql security definer set search_path=public as $$ select booking_step(p_booking,'requested','accepted','lister') $$;
create function release_booking(p_booking uuid) returns void language sql security definer set search_path=public as $$ select booking_step(p_booking,'held','released','renter') $$;
create function settle_booking(p_booking uuid) returns void language sql security definer set search_path=public as $$ select booking_step(p_booking,'released','settled','lister') $$;
create function cancel_booking(p_booking uuid) returns void language plpgsql security definer set search_path=public as $$
declare b bookings;
begin
  select * into b from bookings where id=p_booking for update;
  if b.id is null or b.status not in ('requested','accepted') or auth.uid() not in (b.renter_id,b.lister_id) then raise exception 'cannot cancel'; end if;
  update bookings set status='cancelled', updated_at=now() where id=p_booking;
end $$;
create function open_dispute(p_booking uuid, p_reason text) returns uuid language plpgsql security definer set search_path=public as $$
declare b bookings; d uuid;
begin
  select * into b from bookings where id=p_booking for update;
  if b.id is null or b.renter_id<>auth.uid() or b.status not in ('held') then raise exception 'cannot report a problem now'; end if;
  insert into disputes(booking_id,raised_by,reason) values(p_booking,auth.uid(),p_reason) returning id into d;
  update bookings set status='disputed', updated_at=now() where id=p_booking;
  return d;
end $$;
create function resolve_dispute(p_dispute uuid, p_refund boolean, p_note text default null) returns void language plpgsql security definer set search_path=public as $$
declare d disputes;
begin
  if not is_admin() then raise exception 'admin only'; end if;
  select * into d from disputes where id=p_dispute for update;
  if d.id is null or d.status<>'open' then raise exception 'dispute not open'; end if;
  update disputes set status=case when p_refund then 'refunded'::dispute_status else 'paid_out'::dispute_status end, admin_note=p_note, resolved_by=auth.uid(), resolved_at=now() where id=p_dispute;
  update bookings set status=case when p_refund then 'refunded'::booking_status else 'settled'::booking_status end, updated_at=now() where id=d.booking_id;
end $$;

-- Edge Function only (service role): start a payment record, and mark it paid after verifying with Novac.
create function create_payment(p_booking uuid, p_reference text) returns void language plpgsql security definer set search_path=public as $$
declare b bookings;
begin
  select * into b from bookings where id=p_booking and status='accepted';
  if b.id is null then raise exception 'booking is not payable'; end if;
  insert into payments(booking_id,reference,amount) values(p_booking,p_reference,b.amount);
end $$;
create function confirm_payment(p_reference text, p_amount int, p_currency text) returns void language plpgsql security definer set search_path=public as $$
declare pay payments;
begin
  select * into pay from payments where reference=p_reference for update;
  if pay.id is null or pay.status<>'initiated' then raise exception 'unknown or finished payment'; end if;
  if pay.amount<>p_amount or pay.currency<>p_currency then raise exception 'amount mismatch'; end if;
  update payments set status='successful' where id=pay.id;
  update bookings set status='held', updated_at=now() where id=pay.booking_id and status='accepted';
end $$;
