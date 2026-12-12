create type listing_status as enum ('pending','approved','rejected','archived');
create type room_status as enum ('available','booked','unavailable');

create table properties(
  id uuid primary key default gen_random_uuid(),
  lister_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  area text not null,
  description text not null default '',
  facilities text[] not null default '{}',
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  status listing_status not null default 'pending',
  admin_note text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table rooms(
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  type text not null check (type in ('Single room','Self-contain','Flat')),
  rent integer not null check (rent>0),
  agent_fee integer not null default 0 check (agent_fee>=0),
  caution_fee integer not null default 0 check (caution_fee>=0),
  other_fees integer not null default 0 check (other_fees>=0),
  total integer generated always as (rent+agent_fee+caution_fee+other_fees) stored,
  status room_status not null default 'available'
);
create table property_images(
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  path text not null,            -- storage path in bucket property-images (seed uses full https URLs)
  position smallint not null default 0
);
create table verification_requests(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  id_doc_path text not null,     -- private bucket verification-docs
  authority_doc_path text,
  owner_phone text,
  status verification_status not null default 'pending',
  admin_note text,
  reviewed_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create index on properties(lister_id); create index on properties(status);
create index on rooms(property_id); create index on property_images(property_id);

-- Only admins can approve a listing. Listers always start (and stay) pending when they edit.
create function guard_property() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not is_admin() then
    if tg_op='INSERT' then new.status:='pending'; new.is_sample:=false; new.admin_note:=null;
    elsif new.status<>old.status and new.status<>'archived' then raise exception 'only an admin can change listing status';
    elsif new.lister_id<>old.lister_id or new.admin_note is distinct from old.admin_note then raise exception 'not allowed'; end if;
  end if;
  return new;
end $$;
create trigger guard_property before insert or update on properties for each row execute function guard_property();

create function can_see_property(pid uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from properties p where p.id=pid and (p.status='approved' or p.lister_id=auth.uid() or is_admin())) $$;
create function owns_property(pid uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from properties p where p.id=pid and p.lister_id=auth.uid()) $$;
