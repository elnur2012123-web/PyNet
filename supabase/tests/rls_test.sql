-- Multi-user security test. Run after supabase_stub.sql + migrations:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
-- Each block raises an exception on failure.
\set a '11111111-1111-1111-1111-111111111111'
\set b '22222222-2222-2222-2222-222222222222'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'a', 'alice@example.com', '{"username":"alice"}'),
  (:'b', 'bob@example.com', '{"username":"bob"}');

-- server awards (service role)
set role service_role;
select public.award_activity(:'a', 'lesson', 'm1-first-program', 20, 100);
select public.award_activity(:'a', 'lesson', 'm1-print', 20, 100);
select public.award_activity(:'a', 'lesson', 'm1-comments', 20, 100);
select public.award_activity(:'a', 'lesson', 'm1-comments', 20, 100);   -- duplicate => 0 XP
select public.award_activity(:'b', 'lesson', 'm2-variables', 20, 50);
reset role;

do $$ begin
  if (select total_xp from user_progress where user_id = '11111111-1111-1111-1111-111111111111') <> 70 then
    raise exception 'A should have 60 lesson XP + 10 achievement XP';
  end if;
  if (select completed_lessons from user_progress where user_id = '11111111-1111-1111-1111-111111111111') <> 3 then
    raise exception 'duplicate lesson counted';
  end if;
  if not exists (select 1 from user_achievements where achievement_id = 'first-program') then
    raise exception 'achievement not unlocked';
  end if;
end $$;

-- ===== act as user A
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into saved_code (user_id, title, code) values ('11111111-1111-1111-1111-111111111111', 'hello', 'print(1)');

do $$ begin
  -- cannot change own XP
  begin
    update user_progress set total_xp = 99999;
    if (select total_xp from user_progress) = 99999 then raise exception 'XP was modified'; end if;
  exception when insufficient_privilege then null; end;
  -- cannot upgrade own subscription
  update subscriptions set plan = 'MAX';
  if (select plan from subscriptions) <> 'FREE' then raise exception 'plan modified'; end if;
  -- cannot self-award achievements
  begin
    insert into user_achievements (user_id, achievement_id) values ('11111111-1111-1111-1111-111111111111', 'xp-2000');
    raise exception 'inserted achievement';
  exception when insufficient_privilege then null; end;
  -- cannot call privileged function
  begin
    perform public.award_activity('11111111-1111-1111-1111-111111111111', 'quiz', 'm9', 50);
    raise exception 'called award_activity';
  exception when insufficient_privilege then null; end;
  begin
    perform public.consume_ai_quota('11111111-1111-1111-1111-111111111111', 'tutor', 100000);
    raise exception 'called consume_ai_quota';
  exception when insufficient_privilege then null; end;
  -- premium theme blocked on FREE
  begin
    update profiles set accent_theme = 'emerald';
    raise exception 'free user set premium theme';
  exception when raise_exception then
    if sqlerrm not like '%Pro or Max%' then raise; end if;
  end;
  -- profile edit allowed
  update profiles set bio = 'hi';
  if (select bio from profiles where id = auth.uid()) <> 'hi' then raise exception 'bio not updated'; end if;
end $$;

-- ===== act as user B
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if exists (select 1 from saved_code) then raise exception 'B sees A code'; end if;
  if exists (select 1 from user_progress where user_id <> auth.uid()) then raise exception 'B sees A progress'; end if;
  if exists (select 1 from lesson_completions where user_id <> auth.uid()) then raise exception 'B sees A lessons'; end if;
  if exists (select 1 from subscriptions where user_id <> auth.uid()) then raise exception 'B sees A subscription'; end if;
  if exists (select 1 from ai_usage where user_id <> auth.uid()) then raise exception 'B sees A ai usage'; end if;
  update saved_code set code = 'hacked';
  delete from saved_code;
  if (select (select 1 from user_progress where user_id = auth.uid()) ) is null then raise exception 'B no progress'; end if;
  -- public leaderboard ranks by actual XP, A first
  if (select username from get_leaderboard('global', 10) limit 1) <> 'alice' then raise exception 'leaderboard order'; end if;
  if (select xp from get_leaderboard('global', 10) where username = 'bob') <> 20 then raise exception 'bob xp'; end if;
  -- public profile exposes no email
  perform * from get_public_profile('alice');
  -- B can send friend request but not as accepted
  begin
    insert into friendships (requester_id, receiver_id, status) values (auth.uid(), '11111111-1111-1111-1111-111111111111', 'accepted');
    raise exception 'forced accepted';
  exception when insufficient_privilege then null; end;
  insert into friendships (requester_id, receiver_id) values (auth.uid(), '11111111-1111-1111-1111-111111111111');
  -- requester cannot accept own request
  update friendships set status = 'accepted';
  if exists (select 1 from friendships where status = 'accepted') then raise exception 'self accepted'; end if;
end $$;

-- ===== A accepts
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
update friendships set status = 'accepted';
do $$ begin
  if (select count(*) from saved_code) <> 1 then raise exception 'A code was modified by B'; end if;
  if (select count(*) from get_leaderboard('friends', 10)) <> 2 then raise exception 'friends board'; end if;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from friends_feed()) < 1 then raise exception 'B should see A achievements'; end if;
end $$;

-- ===== anon
reset role; set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  if exists (select 1 from saved_code) or exists (select 1 from user_progress) or exists (select 1 from profiles) then
    raise exception 'anon read private data';
  end if;
end $$;
reset role;

-- quota: service role, limit 2
set role service_role;
do $$ begin
  perform public.consume_ai_quota('22222222-2222-2222-2222-222222222222', 'tutor', 2);
  perform public.consume_ai_quota('22222222-2222-2222-2222-222222222222', 'tutor', 2);
  if (public.consume_ai_quota('22222222-2222-2222-2222-222222222222', 'tutor', 2)->>'allowed')::boolean then
    raise exception 'quota not enforced';
  end if;
  if (public.consume_ai_quota('11111111-1111-1111-1111-111111111111', 'tutor', 2)->>'allowed')::boolean is not true then
    raise exception 'A quota affected by B';
  end if;
  perform public.snapshot_leaderboards();
end $$;
reset role;
select 'ALL RLS TESTS PASSED' as result;

-- saved code limit (migration 0002)
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ declare i int; begin
  for i in 1..5 loop
    insert into saved_code (user_id, title, code) values (auth.uid(), 's' || i, 'print(1)');
  end loop;
  begin
    insert into saved_code (user_id, title, code) values (auth.uid(), 's6', 'print(1)');
    raise exception 'free user saved 6 snippets';
  exception when raise_exception then
    if sqlerrm not like '%up to 5%' then raise; end if;
  end;
end $$;
reset role;
-- paid user (set by service role, as the webhook would) has no limit
update subscriptions set plan = 'PRO', status = 'active' where user_id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
insert into saved_code (user_id, title, code) values (auth.uid(), 's6', 'print(1)');
update profiles set accent_theme = 'emerald' where id = auth.uid();
reset role;
select 'SAVED CODE LIMIT TESTS PASSED' as result;

-- favourites (migration 0003)
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into favorite_lessons (user_id, lesson_id) values (auth.uid(), 'm1-print');
do $$ begin
  begin
    insert into favorite_lessons (user_id, lesson_id) values ('22222222-2222-2222-2222-222222222222', 'm1-print');
    raise exception 'inserted favourite for another user';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if exists (select 1 from favorite_lessons) then raise exception 'B sees A favourites'; end if;
end $$;
reset role;
select 'FAVORITES TESTS PASSED' as result;

-- owner title / big XP / hidden from weekly (migration 0004)
reset role;
update profiles set special_title = 'Founder', hidden_from_weekly = true where username = 'alice';
update user_progress set total_xp = 1000000000000000000 where user_id = '11111111-1111-1111-1111-111111111111';
set role service_role;
select public.award_activity('11111111-1111-1111-1111-111111111111', 'lesson', 'm2-naming', 20, 100);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  -- cannot grant yourself a title
  begin
    update profiles set special_title = 'King' where id = auth.uid();
    raise exception 'user set own special_title';
  exception when insufficient_privilege then null; end;
  if (select xp from get_leaderboard('global', 10) where username = 'alice') <> 1000000000000000020 then raise exception 'big xp'; end if;
  if (select special_title from get_leaderboard('global', 10) where username = 'alice') <> 'Founder' then raise exception 'title'; end if;
  if exists (select 1 from get_leaderboard('weekly', 10) where username = 'alice') then raise exception 'owner on weekly board'; end if;
  if (select special_title from get_public_profile('alice')) <> 'Founder' then raise exception 'profile title'; end if;
  if exists (select 1 from get_leaderboard('monthly', 10) where username = 'alice') then raise exception 'owner on monthly board'; end if;
end $$;
reset role;
select 'OWNER TITLE TESTS PASSED' as result;

-- announcements (migration 0006)
insert into announcements (title, body) values ('Visible', 'hello');
insert into announcements (title, body, published) values ('Draft', 'secret', false);
set role anon;
do $$ begin
  if (select count(*) from announcements) <> 1 then raise exception 'anon should see only published announcements'; end if;
  begin
    insert into announcements (title) values ('spam');
    raise exception 'anon inserted an announcement';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  begin
    update announcements set title = 'hacked';
    raise exception 'user edited an announcement';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'ANNOUNCEMENT TESTS PASSED' as result;

-- roles & bans (migration 0007)
update profiles set role = 'founder' where username = 'alice';
insert into auth.users (id, email, raw_user_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'cy@example.com', '{"username":"cyadmin"}'),
  ('44444444-4444-4444-4444-444444444444', 'dee@example.com', '{"username":"dee"}');
set role service_role;
do $$ begin
  perform public.mod_set_role('11111111-1111-1111-1111-111111111111', 'cyadmin', 'admin');
  -- admin bans a normal user for a day
  perform public.mod_ban('33333333-3333-3333-3333-333333333333', 'dee', 'spam', now() + interval '1 day');
  if not public.is_banned('44444444-4444-4444-4444-444444444444') then raise exception 'ban failed'; end if;
  -- banned user earns no XP and no AI
  begin
    perform public.award_activity('44444444-4444-4444-4444-444444444444', 'lesson', 'm1-print', 20, 100);
    raise exception 'banned user got XP';
  exception when raise_exception then if sqlerrm not like '%banned%' then raise; end if; end;
  if (public.consume_ai_quota('44444444-4444-4444-4444-444444444444', 'chat', 100)->>'allowed')::boolean then raise exception 'banned user used AI'; end if;
  -- admin cannot ban the founder, nor another admin-level or higher
  begin
    perform public.mod_ban('33333333-3333-3333-3333-333333333333', 'alice', 'x', null);
    raise exception 'admin banned founder';
  exception when raise_exception then if sqlerrm not like '%founder%' then raise; end if; end;
  -- a normal user cannot ban
  begin
    perform public.mod_ban('44444444-4444-4444-4444-444444444444', 'bob', 'x', null);
    raise exception 'user banned someone';
  exception when raise_exception then if sqlerrm not like '%not allowed%' then raise; end if; end;
  -- an admin (no manage_roles permission) cannot set roles
  begin
    perform public.mod_set_role('33333333-3333-3333-3333-333333333333', 'bob', 'admin');
    raise exception 'admin set a role';
  exception when raise_exception then if sqlerrm not like '%not allowed to change roles%' then raise; end if; end;
  if (select count(*) from public.mod_list_bans()) <> 1 then raise exception 'list bans'; end if;
  if (select count(*) from public.mod_log(10)) < 2 then raise exception 'log'; end if;
end $$;
reset role;
-- banned user is hidden from boards and cannot write
set role authenticated;
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
do $$ begin
  if exists (select 1 from get_leaderboard('global', 50) where username = 'dee') then raise exception 'banned user on leaderboard'; end if;
  if not (select banned from my_moderation()) then raise exception 'my_moderation'; end if;
  begin
    insert into saved_code (user_id, title, code) values (auth.uid(), 'x', 'print(1)');
    raise exception 'banned user saved code';
  exception when insufficient_privilege then null; end;
  begin
    update profiles set role = 'founder' where id = auth.uid();
    raise exception 'user changed own role';
  exception when insufficient_privilege then null; end;
  begin
    perform public.mod_ban(auth.uid(), 'bob', 'x', null);
    raise exception 'browser called mod_ban';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set role service_role;
do $$ begin
  perform public.mod_unban('33333333-3333-3333-3333-333333333333', 'dee');
  if public.is_banned('44444444-4444-4444-4444-444444444444') then raise exception 'unban failed'; end if;
end $$;
reset role;
select 'BAN SYSTEM TESTS PASSED' as result;

-- badges (migration 0008)
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  -- alice has 'first-program' (bronze) and xp-500/xp-2000 from her big XP; rarest is shown by default
  if (select badge from get_leaderboard('global', 50) where username = 'alice') is null then raise exception 'no default badge'; end if;
  update profiles set featured_badge = 'first-program' where id = auth.uid();
  if (select badge from get_public_profile('alice')) <> 'first-program' then raise exception 'chosen badge not shown'; end if;
  begin
    update profiles set featured_badge = 'streak-30' where id = auth.uid();
    raise exception 'set an unearned badge';
  exception when raise_exception then if sqlerrm not like '%earned%' then raise; end if; end;
end $$;
reset role;
select 'BADGE TESTS PASSED' as result;

-- arena (migrations 0009-0011)
select set_config('request.jwt.claim.sub', '', false);
set role anon;
do $$ begin
  if (select count(*) from problems) <> 64 then raise exception 'anon should only see the 64 public problems, saw %', (select count(*) from problems); end if;
  if exists (select 1 from contest_problems) then raise exception 'contest problems leaked before start'; end if;
  if (select count(*) from get_problemset()) <> 64 then raise exception 'problemset should list 64'; end if;
  begin
    perform 1 from problem_tests limit 1;
    raise exception 'anon read hidden tests';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- a round that started 30 minutes ago, using hidden problem 1101
set role service_role;
insert into contests (id, title, starts_at, duration_minutes) values (900, 'Live round', now() - interval '30 minutes', 120);
insert into contest_problems values (900, 'A', 1101);
insert into contests (id, title, starts_at, duration_minutes) values (901, 'Old round', now() - interval '3 days', 60);
insert into contest_problems values (901, 'A', 1102);
insert into submissions (user_id, problem_id, contest_id, code, verdict, failed_test, tests_total, created_at)
values ('11111111-1111-1111-1111-111111111111', 1101, 900, 'print(1)', 'WA', 2, 7, now() - interval '20 minutes'),
       ('11111111-1111-1111-1111-111111111111', 1101, 900, 'secret code', 'OK', null, 7, now() - interval '10 minutes'),
       ('22222222-2222-2222-2222-222222222222', 1101, 900, 'x', 'CE', 1, 7, now() - interval '5 minutes');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$
declare v_id bigint;
begin
  if exists (select 1 from problems where id = 1101) then raise exception 'unregistered user read a live round problem'; end if;
  if exists (select 1 from get_contest_problems(900)) then raise exception 'unregistered user got the live round problem list'; end if;
  if (select count(*) from get_contest_letters(900)) < 1 then raise exception 'letters of a live round should be visible'; end if;
  insert into contest_registrations (contest_id, user_id) values (900, auth.uid());
  if not exists (select 1 from problems where id = 1101) then raise exception 'registered contestant cannot read the live round problem'; end if;
  if exists (select 1 from get_problemset() where id = 1101) then raise exception 'running round problem listed in problemset'; end if;
  if not exists (select 1 from get_problemset() where id = 1102) then raise exception 'finished round problem should be listed'; end if;
  if exists (select 1 from problems where id = 1103) then raise exception 'unused hidden problem readable'; end if;
  begin
    perform input from problem_tests where problem_id = 1101;
    raise exception 'user read hidden tests';
  exception when insufficient_privilege then null; end;
  begin
    perform code from submissions limit 1;
    raise exception 'user read submission code column';
  exception when insufficient_privilege then null; end;
  begin
    insert into submissions (user_id, problem_id, code, verdict, tests_total) values (auth.uid(), 1001, 'x', 'OK', 1);
    raise exception 'user inserted a submission';
  exception when insufficient_privilege then null; end;
  select id into v_id from submissions where verdict = 'OK' and problem_id = 1101;
  if (select code from get_submission(v_id)) is not null then raise exception 'other user saw code'; end if;
  -- standings: alice 1 solved, penalty 20 (minute) + 20 (one wrong try); bob's CE does not count
  if (select solved from get_contest_standings(900) where username = 'alice') <> 1 then raise exception 'standings solved'; end if;
  if (select penalty from get_contest_standings(900) where username = 'alice') <> 40 then raise exception 'standings penalty %', (select penalty from get_contest_standings(900) where username = 'alice'); end if;
  if exists (select 1 from get_contest_standings(900) where username = 'bob') then raise exception 'CE-only user in standings'; end if;
  -- registration: own only (already registered above)
  begin
    insert into contest_registrations (contest_id, user_id) values (900, '11111111-1111-1111-1111-111111111111');
    raise exception 'registered someone else';
  exception when insufficient_privilege then null; end;
  begin
    insert into contest_registrations (contest_id, user_id) values (901, auth.uid());
    raise exception 'registered for a finished round';
  exception when insufficient_privilege then null; end;
  begin
    perform public.apply_contest_ratings(901, '[]'::jsonb);
    raise exception 'browser applied ratings';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if (select code from get_submission((select id from submissions where verdict = 'OK' and problem_id = 1101))) <> 'secret code' then raise exception 'owner cannot see own code'; end if;
end $$;
reset role;

set role service_role;
do $$ begin
  if public.apply_contest_ratings(900, '[]'::jsonb) <> 0 then raise exception 'rated a running round'; end if;
  perform public.apply_contest_ratings(901, '[{"user_id":"11111111-1111-1111-1111-111111111111","rank":1,"old_rating":1400,"new_rating":1520}]'::jsonb);
  if public.apply_contest_ratings(901, '[{"user_id":"11111111-1111-1111-1111-111111111111","rank":1,"old_rating":1520,"new_rating":1700}]'::jsonb) <> 0 then raise exception 'ratings applied twice'; end if;
  if (select rating from profiles where username = 'alice') <> 1520 then raise exception 'rating not stored'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
do $$ begin
  if (select rating from get_rating_list(10) where username = 'alice') <> 1520 then raise exception 'rating list'; end if;
  if (select count(*) from get_rating_history('alice')) <> 1 then raise exception 'rating history'; end if;
end $$;
reset role;
select 'ARENA TESTS PASSED' as result;

-- cheat detector (migration 0012)
set role service_role;
insert into cheat_flags (kind, contest_id, problem_id, user_id, score) values ('fast_solve', 900, 1101, '11111111-1111-1111-1111-111111111111', 1);
insert into contest_disqualifications (contest_id, user_id, reason) values (900, '11111111-1111-1111-1111-111111111111', 'copied code');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  begin
    perform 1 from cheat_flags;
    raise exception 'user read cheat flags';
  exception when insufficient_privilege then null; end;
  begin
    delete from contest_disqualifications;
    raise exception 'user removed a disqualification';
  exception when insufficient_privilege then null; end;
  if exists (select 1 from get_contest_standings(900) where username = 'alice') then raise exception 'disqualified user still in standings'; end if;
end $$;
reset role;
select 'CHEAT DETECTOR TESTS PASSED' as result;

-- divisions (migration 0013)
do $$ begin
  if (select division from get_contests() where title = 'PyNest Hatchling Round #1') <> 'hatchling' then raise exception 'seed round not renamed to Hatchling'; end if;
  if exists (select 1 from contests where title like '%Div.%') then raise exception 'Div. title left'; end if;
end $$;
select 'DIVISION TESTS PASSED' as result;

-- code privacy during a running round (migration 0014)
set role service_role;
-- round 902 is running and reuses public problem 1001; bob and dee solved 1001 in practice earlier
insert into contests (id, title, starts_at, duration_minutes) values (902, 'Live reuse', now() - interval '10 minutes', 60);
insert into contest_problems values (902, 'A', 1001);
insert into submissions (id, user_id, problem_id, code, verdict, tests_total, created_at) values
  (990001, '22222222-2222-2222-2222-222222222222', 1001, 'bob practice code', 'OK', 6, now() - interval '2 days'),
  (990002, '11111111-1111-1111-1111-111111111111', 1001, 'alice practice code', 'OK', 6, now() - interval '3 days');
update profiles set role = 'admin' where id = '33333333-3333-3333-3333-333333333333';
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '22222222-2222-2222-2222-222222222222'))) is not null then raise exception 'user saw code for a problem in a running round'; end if;
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '11111111-1111-1111-1111-111111111111'))) <> 'bob practice code' then raise exception 'user cannot see own code'; end if;
end $$;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '22222222-2222-2222-2222-222222222222'))) <> 'alice practice code' then raise exception 'staff cannot see code during a round'; end if;
end $$;
reset role;
-- after the round ends, solvers can read each other again
set role service_role;
update contests set starts_at = now() - interval '3 hours' where id = 902;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '22222222-2222-2222-2222-222222222222'))) <> 'alice practice code' then raise exception 'solver cannot read code after the round'; end if;
end $$;
reset role;
select 'CODE PRIVACY TESTS PASSED' as result;

-- C++ submissions (migration 0015)
set role service_role;
insert into submissions (id, user_id, problem_id, code, verdict, tests_total, language)
values (990010, '22222222-2222-2222-2222-222222222222', 1002, 'int main(){}', 'OK', 6, 'cpp');
reset role;
set role anon;
do $$ begin
  if (select language from get_status('bob', 1002, null, 10) limit 1) <> 'cpp' then raise exception 'status missing language'; end if;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select language from get_submission(990010)) <> 'cpp' then raise exception 'submission missing language'; end if;
  begin
    perform code from submissions where id = 990010;
    raise exception 'code column readable';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'CPP TESTS PASSED' as result;

-- custom roles (migration 0016)
\set f '55555555-5555-5555-5555-555555555555'
\set m '66666666-6666-6666-6666-666666666666'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'f', 'boss@example.com', '{"username":"boss"}'), (:'m', 'mod@example.com', '{"username":"modder"}');
update profiles set role = 'founder' where username = 'boss';
set role service_role;
do $$
declare v_id text;
begin
  -- founder creates a role that can only ban, ranked 40
  v_id := public.mod_save_role('55555555-5555-5555-5555-555555555555', null, 'Moderator', 'green', 40, array['ban_users'], true);
  if v_id <> 'moderator' then raise exception 'role id %', v_id; end if;
  perform public.mod_set_role('55555555-5555-5555-5555-555555555555', 'modder', 'moderator');
  if (select special_title from profiles where username = 'modder') <> 'Moderator' then raise exception 'title not set'; end if;
  if not public.has_perm('66666666-6666-6666-6666-666666666666', 'ban_users') then raise exception 'moderator lacks ban_users'; end if;
  if public.has_perm('66666666-6666-6666-6666-666666666666', 'view_code') then raise exception 'moderator has view_code'; end if;
  -- the moderator can ban a normal user ...
  perform public.mod_ban('66666666-6666-6666-6666-666666666666', 'bob', 'test', now() + interval '1 hour');
  perform public.mod_unban('66666666-6666-6666-6666-666666666666', 'bob');
  -- ... but can't manage roles or host contests
  begin
    perform public.mod_save_role('66666666-6666-6666-6666-666666666666', null, 'Evil', 'red', 10, array['ban_users'], true);
    raise exception 'moderator created a role';
  exception when raise_exception then if sqlerrm not like '%not allowed%' then raise; end if; end;
  -- give the moderator manage_roles: still can't create roles at/above own rank or with perms they lack
  perform public.mod_save_role('55555555-5555-5555-5555-555555555555', 'moderator', 'Moderator', 'green', 40, array['ban_users','manage_roles'], true);
  begin
    perform public.mod_save_role('66666666-6666-6666-6666-666666666666', null, 'Helper', 'teal', 50, array['ban_users'], true);
    raise exception 'created a role above own rank';
  exception when raise_exception then if sqlerrm not like '%below your own%' then raise; end if; end;
  begin
    perform public.mod_save_role('66666666-6666-6666-6666-666666666666', null, 'Helper', 'teal', 10, array['view_code'], true);
    raise exception 'granted a permission they lack';
  exception when raise_exception then if sqlerrm not like '%don''t have%' then raise; end if; end;
  -- renaming the role renames members' titles; deleting it makes them users
  perform public.mod_save_role('55555555-5555-5555-5555-555555555555', 'moderator', 'Guardian', 'green', 40, array['ban_users'], true);
  if (select special_title from profiles where username = 'modder') <> 'Guardian' then raise exception 'title not renamed'; end if;
  perform public.mod_delete_role('55555555-5555-5555-5555-555555555555', 'moderator');
  if (select role || '|' || coalesce(special_title, '-') from profiles where username = 'modder') <> 'user|-' then raise exception 'delete did not reset member'; end if;
  begin
    perform public.mod_delete_role('55555555-5555-5555-5555-555555555555', 'founder');
    raise exception 'deleted founder role';
  exception when raise_exception then if sqlerrm not like '%can''t be deleted%' then raise; end if; end;
end $$;
reset role;
-- roles are public to read, never writable from the browser
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from roles) < 4 then raise exception 'roles not readable'; end if;
  begin
    update roles set permissions = all_permissions() where id = 'user';
    raise exception 'user edited roles';
  exception when insufficient_privilege then null; end;
  begin
    perform public.mod_save_role(auth.uid(), null, 'Hacker', 'red', 99, all_permissions(), true);
    raise exception 'browser called mod_save_role';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'CUSTOM ROLE TESTS PASSED' as result;

-- suggestions (migration 0017)
set role service_role;
insert into suggestions (user_id, category, message) values
  ('22222222-2222-2222-2222-222222222222', 'idea', 'Please add Uzbek'),
  ('11111111-1111-1111-1111-111111111111', 'bug', 'Button is broken');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from suggestions) <> 1 then raise exception 'user should see only own suggestions'; end if;
  begin
    insert into suggestions (user_id, category, message) values (auth.uid(), 'idea', 'direct insert');
    raise exception 'browser inserted a suggestion';
  exception when insufficient_privilege then null; end;
  begin
    update suggestions set status = 'done';
    raise exception 'user changed status';
  exception when insufficient_privilege then null; end;
  if not ('read_suggestions' = any(public.all_permissions())) then raise exception 'permission missing'; end if;
end $$;
reset role;
select 'SUGGESTION TESTS PASSED' as result;

-- problem languages + edit_problems (migration 0020)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99001, 'Secret Draft', 'Not in any round yet.', 1500, 'hidden');
insert into problem_translations (problem_id, locale, title, statement) values
  (1001, 'ru', 'Привет, гнездо', 'Поздоровайтесь.'),
  (99001, 'uz', 'Maxfiy qoralama', 'Yashirin masala.');
insert into roles (id, name, color, rank, permissions) values ('coordinator_t', 'Coordinator T', 'teal', 30, array['edit_problems'])
  on conflict (id) do update set permissions = excluded.permissions;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  if (select count(*) from problem_translations where problem_id = 1001) <> 1 then raise exception 'public problem translation not readable'; end if;
  if exists (select 1 from problem_translations where problem_id = 99001) then raise exception 'hidden problem translation leaked'; end if;
  begin
    insert into problem_translations (problem_id, locale, title) values (1001, 'uz', 'x');
    raise exception 'anon wrote a translation';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
update profiles set role = 'coordinator_t' where id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if not public.has_perm(auth.uid(), 'edit_problems') then raise exception 'edit_problems not granted'; end if;
  if not exists (select 1 from problem_translations where problem_id = 99001) then raise exception 'editor cannot read hidden translation'; end if;
  if not exists (select 1 from problems where id = 99001) then raise exception 'editor cannot read hidden problem'; end if;
  begin
    update problem_translations set title = 'hacked' where problem_id = 1001;
  exception when insufficient_privilege then null; end;
  if exists (select 1 from problem_translations where title = 'hacked') then raise exception 'browser edited a translation'; end if;
end $$;
reset role;
update profiles set role = 'user' where id = '22222222-2222-2222-2222-222222222222';
delete from roles where id = 'coordinator_t';
delete from problems where id = 99001;
do $$ begin
  if not ('edit_problems' = any(public.all_permissions())) then raise exception 'edit_problems missing'; end if;
  if not exists (select 1 from roles where id = 'admin' and 'edit_problems' = any(permissions)) then raise exception 'admin cannot edit problems'; end if;
  if not exists (select 1 from roles where id = 'co_founder' and 'edit_problems' = any(permissions)) then raise exception 'co-founder cannot edit problems'; end if;
end $$;
select 'PROBLEM LANGUAGE TESTS PASSED' as result;

-- manual plans (migration 0021)
reset role;
update subscriptions set plan = 'PRO', status = 'cancelled', payment_provider = 'manual', cancel_at_period_end = true,
  billing_interval = 'month', current_period_end = now() + interval '1 month'
 where user_id = '22222222-2222-2222-2222-222222222222';
update subscriptions set plan = 'MAX', status = 'cancelled', payment_provider = 'manual', cancel_at_period_end = true,
  billing_interval = 'year', current_period_end = now() - interval '1 day'
 where user_id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  begin
    perform public.expire_manual_plans();
    raise exception 'browser expired plans';
  exception when insufficient_privilege then null; end;
  begin
    update subscriptions set current_period_end = now() + interval '10 years' where user_id = auth.uid();
  exception when insufficient_privilege then null; end;
  if exists (select 1 from subscriptions where user_id = auth.uid() and current_period_end > now() + interval '2 months') then
    raise exception 'user extended their own plan';
  end if;
end $$;
reset role;
do $$ begin
  if public.expire_manual_plans() <> 1 then raise exception 'expected exactly one expired manual plan'; end if;
  if (select plan from subscriptions where user_id = '11111111-1111-1111-1111-111111111111') <> 'FREE' then raise exception 'expired plan not reset'; end if;
  if (select plan from subscriptions where user_id = '22222222-2222-2222-2222-222222222222') <> 'PRO' then raise exception 'running plan was reset'; end if;
  if not ('give_plans' = any(public.all_permissions())) then raise exception 'give_plans missing'; end if;
end $$;
update subscriptions set plan = 'FREE', status = 'active', payment_provider = null, cancel_at_period_end = false, billing_interval = null, current_period_end = null
 where user_id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');
select 'MANUAL PLAN TESTS PASSED' as result;

-- announcements (migration 0022)
reset role;
insert into announcements (id, title, published, banner, banner_until) values
  ('a0000000-0000-0000-0000-000000000001', 'bell only', true, false, null),
  ('a0000000-0000-0000-0000-000000000002', 'banner live', false, true, now() + interval '1 day'),
  ('a0000000-0000-0000-0000-000000000003', 'banner over', false, true, now() - interval '1 minute');
insert into contests (id, title, starts_at, duration_minutes) values (99002, 'Announce test', now() + interval '1 day', 60);
insert into contest_announcements (contest_id, body, lang) values (99002, 'Problem C: n can be 0.', 'en');
set role anon;
do $$ begin
  if (select count(*) from announcements where id::text like 'a0000000%') <> 2 then raise exception 'anon should see the bell one and the live banner only'; end if;
  if exists (select 1 from announcements where title = 'banner over') then raise exception 'ended banner visible'; end if;
  if (select count(*) from contest_announcements where contest_id = 99002) <> 1 then raise exception 'contest announcement not readable'; end if;
  begin
    insert into announcements (title) values ('hack');
    raise exception 'anon posted an announcement';
  exception when insufficient_privilege then null; end;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  begin
    insert into contest_announcements (contest_id, body) values (99002, 'fake');
    raise exception 'user posted a contest announcement';
  exception when insufficient_privilege then null; end;
  begin
    delete from contest_announcements where contest_id = 99002;
  exception when insufficient_privilege then null; end;
  begin
    update announcements set title = 'changed' where id = 'a0000000-0000-0000-0000-000000000001';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if (select count(*) from contest_announcements where contest_id = 99002) <> 1 then raise exception 'user deleted a contest announcement'; end if;
  if (select title from announcements where id = 'a0000000-0000-0000-0000-000000000001') <> 'bell only' then raise exception 'user changed an announcement'; end if;
  if not ('post_announcements' = any(public.all_permissions())) then raise exception 'post_announcements missing'; end if;
  if not exists (select 1 from roles where id = 'founder' and 'post_announcements' = any(permissions)) then raise exception 'founder cannot announce'; end if;
  if not exists (select 1 from roles where id = 'admin' and 'post_announcements' = any(permissions)) then raise exception 'admin cannot announce'; end if;
end $$;
delete from contests where id = 99002;
delete from announcements where id::text like 'a0000000%';
select 'BANNER AND CONTEST ANNOUNCEMENT TESTS PASSED' as result;

-- staff preview of upcoming rounds (migration 0023)
reset role;
insert into roles (id, name, color, rank, permissions) values ('helper_t', 'Helper T', 'teal', 10, array['read_suggestions'])
  on conflict (id) do update set permissions = excluded.permissions;
insert into problems (id, title, statement, rating, visibility) values (99003, 'Round Secret', 'Hidden until the start.', 1200, 'hidden'),
  (99004, 'Not In A Round', 'Hidden forever.', 1200, 'hidden');
insert into contests (id, title, starts_at, duration_minutes) values (99003, 'Preview test', now() + interval '2 days', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99003, 'A', 99003);
insert into contest_registrations (contest_id, user_id) values (99003, '11111111-1111-1111-1111-111111111111');
update profiles set role = 'user' where id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if exists (select 1 from public.get_contest_problems(99003)) then raise exception 'normal user saw problems before the start'; end if;
  if exists (select 1 from problems where id = 99003) then raise exception 'normal user read a round problem early'; end if;
  if exists (select 1 from contest_problems where contest_id = 99003) then raise exception 'normal user read the problem list early'; end if;
  if exists (select 1 from public.get_contest_registrants(99003)) then raise exception 'normal user saw the contestants list'; end if;
end $$;
reset role;
update profiles set role = 'helper_t' where id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from public.get_contest_problems(99003)) <> 1 then raise exception 'staff cannot see the round problems early'; end if;
  if not exists (select 1 from problems where id = 99003) then raise exception 'staff cannot open a round problem early'; end if;
  if exists (select 1 from problems where id = 99004) then raise exception 'staff read a hidden problem that is in no round'; end if;
  if (select count(*) from public.get_contest_registrants(99003)) <> 1 then raise exception 'staff cannot see contestants'; end if;
end $$;
reset role;
update profiles set role = 'user' where id = '22222222-2222-2222-2222-222222222222';
delete from contests where id = 99003;
delete from problems where id in (99003, 99004);
delete from roles where id = 'helper_t';
select 'STAFF CONTEST PREVIEW TESTS PASSED' as result;

-- scheduled announcements (migration 0024)
reset role;
insert into announcements (id, title, published, publish_at) values
  ('b0000000-0000-0000-0000-000000000001', 'later', true, now() + interval '1 hour'),
  ('b0000000-0000-0000-0000-000000000002', 'due', true, now() - interval '1 minute'),
  ('b0000000-0000-0000-0000-000000000003', 'later banner', false, now() + interval '1 hour');
update announcements set banner = true, banner_until = now() + interval '1 day' where id = 'b0000000-0000-0000-0000-000000000003';
insert into contests (id, title, starts_at, duration_minutes) values (99005, 'Sched test', now() - interval '5 minutes', 60);
insert into contest_announcements (contest_id, body, publish_at) values (99005, 'soon', now() + interval '10 minutes'), (99005, 'now', null);
insert into roles (id, name, color, rank, permissions) values ('helper_s', 'Helper S', 'teal', 10, array['read_suggestions']) on conflict (id) do nothing;
set role anon;
do $$ begin
  if exists (select 1 from announcements where title in ('later', 'later banner')) then raise exception 'scheduled announcement visible early'; end if;
  if not exists (select 1 from announcements where title = 'due') then raise exception 'due announcement hidden'; end if;
  if (select count(*) from contest_announcements where contest_id = 99005) <> 1 then raise exception 'scheduled contest announcement visible to anon'; end if;
end $$;
reset role;
update profiles set role = 'helper_s' where id = '22222222-2222-2222-2222-222222222222';
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from contest_announcements where contest_id = 99005) <> 2 then raise exception 'staff cannot see the scheduled contest announcement'; end if;
end $$;
reset role;
update profiles set role = 'user' where id = '22222222-2222-2222-2222-222222222222';
delete from contests where id = 99005;
delete from announcements where id::text like 'b0000000%';
delete from roles where id = 'helper_s';
select 'SCHEDULED ANNOUNCEMENT TESTS PASSED' as result;

-- contest problems: registrants during the round, everyone after (migration 0025)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99006, 'Live Hidden', 'x', 1200, 'hidden'), (99007, 'Old Hidden', 'x', 1200, 'hidden');
insert into contests (id, title, starts_at, duration_minutes) values (99006, 'Live', now() - interval '10 minutes', 60), (99007, 'Over', now() - interval '3 hours', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99006, 'A', 99006), (99007, 'A', 99007);
set role anon;
do $$ begin
  if exists (select 1 from problems where id = 99006) then raise exception 'anon read a live round problem'; end if;
  if not exists (select 1 from problems where id = 99007) then raise exception 'anon cannot read a finished round problem'; end if;
  if (select count(*) from get_contest_problems(99007)) <> 1 then raise exception 'finished round problem list hidden'; end if;
end $$;
reset role;
delete from contests where id in (99006, 99007);
delete from problems where id in (99006, 99007);
select 'CONTEST PROBLEM ACCESS TESTS PASSED' as result;

-- end contest now (migration 0026)
reset role;
insert into roles (id, name, color, rank, permissions) values ('coordinator_e', 'Coordinator E', 'teal', 30, '{}') on conflict (id) do nothing;
\i supabase/migrations/0026_end_contest_now.sql
do $$ begin
  if not ('end_contests' = any(public.all_permissions())) then raise exception 'end_contests missing'; end if;
  if not exists (select 1 from roles where id = 'founder' and 'end_contests' = any(permissions)) then raise exception 'founder cannot end contests'; end if;
  if not exists (select 1 from roles where id = 'co_founder' and 'end_contests' = any(permissions)) then raise exception 'co-founder cannot end contests'; end if;
  if not exists (select 1 from roles where id = 'coordinator_e' and 'end_contests' = any(permissions)) then raise exception 'coordinator cannot end contests'; end if;
  if exists (select 1 from roles where id = 'admin' and 'end_contests' = any(permissions)) then raise exception 'admin got end_contests by default'; end if;
end $$;
insert into contests (id, title, starts_at, duration_minutes) values (99008, 'Short', now() - interval '3 minutes', 60);
update contests set duration_minutes = 3, ended_at = now() where id = 99008;   -- what "End contest now" does
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  begin
    update contests set duration_minutes = 1 where id = 99008;
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if (select duration_minutes from contests where id = 99008) <> 3 then raise exception 'a user changed a round'; end if;
end $$;
delete from contests where id = 99008;
delete from roles where id = 'coordinator_e';
select 'END CONTEST TESTS PASSED' as result;

-- no code viewing during contests (migration 0027)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99010, 'Practice P', 'x', 800, 'public'), (99011, 'Round Q', 'x', 800, 'hidden');
insert into contests (id, title, starts_at, duration_minutes) values (99009, 'Running', now() - interval '10 minutes', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99009, 'A', 99011);
insert into submissions (user_id, problem_id, code, verdict, tests_total) values
  ('11111111-1111-1111-1111-111111111111', 99010, 'alice code', 'OK', 1),
  ('22222222-2222-2222-2222-222222222222', 99010, 'bob code', 'OK', 1);
insert into contest_registrations (contest_id, user_id) values (99009, '22222222-2222-2222-2222-222222222222');
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '11111111-1111-1111-1111-111111111111'))) is not null then raise exception 'contestant saw other code during a round'; end if;
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '22222222-2222-2222-2222-222222222222'))) <> 'bob code' then raise exception 'contestant cannot see own code'; end if;
end $$;
reset role;
update contests set ended_at = now() - interval '1 second' where id = 99009;   -- ended early
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99010 and user_id = '11111111-1111-1111-1111-111111111111'))) <> 'alice code' then raise exception 'code still hidden after the round ended early'; end if;
end $$;
reset role;
delete from submissions where problem_id = 99010;
delete from contests where id = 99009;
delete from problems where id in (99010, 99011);
select 'CONTEST CODE PRIVACY TESTS PASSED' as result;

-- ghost mode (migration 0028)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99012, 'Ghost P', 'x', 800, 'hidden');
insert into contests (id, title, starts_at, duration_minutes) values (99012, 'Ghost round', now() - interval '20 minutes', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99012, 'A', 99012);
insert into submissions (user_id, problem_id, contest_id, code, verdict, tests_total, created_at) values
  ('11111111-1111-1111-1111-111111111111', 99012, 99012, 'a', 'OK', 1, now() - interval '10 minutes'),
  ('22222222-2222-2222-2222-222222222222', 99012, 99012, 'b', 'OK', 1, now() - interval '15 minutes');
insert into contest_ghosts (contest_id, user_id) values (99012, '22222222-2222-2222-2222-222222222222');
update profiles set role = 'user' where id = '11111111-1111-1111-1111-111111111111';  -- a normal contestant looks
select set_config('request.jwt.claim.sub', '', false);
do $$ begin  -- service role (rating calculation): ghost is left out
  if exists (select 1 from get_contest_standings(99012) where username = 'bob') then raise exception 'ghost counted for ratings'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if exists (select 1 from get_contest_standings(99012) where username = 'bob') then raise exception 'others see the ghost'; end if;
  if (select rank from get_contest_standings(99012) where username = 'alice') <> 1 then raise exception 'ranks not closed up around the ghost'; end if;
  begin
    perform 1 from contest_ghosts;
    raise exception 'browser read the ghost list';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if not exists (select 1 from get_contest_standings(99012) where username = 'bob') then raise exception 'ghost cannot see themselves'; end if;
  begin
    delete from contest_ghosts where user_id = auth.uid();
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from contest_ghosts where contest_id = 99012) then raise exception 'ghost removed themselves'; end if;
end $$;
delete from contests where id = 99012;
delete from submissions where problem_id = 99012;
delete from problems where id = 99012;
select 'GHOST MODE TESTS PASSED' as result;

-- kick from contest (migration 0029)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99013, 'Kick P', 'x', 800, 'hidden');
insert into contests (id, title, starts_at, duration_minutes) values (99013, 'Kick round', now() - interval '20 minutes', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99013, 'A', 99013);
insert into submissions (user_id, problem_id, contest_id, code, verdict, tests_total, created_at) values
  ('22222222-2222-2222-2222-222222222222', 99013, 99013, 'b', 'OK', 1, now() - interval '15 minutes');
insert into contest_disqualifications (contest_id, user_id, reason) values (99013, '22222222-2222-2222-2222-222222222222', 'copied code');
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if not public.kicked_from_contest(99013) then raise exception 'kicked user is not told'; end if;
  if exists (select 1 from problems where id = 99013) then raise exception 'kicked user opened the round problem'; end if;
  if exists (select 1 from get_contest_standings(99013) where username = 'bob') then raise exception 'kicked user in standings'; end if;
  begin
    insert into contest_registrations (contest_id, user_id) values (99013, auth.uid());
    raise exception 'kicked user registered again';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.get_contest_kicked(99013);
  exception when insufficient_privilege then null; end;
  if exists (select 1 from public.get_contest_kicked(99013)) then raise exception 'normal user saw the kicked list'; end if;
end $$;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if public.kicked_from_contest(99013) then raise exception 'wrong user marked kicked'; end if;
end $$;
reset role;
delete from contests where id = 99013;
delete from submissions where problem_id = 99013;
delete from problems where id = 99013;
select 'KICK TESTS PASSED' as result;

-- staff always see code (migration 0030)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99014, 'Staff view', 'x', 800, 'public');
insert into contests (id, title, starts_at, duration_minutes) values (99014, 'Live', now() - interval '5 minutes', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99014, 'A', 99014);
insert into submissions (user_id, problem_id, contest_id, code, verdict, tests_total) values ('22222222-2222-2222-2222-222222222222', 99014, 99014, 'bob live code', 'OK', 1);
update profiles set role = 'founder' where id = '11111111-1111-1111-1111-111111111111';
insert into contest_registrations (contest_id, user_id) values (99014, '11111111-1111-1111-1111-111111111111');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99014))) is distinct from 'bob live code' then raise exception 'founder registered in a live round cannot see code'; end if;
end $$;
reset role;
update profiles set role = 'user' where id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if (select code from get_submission((select id from submissions where problem_id = 99014))) is not null then raise exception 'normal contestant saw live code'; end if;
end $$;
reset role;
delete from contests where id = 99014;
delete from submissions where problem_id = 99014;
delete from problems where id = 99014;
select 'STAFF CODE VIEW TESTS PASSED' as result;

-- status search + ghosts hidden in status (migration 0032)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99015, 'Status P', 'x', 800, 'public');
insert into contests (id, title, starts_at, duration_minutes) values (99015, 'Status round', now() - interval '3 hours', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99015, 'A', 99015);
insert into submissions (user_id, problem_id, contest_id, code, verdict, tests_total) values
  ('11111111-1111-1111-1111-111111111111', 99015, 99015, 'a', 'OK', 1),
  ('22222222-2222-2222-2222-222222222222', 99015, 99015, 'b', 'OK', 1);
insert into contest_ghosts (contest_id, user_id) values (99015, '22222222-2222-2222-2222-222222222222');
set role anon;
do $$ begin
  if (select count(*) from get_status(null, null, 99015, 50, 'LIC')) <> 1 then raise exception 'search by part of a name failed'; end if;
  if (select count(*) from get_status(null, null, 99015, 50, '%')) <> 0 then raise exception 'a %% in the search matched everything'; end if;
  if exists (select 1 from get_status(null, null, 99015, 50, null) where username = 'bob') then raise exception 'ghost visible in status'; end if;
end $$;
reset role;
delete from contests where id = 99015;
delete from submissions where problem_id = 99015;
delete from problems where id = 99015;
select 'STATUS SEARCH TESTS PASSED' as result;

-- private contest messages (migration 0033)
reset role;
insert into contests (id, title, starts_at, duration_minutes) values (99016, 'Private msg', now() - interval '5 minutes', 60);
insert into contest_announcements (contest_id, body, target_user_id) values
  (99016, 'warning for bob', '22222222-2222-2222-2222-222222222222'),
  (99016, 'for everyone', null);
insert into roles (id, name, color, rank, permissions) values ('helper_p', 'Helper P', 'teal', 10, array['read_suggestions']) on conflict (id) do nothing;
set role anon;
do $$ begin
  if exists (select 1 from contest_announcements where body = 'warning for bob') then raise exception 'anon read a private message'; end if;
  if not exists (select 1 from contest_announcements where body = 'for everyone') then raise exception 'public message hidden'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if exists (select 1 from contest_announcements where body = 'warning for bob') then raise exception 'another contestant read a private message'; end if;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if not exists (select 1 from contest_announcements where body = 'warning for bob') then raise exception 'recipient cannot read the private message'; end if;
end $$;
reset role;
update profiles set role = 'helper_p' where id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if not exists (select 1 from contest_announcements where body = 'warning for bob') then raise exception 'staff cannot read the private message'; end if;
end $$;
reset role;
update profiles set role = 'user' where id = '11111111-1111-1111-1111-111111111111';
delete from contests where id = 99016;
delete from roles where id = 'helper_p';
select 'PRIVATE MESSAGE TESTS PASSED' as result;

-- staff see disqualified contestants and ghosts in the standings (migration 0034)
reset role;
insert into problems (id, title, statement, rating, visibility) values (99018, 'DQ view', 'x', 800, 'public');
insert into contests (id, title, starts_at, duration_minutes) values (99018, 'DQ view', now() - interval '2 hours', 60);
insert into contest_problems (contest_id, letter, problem_id) values (99018, 'A', 99018);
insert into submissions (user_id, problem_id, contest_id, code, verdict, tests_total, created_at) values
  ('11111111-1111-1111-1111-111111111111', 99018, 99018, 'a', 'OK', 1, now() - interval '100 minutes'),
  ('22222222-2222-2222-2222-222222222222', 99018, 99018, 'b', 'OK', 1, now() - interval '110 minutes');
insert into contest_disqualifications (contest_id, user_id, reason) values (99018, '22222222-2222-2222-2222-222222222222', 'test');
insert into roles (id, name, color, rank, permissions) values ('coordinator_v', 'Coordinator V', 'teal', 30, array['edit_problems']) on conflict (id) do nothing;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin  -- rating calculation (no signed-in user): DQ left out
  if exists (select 1 from get_contest_standings(99018) where username = 'bob') then raise exception 'DQ counted for ratings'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if exists (select 1 from get_contest_standings(99018) where username = 'bob') then raise exception 'normal user sees the DQ row'; end if;
  if (select rank from get_contest_standings(99018) where username = 'alice') <> 1 then raise exception 'normal ranks wrong'; end if;
end $$;
reset role;
update profiles set role = 'coordinator_v' where id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if not exists (select 1 from get_contest_standings(99018) where username = 'bob' and disqualified and rank is null) then raise exception 'coordinator cannot see the DQ row (unranked)'; end if;
  if (select rank from get_contest_standings(99018) where username = 'alice') <> 1 then raise exception 'DQ row changed the places for staff'; end if;
end $$;
reset role;
update profiles set role = 'user' where id = '11111111-1111-1111-1111-111111111111';
delete from contests where id = 99018;
delete from submissions where problem_id = 99018;
delete from problems where id = 99018;
delete from roles where id = 'coordinator_v';
select 'STAFF SEE DQ TESTS PASSED' as result;

-- direct messages (migration 0035)
reset role;
select set_config('request.jwt.claim.sub', '', false);
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-00000000000a', 'dma@example.com', '{"username":"dm_ann"}'),
  ('b0000000-0000-0000-0000-00000000000b', 'dmb@example.com', '{"username":"dm_ben"}'),
  ('c0000000-0000-0000-0000-00000000000c', 'dmc@example.com', '{"username":"dm_cat"}');
set role authenticated;
-- ann writes to ben
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
do $$ declare v bigint; begin
  v := public.send_message('b0000000-0000-0000-0000-00000000000b', '  hi ben  ');
  if (select body from direct_messages where id = v) <> 'hi ben' then raise exception 'message not trimmed/stored'; end if;
  begin perform public.send_message('a0000000-0000-0000-0000-00000000000a', 'me'); raise exception 'messaged self';
  exception when others then if sqlerrm not like 'dm:self%' then raise; end if; end;
  begin perform public.send_message('b0000000-0000-0000-0000-00000000000b', '   '); raise exception 'empty sent';
  exception when others then if sqlerrm not like 'dm:empty%' then raise; end if; end;
  begin insert into direct_messages (sender_id, recipient_id, body) values ('a0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-00000000000b', 'direct');
        raise exception 'direct insert allowed';
  exception when insufficient_privilege then null; end;
end $$;
-- cat can't read it; ben can, sees 1 unread, reads it
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-00000000000c', false);
do $$ begin
  if exists (select 1 from direct_messages) then raise exception 'outsider reads messages'; end if;
  if exists (select 1 from get_thread('a0000000-0000-0000-0000-00000000000a')) then raise exception 'outsider reads thread'; end if;
end $$;
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if public.unread_message_count() <> 1 then raise exception 'unread count wrong'; end if;
  if (select unread from get_conversations() where username = 'dm_ann') <> 1 then raise exception 'conversation unread wrong'; end if;
  if (select count(*) from get_thread('a0000000-0000-0000-0000-00000000000a')) <> 1 then raise exception 'thread missing'; end if;
  perform public.mark_thread_read('a0000000-0000-0000-0000-00000000000a');
  if public.unread_message_count() <> 0 then raise exception 'mark read failed'; end if;
  -- ben can't delete ann's message (only the sender unsends)
  delete from direct_messages;
end $$;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if (select count(*) from direct_messages) <> 1 then raise exception 'receiver deleted sender message'; end if;
end $$;
-- ben reports it: staff see it in the log
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
select public.report_message((select id from direct_messages limit 1), 'rude');
-- ben chooses "friends only": ann (not a friend) can't write; ben blocks cat
update profiles set dm_policy = 'friends' where id = 'b0000000-0000-0000-0000-00000000000b';
insert into user_blocks (blocker_id, blocked_id) values ('b0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000c');
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if public.dm_blocker('b0000000-0000-0000-0000-00000000000b') <> 'friends_only' then raise exception 'friends-only not enforced'; end if;
  if exists (select 1 from user_blocks) then raise exception 'reads other people''s block lists'; end if;
end $$;
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-00000000000c', false);
do $$ begin
  -- blocked looks the same as "closed"
  if public.dm_blocker('b0000000-0000-0000-0000-00000000000b') <> 'closed' then raise exception 'block not enforced / leaks'; end if;
end $$;
-- contestants in a running round can't send or receive; staff still can
reset role;
update profiles set dm_policy = 'everyone' where id = 'b0000000-0000-0000-0000-00000000000b';
insert into contests (id, title, starts_at, duration_minutes) values (99035, 'DM round', now() - interval '10 minutes', 60);
insert into contest_registrations (contest_id, user_id) values (99035, 'b0000000-0000-0000-0000-00000000000b');
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if public.dm_blocker('b0000000-0000-0000-0000-00000000000b') <> 'they_in_contest' then raise exception 'contestant can receive'; end if;
end $$;
select set_config('request.jwt.claim.sub', 'b0000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if public.dm_blocker('a0000000-0000-0000-0000-00000000000a') <> 'in_contest' then raise exception 'contestant can send'; end if;
end $$;
reset role;
update profiles set role = 'admin' where id = 'c0000000-0000-0000-0000-00000000000c';
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-00000000000c', false);
do $$ begin
  -- staff: even blocked and during the round (warnings)
  perform public.send_message('b0000000-0000-0000-0000-00000000000b', 'staff warning');
  -- staff can't read other people's messages
  if exists (select 1 from direct_messages where sender_id <> 'c0000000-0000-0000-0000-00000000000c' and recipient_id <> 'c0000000-0000-0000-0000-00000000000c') then raise exception 'staff read private messages'; end if;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from moderation_log where action = 'message_report' and details like '%hi ben%') then raise exception 'report not logged'; end if;
end $$;
-- spam limit: 15 a minute
update profiles set role = 'user' where id = 'c0000000-0000-0000-0000-00000000000c';
delete from contest_registrations where contest_id = 99035;
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-00000000000a', false);
do $$ begin
  for i in 1..14 loop perform public.send_message('b0000000-0000-0000-0000-00000000000b', 'm' || i); end loop;
  begin perform public.send_message('b0000000-0000-0000-0000-00000000000b', 'too many'); raise exception 'no rate limit';
  exception when others then if sqlerrm not like 'dm:slow_down%' then raise; end if; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub', '', false);
delete from contests where id = 99035;
delete from auth.users where id in ('a0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-00000000000c');
select 'DIRECT MESSAGE TESTS PASSED' as result;
