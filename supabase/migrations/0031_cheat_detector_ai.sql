-- Cheat detector, part 2: signs that a contest solution was written by an AI.
--  * submissions.telemetry: numbers from the contest editor (characters typed vs pasted, the
--    last big paste, time away from the tab). Never readable from the browser.
--  * cheat_flags.kind 'ai_suspect': one flag per suspicious solution, with all the evidence.

alter table public.submissions add column if not exists telemetry jsonb;
-- (the browser can only select the columns granted in 0009/0015, so telemetry stays private)

do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.cheat_flags'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%kind%'
  loop execute format('alter table public.cheat_flags drop constraint %I', c); end loop;
end $$;
alter table public.cheat_flags add constraint cheat_flags_kind_check check (kind in ('similar_code', 'fast_solve', 'ai_suspect'));
