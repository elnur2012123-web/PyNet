-- Other people's code during contests:
--  * Anyone taking part in a running round (registered, round not over) can't open anyone
--    else's code at all — not even for problems they solved before, and staff who compete too.
--  * Nobody (except staff who aren't competing) can open code of a problem that's in a running round.
--  * Code sent during a round stays private until that round ends.
-- "Over" uses the real end: the planned end, or ended_at when staff ended it early.

create or replace function public.contest_ends_at(p_contest integer) returns timestamptz
language sql stable security definer set search_path = public as $$
  select least(c.starts_at + make_interval(mins => c.duration_minutes), coalesce(c.ended_at, 'infinity'::timestamptz))
  from public.contests c where c.id = p_contest;
$$;
grant execute on function public.contest_ends_at(integer) to anon, authenticated;

/** True while p_user is registered for a round that is running right now. */
create or replace function public.in_running_contest(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_user is not null and exists (
    select 1 from public.contest_registrations r join public.contests c on c.id = r.contest_id
    where r.user_id = p_user and c.starts_at <= now() and public.contest_ends_at(c.id) > now());
$$;
grant execute on function public.in_running_contest(uuid) to authenticated;

create or replace function public.get_submission(p_id bigint)
returns table (id bigint, user_id uuid, username text, rating integer, problem_id integer, problem_title text, contest_id integer,
               verdict text, failed_test integer, tests_total integer, time_ms integer, created_at timestamptz,
               code text, can_view_code boolean, language text)
language sql stable security definer set search_path = public as $$
  select s.id, s.user_id, p.username::text, p.rating, s.problem_id, pr.title, s.contest_id, s.verdict, s.failed_test,
    s.tests_total, s.time_ms, s.created_at,
    case when v.ok then s.code end, v.ok, s.language
  from public.submissions s
  join public.profiles p on p.id = s.user_id
  join public.problems pr on pr.id = s.problem_id
  cross join lateral (select (
      -- your own code, always
      s.user_id = auth.uid()
      or (
        -- contestants in a running round can't open anyone else's code (staff included)
        not public.in_running_contest(auth.uid())
        and (
          -- staff with "View code" (Founder, Co-Founder, Admin…)
          public.has_perm(auth.uid(), 'view_code')
          -- everyone else: only after solving the problem yourself, never while a round
          -- with this problem is running, and never before the round the code was sent in ends
          or (exists (select 1 from public.submissions m where m.user_id = auth.uid() and m.problem_id = s.problem_id and m.verdict = 'OK')
              and not exists (select 1 from public.contest_problems cp join public.contests c on c.id = cp.contest_id
                              where cp.problem_id = s.problem_id and c.starts_at <= now() and public.contest_ends_at(c.id) > now())
              and (s.contest_id is null or public.contest_ends_at(s.contest_id) <= now()))
        )
      )
    ) as ok) v
  where s.id = p_id and public.problem_readable(pr.id, pr.visibility);
$$;
grant execute on function public.get_submission(bigint) to anon, authenticated;
