-- Scheduled announcements: publish_at is when an announcement appears (null = right away).
-- Until then nobody sees it, except staff on a contest page (so they can check it).

alter table public.announcements add column if not exists publish_at timestamptz;
alter table public.contest_announcements add column if not exists publish_at timestamptz;
create index if not exists announcements_publish_idx on public.announcements (publish_at);

drop policy if exists "announcements: public read" on public.announcements;
create policy "announcements: public read" on public.announcements for select
  using (coalesce(publish_at, created_at) <= now() and (published or (banner and banner_until > now())));

drop policy if exists contest_announcements_read on public.contest_announcements;
create policy contest_announcements_read on public.contest_announcements for select to anon, authenticated
  using (coalesce(publish_at, created_at) <= now() or public.is_staff(auth.uid()));
