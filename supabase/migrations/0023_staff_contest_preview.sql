-- Staff (any role other than a normal user) can prepare a round before it starts:
--  * see its problems (only the problems of rounds, not every hidden problem)
--  * see who registered (get_contest_registrants)
-- Normal users still see nothing until the start time.

create or replace function public.problem_readable(p_problem integer, p_visibility text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_visibility = 'public'
      or public.has_perm(auth.uid(), 'create_problems') or public.has_perm(auth.uid(), 'edit_problems')
      or public.has_perm(auth.uid(), 'host_contests')
      or exists (select 1 from public.contest_problems cp join public.contests c on c.id = cp.contest_id
                 where cp.problem_id = p_problem and (c.starts_at <= now() or public.is_staff(auth.uid())));
$$;

create or replace function public.get_contest_problems(p_contest integer)
returns table (letter text, problem_id integer, title text, rating integer, tags text[], time_limit_ms integer)
language sql stable security definer set search_path = public as $$
  select cp.letter, pr.id, pr.title, pr.rating, pr.tags, pr.time_limit_ms
  from public.contest_problems cp join public.problems pr on pr.id = cp.problem_id
  where cp.contest_id = p_contest and (public.contest_started(p_contest) or public.is_staff(auth.uid()))
  order by cp.letter;
$$;
grant execute on function public.get_contest_problems(integer) to anon, authenticated;

drop policy if exists contest_problems_read on public.contest_problems;
create policy contest_problems_read on public.contest_problems for select to anon, authenticated
  using (public.contest_started(contest_id) or public.is_staff(auth.uid()));

-- Who registered for a round, for staff only (everyone else gets no rows).
create or replace function public.get_contest_registrants(p_contest integer)
returns table (username text, rating integer, country text, registered_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.username::text, p.rating, p.country, r.registered_at
  from public.contest_registrations r join public.profiles p on p.id = r.user_id
  where r.contest_id = p_contest and public.is_staff(auth.uid())
  order by r.registered_at;
$$;
revoke all on function public.get_contest_registrants(integer) from public;
grant execute on function public.get_contest_registrants(integer) to authenticated;
