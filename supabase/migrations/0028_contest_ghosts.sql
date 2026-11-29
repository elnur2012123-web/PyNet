-- Ghost mode: staff can make a contestant a "ghost" in a round. The ghost can still register,
-- open the problems and submit, but is left out of the standings for everyone else (they still
-- see their own row, so nothing looks different to them) and is never rated for that round.

create table if not exists public.contest_ghosts (
  contest_id  integer not null references public.contests(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  reason      text not null default '' check (char_length(reason) <= 300),
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  primary key (contest_id, user_id)
);
alter table public.contest_ghosts enable row level security;
-- Nobody reads or writes it from the browser; the server checks permissions and uses the service role.
revoke all on public.contest_ghosts from anon, authenticated;

create or replace function public.get_contest_standings(p_contest integer)
returns table (rank bigint, user_id uuid, username text, rating integer, country text,
               solved integer, penalty integer, cells jsonb)
language sql stable security definer set search_path = public as $$
  with c as (
    select id, starts_at, starts_at + make_interval(mins => duration_minutes) as ends_at
    from public.contests where id = p_contest and starts_at <= now()
  ), subs as (
    select s.user_id, cp.letter, s.verdict, s.created_at
    from public.submissions s
    join c on s.contest_id = c.id and s.created_at < c.ends_at
    join public.contest_problems cp on cp.contest_id = c.id and cp.problem_id = s.problem_id
    where s.verdict <> 'CE' and not public.is_banned(s.user_id)
      and not exists (select 1 from public.contest_disqualifications d where d.contest_id = c.id and d.user_id = s.user_id)
      -- ghosts: hidden from everyone but themselves (and from the rating calculation)
      and (s.user_id = auth.uid() or not exists (select 1 from public.contest_ghosts g where g.contest_id = c.id and g.user_id = s.user_id))
  ), first_ok as (
    select user_id, letter, min(created_at) as ok_at from subs where verdict = 'OK' group by 1, 2
  ), per as (
    select s.user_id, s.letter,
      fo.ok_at is not null as ok,
      count(*) filter (where s.verdict <> 'OK' and (fo.ok_at is null or s.created_at < fo.ok_at))::int as wrong,
      case when fo.ok_at is not null then floor(extract(epoch from fo.ok_at - (select starts_at from c)) / 60)::int end as minute
    from subs s left join first_ok fo on fo.user_id = s.user_id and fo.letter = s.letter
    group by s.user_id, s.letter, fo.ok_at
  ), agg as (
    select user_id,
      count(*) filter (where ok)::int as solved,
      coalesce(sum(minute + 20 * wrong) filter (where ok), 0)::int as penalty,
      jsonb_object_agg(letter, jsonb_build_object('ok', ok, 'wrong', wrong, 'minute', minute)) as cells
    from per group by user_id
  )
  select rank() over (order by a.solved desc, a.penalty asc), a.user_id, p.username::text, p.rating, p.country,
         a.solved, a.penalty, a.cells
  from agg a join public.profiles p on p.id = a.user_id
  order by 1, p.username;
$$;
grant execute on function public.get_contest_standings(integer) to anon, authenticated;

-- The rating calculation runs with the service role (auth.uid() is null), so ghosts are never rated.

-- The staff contestants list also says who is a ghost.
drop function if exists public.get_contest_registrants(integer);
create or replace function public.get_contest_registrants(p_contest integer)
returns table (username text, rating integer, country text, registered_at timestamptz, ghost boolean)
language sql stable security definer set search_path = public as $$
  select p.username::text, p.rating, p.country, r.registered_at,
         exists (select 1 from public.contest_ghosts g where g.contest_id = r.contest_id and g.user_id = r.user_id)
  from public.contest_registrations r join public.profiles p on p.id = r.user_id
  where r.contest_id = p_contest and public.is_staff(auth.uid())
  order by r.registered_at;
$$;
revoke all on function public.get_contest_registrants(integer) from public;
grant execute on function public.get_contest_registrants(integer) to authenticated;
