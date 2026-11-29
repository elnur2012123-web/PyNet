-- Status page: search by (part of) a username, and keep ghosts hidden.
--  * p_search: case-insensitive part of a username ("ali" finds alice and Alibek).
--  * Contest submissions of a ghost (see 0028) are only listed for the ghost and for staff,
--    so the status page doesn't give them away.

drop function if exists public.get_status(text, integer, integer, integer);
create or replace function public.get_status(p_username text default null, p_problem integer default null,
                                             p_contest integer default null, p_limit integer default 100,
                                             p_search text default null)
returns table (id bigint, created_at timestamptz, username text, rating integer, problem_id integer, problem_title text,
               contest_id integer, letter text, verdict text, failed_test integer, time_ms integer, language text)
language sql stable security definer set search_path = public as $$
  select s.id, s.created_at, p.username::text, p.rating, s.problem_id, pr.title, s.contest_id, cp.letter,
         s.verdict, s.failed_test, s.time_ms, s.language
  from public.submissions s
  join public.profiles p on p.id = s.user_id
  join public.problems pr on pr.id = s.problem_id
  left join public.contest_problems cp on cp.contest_id = s.contest_id and cp.problem_id = s.problem_id
  where public.problem_readable(pr.id, pr.visibility)
    and (p_username is null or p.username = p_username::citext)
    and (p_search is null or btrim(p_search) = ''
         or p.username::text ilike '%' || replace(replace(replace(btrim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%')
    and (p_problem is null or s.problem_id = p_problem)
    and (p_contest is null or s.contest_id = p_contest)
    and (p.is_public or p.id = auth.uid() or public.is_staff(auth.uid()))
    and not public.is_banned(p.id)
    and (s.contest_id is null or s.user_id = auth.uid() or public.is_staff(auth.uid())
         or not exists (select 1 from public.contest_ghosts g where g.contest_id = s.contest_id and g.user_id = s.user_id))
  order by s.id desc
  limit least(greatest(p_limit, 1), 200);
$$;
grant execute on function public.get_status(text, integer, integer, integer, text) to anon, authenticated;
