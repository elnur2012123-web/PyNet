-- Private contest announcements: staff can send an announcement to ONE contestant (for example a
-- warning). Only that contestant and staff can read it; nobody else ever sees it or who it was for.

alter table public.contest_announcements add column if not exists target_user_id uuid references auth.users(id) on delete cascade;
create index if not exists contest_announcements_target_idx on public.contest_announcements (target_user_id) where target_user_id is not null;

drop policy if exists contest_announcements_read on public.contest_announcements;
create policy contest_announcements_read on public.contest_announcements for select to anon, authenticated
  using (
    public.is_staff(auth.uid())
    or (coalesce(publish_at, created_at) <= now() and (target_user_id is null or target_user_id = auth.uid()))
  );
