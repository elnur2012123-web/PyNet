-- "End contest now": staff with the new end_contests permission can stop a running round early.
-- The round's length is cut to the time already played (whole minutes, rounded up), and
-- ended_at records the exact moment, so later submissions no longer count for the contest.

alter table public.contests add column if not exists ended_at timestamptz;

-- A round ended early can be shorter than 10 minutes.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.contests'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%duration_minutes%'
  loop execute format('alter table public.contests drop constraint %I', c); end loop;
end $$;
alter table public.contests add constraint contests_duration_minutes_check check (duration_minutes between 1 and 10080);

create or replace function public.all_permissions() returns text[] language sql immutable as $$
  select array['ban_users','view_logs','view_code','host_contests','create_problems','edit_problems','review_cheating','manage_roles','read_suggestions','give_plans','post_announcements','end_contests'];
$$;
update public.roles set permissions = permissions || array['end_contests']
 where (id = 'co_founder' or name ilike 'coordinator%') and not ('end_contests' = any(permissions));
update public.roles set permissions = public.all_permissions() where id = 'founder';
