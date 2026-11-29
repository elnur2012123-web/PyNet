-- Staff (Founder, Co-Founder, Admin, Coordinators — any staff role) also see disqualified/kicked
-- contestants and ghosts in the standings: marked, at the bottom, without a place, so the places
-- of everyone else don't change. Everyone else sees the standings exactly as before (DQ and ghosts
-- left out; a ghost still sees themselves), and the rating calculation (service role, no signed-in
-- user) never sees them.

drop function if exists public.get_contest_standings(integer);
create or replace function public.get_contest_standings(p_contest integer)
returns table (rank bigint, user_id uuid, username text, rating integer, country text,
               solved integer, penalty integer, cells jsonb, disqualified boolean, ghost boolean)
language sql stable security definer set search_path = public as $$
  with c as (
    select id, starts_at, starts_at + make_interval(mins => duration_minutes) as ends_at
    from public.contests where id = p_contest and starts_at <= now()
  ), subs as (
    select s.user_id, cp.letter, s.verdict, s.created_at,
           exists (select 1 from public.contest_disqualifications d where d.contest_id = c.id and d.user_id = s.user_id) as dq,
           exists (select 1 from public.contest_ghosts g where g.contest_id = c.id and g.user_id = s.user_id) as gh
    from public.submissions s
    join c on s.contest_id = c.id and s.created_at < c.ends_at
    join public.contest_problems cp on cp.contest_id = c.id and cp.problem_id = s.problem_id
    where s.verdict <> 'CE' and not public.is_banned(s.user_id)
  ), visible as (
    -- DQ: staff only. Ghosts: staff and the ghost themselves.
    select * from subs
    where (not dq or public.is_staff(auth.uid()))
      and (not gh or user_id = auth.uid() or public.is_staff(auth.uid()))
  ), first_ok as (
    select user_id, letter, min(created_at) as ok_at from visible where verdict = 'OK' group by 1, 2
  ), per as (
    select v.user_id, v.letter,
      fo.ok_at is not null as ok,
      count(*) filter (where v.verdict <> 'OK' and (fo.ok_at is null or v.created_at < fo.ok_at))::int as wrong,
      case when fo.ok_at is not null then floor(extract(epoch from fo.ok_at - (select starts_at from c)) / 60)::int end as minute
    from visible v left join first_ok fo on fo.user_id = v.user_id and fo.letter = v.letter
    group by v.user_id, v.letter, fo.ok_at
  ), agg as (
    select p.user_id,
      count(*) filter (where p.ok)::int as solved,
      coalesce(sum(p.minute + 20 * p.wrong) filter (where p.ok), 0)::int as penalty,
      jsonb_object_agg(p.letter, jsonb_build_object('ok', p.ok, 'wrong', p.wrong, 'minute', p.minute)) as cells,
      bool_or(v.dq) as dq,
      -- a ghost looking at their own row should not see that they are a ghost
      bool_or(v.gh) and public.is_staff(auth.uid()) as gh
    from per p join (select distinct user_id, dq, gh from visible) v on v.user_id = p.user_id
    group by p.user_id
  )
  -- DQ and (for staff) ghosts get no place, so everyone else keeps the place the public sees.
  select case when a.dq or a.gh then null
              else rank() over (partition by (a.dq or a.gh) order by a.solved desc, a.penalty asc) end,
         a.user_id, pr.username::text, pr.rating, pr.country, a.solved, a.penalty, a.cells, a.dq, a.gh
  from agg a join public.profiles pr on pr.id = a.user_id
  order by (a.dq or a.gh), a.solved desc, a.penalty asc, pr.username;
$$;
grant execute on function public.get_contest_standings(integer) to anon, authenticated;
