-- Who can see a round's problems:
--   before the start   staff only
--   while it runs      registered contestants and staff (anyone can still register during the round)
--   after it ends      everyone, for practice
-- Public problems stay public whatever round they are in.

create or replace function public.contest_problems_open(p_contest integer) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff(auth.uid()) or coalesce((
    select c.starts_at <= now() and (
             c.starts_at + make_interval(mins => c.duration_minutes) <= now()
             or exists (select 1 from public.contest_registrations r where r.contest_id = c.id and r.user_id = auth.uid()))
    from public.contests c where c.id = p_contest), false);
$$;
grant execute on function public.contest_problems_open(integer) to anon, authenticated;

create or replace function public.problem_readable(p_problem integer, p_visibility text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_visibility = 'public'
      or public.has_perm(auth.uid(), 'create_problems') or public.has_perm(auth.uid(), 'edit_problems')
      or public.has_perm(auth.uid(), 'host_contests')
      or exists (select 1 from public.contest_problems cp
                 where cp.problem_id = p_problem and public.contest_problems_open(cp.contest_id));
$$;

create or replace function public.get_contest_problems(p_contest integer)
returns table (letter text, problem_id integer, title text, rating integer, tags text[], time_limit_ms integer)
language sql stable security definer set search_path = public as $$
  select cp.letter, pr.id, pr.title, pr.rating, pr.tags, pr.time_limit_ms
  from public.contest_problems cp join public.problems pr on pr.id = cp.problem_id
  where cp.contest_id = p_contest and public.contest_problems_open(p_contest)
  order by cp.letter;
$$;
grant execute on function public.get_contest_problems(integer) to anon, authenticated;

drop policy if exists contest_problems_read on public.contest_problems;
create policy contest_problems_read on public.contest_problems for select to anon, authenticated
  using (public.contest_problems_open(contest_id));

-- Just the letters (A, B, C…) of a started round, for the standings of people who can't open the problems.
create or replace function public.get_contest_letters(p_contest integer) returns setof text
language sql stable security definer set search_path = public as $$
  select cp.letter from public.contest_problems cp
  where cp.contest_id = p_contest and public.contest_started(p_contest)
  order by cp.letter;
$$;
grant execute on function public.get_contest_letters(integer) to anon, authenticated;
