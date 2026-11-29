-- Announcements, two kinds:
--  * Global: rows in public.announcements (already shown in the bell). New: they can also be a
--    banner at the top of every page until banner_until. Posted from the admin panel by staff
--    with the new "post_announcements" permission.
--  * Contest: public.contest_announcements, shown on every page of that round. Posted by
--    staff with "host_contests".
-- `lang` is the language it was written in: readers of other languages get a translation
-- (English is machine-translated, Uzbek Latin becomes Cyrillic), otherwise the original.
-- Browsers only read; all writes go through the server after a permission check.

alter table public.announcements add column if not exists banner boolean not null default false;
alter table public.announcements add column if not exists banner_until timestamptz;
alter table public.announcements add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.announcements add column if not exists lang text not null default 'en';
do $$ begin
  alter table public.announcements add constraint announcements_lang_check check (lang in ('en', 'uz', 'uz-Cyrl', 'ru'));
exception when duplicate_object then null; end $$;
create index if not exists announcements_banner_idx on public.announcements (banner_until) where banner;
-- Readable when it's in the bell (published) or is a banner that is still showing.
drop policy if exists "announcements: public read" on public.announcements;
create policy "announcements: public read" on public.announcements for select
  using (published or (banner and banner_until > now()));

create table if not exists public.contest_announcements (
  id          uuid primary key default gen_random_uuid(),
  contest_id  integer not null references public.contests(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 1000),
  lang        text not null default 'en' check (lang in ('en', 'uz', 'uz-Cyrl', 'ru')),
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists contest_announcements_idx on public.contest_announcements (contest_id, created_at desc);
alter table public.contest_announcements enable row level security;
revoke all on public.contest_announcements from anon, authenticated;
grant select on public.contest_announcements to anon, authenticated;
drop policy if exists contest_announcements_read on public.contest_announcements;
create policy contest_announcements_read on public.contest_announcements for select to anon, authenticated using (true);

-- ---------------------------------------------------------------- permission
create or replace function public.all_permissions() returns text[] language sql immutable as $$
  select array['ban_users','view_logs','view_code','host_contests','create_problems','edit_problems','review_cheating','manage_roles','read_suggestions','give_plans','post_announcements'];
$$;
update public.roles set permissions = permissions || array['post_announcements']
 where id in ('co_founder', 'admin') and not ('post_announcements' = any(permissions));
update public.roles set permissions = public.all_permissions() where id = 'founder';
