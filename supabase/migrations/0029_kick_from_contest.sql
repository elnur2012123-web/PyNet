-- Kick from a contest (built on contest_disqualifications from the cheat detector):
--  * kicked users are left out of the standings and ratings (already the case),
--  * they can't register for that round again,
--  * while the round runs they can't open its problems (after it ends, like everyone, they can),
--  * the round page tells them they were removed (kicked_from_contest).

-- Policies run with the visitor's rights, and nobody may read contest_disqualifications, so the
-- check goes through a security-definer helper.
create or replace function public.is_kicked(p_contest integer, p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_user = auth.uid() and exists (select 1 from public.contest_disqualifications d where d.contest_id = p_contest and d.user_id = p_user);
$$;
revoke all on function public.is_kicked(integer, uuid) from public;
grant execute on function public.is_kicked(integer, uuid) to authenticated;

drop policy if exists reg_insert on public.contest_registrations;
create policy reg_insert on public.contest_registrations for insert to authenticated
  with check (user_id = auth.uid() and not public.is_banned(auth.uid())
    and not public.is_kicked(contest_id, auth.uid())
    and exists (select 1 from public.contests c where c.id = contest_id
                and c.starts_at + make_interval(mins => c.duration_minutes) > now()));

create or replace function public.contest_problems_open(p_contest integer) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff(auth.uid()) or coalesce((
    select c.starts_at <= now() and (
             public.contest_ends_at(c.id) <= now()
             or (exists (select 1 from public.contest_registrations r where r.contest_id = c.id and r.user_id = auth.uid())
                 and not exists (select 1 from public.contest_disqualifications d where d.contest_id = c.id and d.user_id = auth.uid())))
    from public.contests c where c.id = p_contest), false);
$$;
grant execute on function public.contest_problems_open(integer) to anon, authenticated;

/** Was the signed-in user kicked from this round? (Only about yourself; the reason stays with staff.) */
create or replace function public.kicked_from_contest(p_contest integer) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from public.contest_disqualifications d where d.contest_id = p_contest and d.user_id = auth.uid());
$$;
grant execute on function public.kicked_from_contest(integer) to authenticated;

-- The staff contestants list shows who was kicked (they no longer appear as registered).
drop function if exists public.get_contest_kicked(integer);
create or replace function public.get_contest_kicked(p_contest integer)
returns table (username text, rating integer, reason text, kicked_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.username::text, p.rating, d.reason, d.created_at
  from public.contest_disqualifications d join public.profiles p on p.id = d.user_id
  where d.contest_id = p_contest and public.is_staff(auth.uid())
  order by d.created_at;
$$;
revoke all on function public.get_contest_kicked(integer) from public;
grant execute on function public.get_contest_kicked(integer) to authenticated;
