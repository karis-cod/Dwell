-- Chat v2: seller-only offers, files and voice notes, and monitoring.
-- Run this once in the Supabase SQL editor (after 0001 to 0008).

-- 1. Messages can carry a file, an image or a voice note.
alter table messages drop constraint if exists messages_check;
alter table messages
  add column attachment_path text,
  add column attachment_kind text check (attachment_kind in ('image','file','audio')),
  add column attachment_name text,
  add column attachment_secs integer check (attachment_secs is null or attachment_secs between 1 and 300),
  add constraint messages_content_check check (body is not null or offer_id is not null or attachment_path is not null);

-- 2. Every blocked attempt is kept for the Dwell team.
create table moderation_flags(
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  body text, reason text not null,
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);
create index on moderation_flags(created_at desc);
alter table moderation_flags enable row level security;
grant select on moderation_flags to authenticated;
grant update (reviewed) on moderation_flags to authenticated;
create policy flags_admin_read on moderation_flags for select to authenticated using (is_admin());
create policy flags_admin_update on moderation_flags for update to authenticated using (is_admin()) with check (is_admin());

-- Admins can read every chat (to monitor them).
create policy conv_admin_read on conversations for select to authenticated using (is_admin());
create policy offers_admin_read on offers for select to authenticated using (is_admin());
create policy msg_admin_read on messages for select to authenticated using (is_admin());

-- 3. The rules. Returns why a message is not allowed, or null when it is fine.
-- Fiverr-style: no contact details, no side deals, no arranging to meet before the money is paid into Dwell.
create function check_message(p_text text, p_paid boolean) returns text language plpgsql immutable as $$
declare t text := lower(coalesce(p_text,'')); squash text := regexp_replace(lower(coalesce(p_text,'')),'[^a-z0-9]','','g');
begin
  if t ~ '(\+?\d[\s().-]*){10,}' or t ~ '((zero|one|two|three|four|five|six|seven|eight|nine)\W*){7,}'
     or t ~ '\S+\s*(@|\(at\)|\[at\])\s*\S+' or t ~ 'https?://|www\.|\.(com|ng|net|org|io|co|me|ly)\y'
     or squash ~ '(whatsapp|whatsap|watsap|telegram|instagram|snapchat|facebook|wechat)'
     or t ~ '\y(dm me|call me|text me|ring me|my number|my digits|my contact|my whatsapp|reach me on|hit me up|inbox me)\y'
  then return 'contact'; end if;
  if t ~ '\y(cash|bank transfer|transfer to|account number|acct|opay|palmpay|moniepoint|kuda|paystack|flutterwave|bitcoin|usdt|gift ?card)\y'
     or t ~ '\ypay (me )?(outside|directly|offline|in person|on arrival|at the house|physically|later)\y'
     or t ~ '\y(send|give) (me )?(the )?(money|payment)\y'
  then return 'payment'; end if;
  if not p_paid and t ~ '\y(meet|meeting|meet up|see you|come over|come to the|visit|inspect|inspection|viewing|view the (room|place|house)|let''?s link|link up|come and see|pick up the key|bring the key|key handover|hand ?over)\y'
  then return 'meet_first'; end if;
  return null;
end $$;

create function conversation_paid(cid uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from conversations c join bookings b on b.room_id=c.room_id and b.renter_id=c.renter_id
                where c.id=cid and b.status in ('held','released','settled','disputed')) $$;

-- 4. All sending goes through these two functions. Direct writes to messages and offers are closed.
create function send_message(p_conversation uuid, p_body text default null, p_path text default null, p_kind text default null, p_name text default null, p_secs integer default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare b text := nullif(btrim(coalesce(p_body,'')),''); reason text; mid uuid; strikes int;
begin
  if not in_conversation(p_conversation) then raise exception 'not allowed'; end if;
  if b is null and p_path is null then raise exception 'empty message'; end if;
  if char_length(coalesce(b,'')) > 2000 then raise exception 'message too long'; end if;
  if p_path is not null and (left(p_path, 37) <> p_conversation::text || '/' or p_kind not in ('image','file','audio')) then raise exception 'bad attachment'; end if;
  select count(*) into strikes from moderation_flags where user_id=auth.uid() and created_at > now() - interval '1 hour';
  if strikes >= 5 then return jsonb_build_object('sent', false, 'reason', 'too_many'); end if;
  reason := check_message(coalesce(b,'') || ' ' || coalesce(p_name,''), conversation_paid(p_conversation));
  if reason is not null then
    insert into moderation_flags(conversation_id, user_id, body, reason) values (p_conversation, auth.uid(), coalesce(b, p_name), reason);
    return jsonb_build_object('sent', false, 'reason', reason);
  end if;
  insert into messages(conversation_id, sender_id, body, attachment_path, attachment_kind, attachment_name, attachment_secs)
    values (p_conversation, auth.uid(), b, p_path, p_kind, p_name, p_secs) returning id into mid;
  return jsonb_build_object('sent', true, 'id', mid);
end $$;

-- Only the lister makes offers, and never above the listed price. A new offer replaces the old one.
create function create_offer(p_conversation uuid, p_amount integer) returns uuid language plpgsql security definer set search_path=public as $$
declare c conversations; r rooms; oid uuid;
begin
  select * into c from conversations where id=p_conversation;
  if c.id is null or c.lister_id <> auth.uid() then raise exception 'only the lister can send an offer'; end if;
  select * into r from rooms where id=c.room_id;
  if p_amount is null or p_amount <= 0 or p_amount > r.total then raise exception 'offer must be between 1 and the listed price'; end if;
  update offers set status='declined', responded_at=now() where conversation_id=p_conversation and status='pending';
  insert into offers(conversation_id, proposer_id, amount) values (p_conversation, auth.uid(), p_amount) returning id into oid;
  insert into messages(conversation_id, sender_id, offer_id) values (p_conversation, auth.uid(), oid);
  return oid;
end $$;

drop policy if exists msg_insert on messages;
drop policy if exists offers_insert on offers;
revoke insert on messages, offers from authenticated;
grant execute on function send_message(uuid,text,text,text,text,integer), create_offer(uuid,integer) to authenticated;
revoke execute on function check_message(text,boolean), conversation_paid(uuid) from public, anon, authenticated;

-- 5. Chat files: private, 10 MB, images, PDF, Word and audio only. Only the two people in the chat (and admins) can open them.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('chat-files','chat-files',false,10485760,array['image/jpeg','image/png','image/webp','image/gif','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-m4a'])
 on conflict (id) do update set file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
create function chat_folder_ok(n text) returns boolean language sql stable security definer set search_path=public as $$
  select case when (storage.foldername(n))[1] ~ '^[0-9a-f-]{36}$' then in_conversation(((storage.foldername(n))[1])::uuid) else false end $$;
create policy "chat files insert" on storage.objects for insert to authenticated with check (bucket_id='chat-files' and chat_folder_ok(name));
create policy "chat files read" on storage.objects for select to authenticated using (bucket_id='chat-files' and (chat_folder_ok(name) or public.is_admin()));
