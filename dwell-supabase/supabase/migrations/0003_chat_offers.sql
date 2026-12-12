create type offer_status as enum ('pending','accepted','declined');

create table conversations(
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  renter_id uuid not null references profiles(id) on delete cascade,
  lister_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(room_id,renter_id), check (renter_id<>lister_id)
);
create table offers(
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  proposer_id uuid not null references profiles(id),
  amount integer not null check (amount>0),
  status offer_status not null default 'pending',
  created_at timestamptz not null default now(), responded_at timestamptz
);
create table messages(
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  body text check (body is null or char_length(body) between 1 and 2000),
  offer_id uuid references offers(id),
  created_at timestamptz not null default now(),
  check (body is not null or offer_id is not null)
);
create index on messages(conversation_id,created_at); create index on conversations(renter_id); create index on conversations(lister_id);

create function in_conversation(cid uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from conversations c where c.id=cid and auth.uid() in (c.renter_id,c.lister_id)) $$;

-- The other person accepts or declines. Proposer cannot answer their own offer.
create function respond_offer(p_offer uuid, p_accept boolean) returns void language plpgsql security definer set search_path=public as $$
declare o offers;
begin
  select * into o from offers where id=p_offer for update;
  if o.id is null or o.status<>'pending' then raise exception 'offer not open'; end if;
  if o.proposer_id=auth.uid() or not in_conversation(o.conversation_id) then raise exception 'not allowed'; end if;
  update offers set status=case when p_accept then 'accepted'::offer_status else 'declined'::offer_status end, responded_at=now() where id=p_offer;
end $$;
