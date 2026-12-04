-- Direct messages between users.
--  * Anyone signed in can message anyone, unless the receiver chose "friends only" or "nobody"
--    in Settings, or one of the two blocked the other.
--  * Only the two people in a conversation can read it. Staff can't read private messages;
--    they only see a message when the receiver reports it (copied into the moderation log).
--  * During a running round, contestants can't send or receive messages (no sharing solutions).
--    Staff can still message them (warnings), and they can still read older messages.
--  * Banned users can't send. Limits against spam: 15 messages a minute, 300 a day,
--    and 30 new people a day.
-- Sending goes through send_message() so every rule is checked in one place.

alter table public.profiles add column if not exists dm_policy text not null default 'everyone';
grant update (dm_policy) on public.profiles to authenticated;
do $$ begin
  alter table public.profiles add constraint profiles_dm_policy_check check (dm_policy in ('everyone', 'friends', 'nobody'));
exception when duplicate_object then null; end $$;

create table if not exists public.direct_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index if not exists dm_pair_idx on public.direct_messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), id desc);
create index if not exists dm_sender_idx on public.direct_messages (sender_id, created_at desc);
create index if not exists dm_unread_idx on public.direct_messages (recipient_id) where read_at is null;

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.direct_messages enable row level security;
alter table public.user_blocks enable row level security;
revoke all on public.direct_messages from anon, authenticated;
grant select, delete on public.direct_messages to authenticated;
revoke all on public.user_blocks from anon, authenticated;
grant select, insert, delete on public.user_blocks to authenticated;

-- Only the two people in the conversation can read a message; the sender can unsend it.
drop policy if exists dm_read on public.direct_messages;
create policy dm_read on public.direct_messages for select to authenticated
  using (auth.uid() in (sender_id, recipient_id));
drop policy if exists dm_unsend on public.direct_messages;
create policy dm_unsend on public.direct_messages for delete to authenticated
  using (sender_id = auth.uid());

-- Your own block list only.
drop policy if exists blocks_own on public.user_blocks;
create policy blocks_own on public.user_blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

/** Why the signed-in user can't message p_to right now (null = they can). */
create or replace function public.dm_blocker(p_to uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); v_policy text; v_staff boolean;
begin
  if me is null then return 'not_signed_in'; end if;
  if p_to is null or not exists (select 1 from public.profiles where id = p_to) then return 'not_found'; end if;
  if p_to = me then return 'self'; end if;
  if public.is_banned(me) then return 'banned'; end if;
  v_staff := public.is_staff(me);
  if exists (select 1 from public.user_blocks where blocker_id = me and blocked_id = p_to) then return 'you_blocked'; end if;
  -- don't tell people they were blocked: it looks the same as "doesn't accept messages"
  if not v_staff and exists (select 1 from public.user_blocks where blocker_id = p_to and blocked_id = me) then return 'closed'; end if;
  select dm_policy into v_policy from public.profiles where id = p_to;
  if not v_staff and v_policy = 'nobody' then return 'closed'; end if;
  if not v_staff and v_policy = 'friends' and not exists (
    select 1 from public.friendships f where f.status = 'accepted'
      and ((f.requester_id = me and f.receiver_id = p_to) or (f.requester_id = p_to and f.receiver_id = me))) then return 'friends_only'; end if;
  if not v_staff and public.in_running_contest(me) then return 'in_contest'; end if;
  if not v_staff and public.in_running_contest(p_to) then return 'they_in_contest'; end if;
  return null;
end $$;
revoke all on function public.dm_blocker(uuid) from public;
grant execute on function public.dm_blocker(uuid) to authenticated;

/** Opening a chat by username: who it is and whether I can write to them (reason when not). */
create or replace function public.dm_target(p_username text)
returns table (user_id uuid, username text, display_name text, avatar_url text, blocked_reason text)
language sql stable security definer set search_path = public as $$
  select p.id, p.username::text, p.display_name, p.avatar_url, public.dm_blocker(p.id)
  from public.profiles p where p.username = p_username::citext and auth.uid() is not null;
$$;
revoke all on function public.dm_target(text) from public;
grant execute on function public.dm_target(text) to authenticated;

create or replace function public.send_message(p_to uuid, p_body text) returns bigint
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); v_why text; v_id bigint; v_body text := btrim(coalesce(p_body, ''));
begin
  v_why := public.dm_blocker(p_to);
  if v_why is not null then raise exception 'dm:%', v_why using errcode = 'P0001'; end if;
  if char_length(v_body) = 0 then raise exception 'dm:empty' using errcode = 'P0001'; end if;
  if char_length(v_body) > 2000 then raise exception 'dm:too_long' using errcode = 'P0001'; end if;
  if not public.is_staff(me) then
    if (select count(*) from public.direct_messages where sender_id = me and created_at > now() - interval '1 minute') >= 15
       or (select count(*) from public.direct_messages where sender_id = me and created_at > now() - interval '1 day') >= 300 then
      raise exception 'dm:slow_down' using errcode = 'P0001';
    end if;
    -- conversations this user started in the last day (their first message came first)
    if (select count(*) from (
          select d.recipient_id from public.direct_messages d
          where d.sender_id = me and d.created_at > now() - interval '1 day'
          group by d.recipient_id
          having min(d.id) = (select min(e.id) from public.direct_messages e
                              where least(e.sender_id, e.recipient_id) = least(me, d.recipient_id)
                                and greatest(e.sender_id, e.recipient_id) = greatest(me, d.recipient_id))) started) >= 30
       and not exists (select 1 from public.direct_messages where least(sender_id, recipient_id) = least(me, p_to)
                         and greatest(sender_id, recipient_id) = greatest(me, p_to)) then
      raise exception 'dm:slow_down' using errcode = 'P0001';
    end if;
  end if;
  insert into public.direct_messages (sender_id, recipient_id, body) values (me, p_to, v_body) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.send_message(uuid, text) from public;
grant execute on function public.send_message(uuid, text) to authenticated;

/** My conversations, newest first: the other person, the last message and how many I haven't read. */
create or replace function public.get_conversations()
returns table (user_id uuid, username text, display_name text, avatar_url text, last_body text, last_at timestamptz,
               last_from_me boolean, unread integer, blocked boolean)
language sql stable security definer set search_path = public as $$
  with mine as (
    select d.*, case when d.sender_id = auth.uid() then d.recipient_id else d.sender_id end as other
    from public.direct_messages d where auth.uid() in (d.sender_id, d.recipient_id)
  ), last as (
    select distinct on (other) other, body, created_at, sender_id = auth.uid() as from_me from mine order by other, id desc
  )
  select l.other, p.username::text, p.display_name, p.avatar_url, left(l.body, 140), l.created_at, l.from_me,
         (select count(*)::int from mine m where m.other = l.other and m.recipient_id = auth.uid() and m.read_at is null),
         exists (select 1 from public.user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = l.other)
  from last l join public.profiles p on p.id = l.other
  order by l.created_at desc
  limit 200;
$$;
revoke all on function public.get_conversations() from public;
grant execute on function public.get_conversations() to authenticated;

/** One conversation, 50 messages at a time (older ones with p_before). */
create or replace function public.get_thread(p_other uuid, p_before bigint default null)
returns table (id bigint, from_me boolean, body text, created_at timestamptz, read_at timestamptz)
language sql stable security definer set search_path = public as $$
  select * from (
    select d.id, d.sender_id = auth.uid(), d.body, d.created_at, d.read_at
    from public.direct_messages d
    where least(d.sender_id, d.recipient_id) = least(auth.uid(), p_other)
      and greatest(d.sender_id, d.recipient_id) = greatest(auth.uid(), p_other)
      and (p_before is null or d.id < p_before)
    order by d.id desc limit 50
  ) t order by id;
$$;
revoke all on function public.get_thread(uuid, bigint) from public;
grant execute on function public.get_thread(uuid, bigint) to authenticated;

create or replace function public.mark_thread_read(p_other uuid) returns void
language sql volatile security definer set search_path = public as $$
  update public.direct_messages set read_at = now()
  where recipient_id = auth.uid() and sender_id = p_other and read_at is null;
$$;
revoke all on function public.mark_thread_read(uuid) from public;
grant execute on function public.mark_thread_read(uuid) to authenticated;

create or replace function public.unread_message_count() returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.direct_messages where recipient_id = auth.uid() and read_at is null;
$$;
revoke all on function public.unread_message_count() from public;
grant execute on function public.unread_message_count() to authenticated;

/** The receiver reports a message: staff see it (and only it) in the moderation log. */
create or replace function public.report_message(p_id bigint, p_reason text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare m public.direct_messages;
begin
  select * into m from public.direct_messages where id = p_id and recipient_id = auth.uid();
  if not found then raise exception 'dm:not_found' using errcode = 'P0001'; end if;
  if exists (select 1 from public.moderation_log where action = 'message_report' and actor_id = auth.uid() and details like '#' || p_id || ' %') then return; end if;
  insert into public.moderation_log (actor_id, action, target_id, details)
  values (auth.uid(), 'message_report', m.sender_id,
          '#' || p_id || ' ' || left(coalesce(nullif(btrim(p_reason), ''), 'no reason'), 200) || ' | message: ' || left(m.body, 1000));
end $$;
revoke all on function public.report_message(bigint, text) from public;
grant execute on function public.report_message(bigint, text) to authenticated;

-- Live updates (Supabase Realtime respects the read policy above).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.direct_messages;
  end if;
exception when duplicate_object then null; end $$;
