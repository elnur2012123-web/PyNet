-- Staff with "View code" (Founder, Co-Founder, Admin…) can always open code, even while they are
-- registered in a running round themselves (for example after a test submission). Everyone else
-- keeps the contest rules from 0027.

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
      -- staff with "View code": always (to check for cheating, also during rounds)
      or public.has_perm(auth.uid(), 'view_code')
      -- everyone else: not while taking part in a running round; only after solving the problem
      -- yourself; never while a round with this problem runs; contest code only after its round
      or (not public.in_running_contest(auth.uid())
          and exists (select 1 from public.submissions m where m.user_id = auth.uid() and m.problem_id = s.problem_id and m.verdict = 'OK')
          and not exists (select 1 from public.contest_problems cp join public.contests c on c.id = cp.contest_id
                          where cp.problem_id = s.problem_id and c.starts_at <= now() and public.contest_ends_at(c.id) > now())
          and (s.contest_id is null or public.contest_ends_at(s.contest_id) <= now()))
    ) as ok) v
  where s.id = p_id and public.problem_readable(pr.id, pr.visibility);
$$;
grant execute on function public.get_submission(bigint) to anon, authenticated;
