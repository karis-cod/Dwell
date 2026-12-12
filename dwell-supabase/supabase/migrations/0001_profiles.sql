-- Roles: renter (student or anyone), lister (landlord or agent), admin (made by hand only).
create type user_role as enum ('renter','lister','admin');
create type lister_type as enum ('landlord','agent');
create type verification_status as enum ('unverified','pending','verified','rejected');

create table profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'renter',
  lister_type lister_type,
  full_name text not null default '' check (char_length(full_name)<=120),
  phone text check (phone is null or phone ~ '^[0-9+ ()-]{7,20}$'),
  avatar_url text,
  verification verification_status not null default 'unverified',
  created_at timestamptz not null default now(),
  check (lister_type is null or role='lister')
);

create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;

-- Sign-up can only ever create renter or lister. Admin is promoted by hand in SQL.
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare r user_role := case when new.raw_user_meta_data->>'role'='lister' then 'lister' else 'renter' end;
begin
  insert into profiles(id,role,lister_type,full_name,phone) values(new.id,r,
    case when r='lister' then coalesce(nullif(new.raw_user_meta_data->>'lister_type','')::lister_type,'agent') end,
    coalesce(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'phone',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Users cannot change their own role or verification. SQL editor / service role (no auth.uid) can.
create function guard_profile() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not is_admin() and
     (new.role<>old.role or new.verification<>old.verification or new.lister_type is distinct from old.lister_type or new.id<>old.id)
  then raise exception 'role and verification can only be changed by an admin'; end if;
  return new;
end $$;
create trigger guard_profile before update on profiles for each row execute function guard_profile();

-- Safe public card for listers: renters see name and verification, never phone or other fields.
create view public_listers as select id, full_name, lister_type, verification, avatar_url from profiles where role='lister';
