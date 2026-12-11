-- One saved checklist per signed-in student.
-- Run this once in the Supabase dashboard (SQL Editor), or with `supabase db push`.

create table if not exists public.checklists (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  -- The same compact encoding as the share link (lib/share.ts): profile, done tasks, language.
  state      text not null check (char_length(state) <= 2000),
  -- Required-documents ticks: { "<taskId>:<docId>": true }.
  docs       jsonb not null default '{}'::jsonb check (pg_column_size(docs) <= 20000),
  updated_at timestamptz not null default now()
);

-- Row Level Security: each student can only see and change their own row.
alter table public.checklists enable row level security;

drop policy if exists "read own checklist" on public.checklists;
create policy "read own checklist" on public.checklists
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "insert own checklist" on public.checklists;
create policy "insert own checklist" on public.checklists
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "update own checklist" on public.checklists;
create policy "update own checklist" on public.checklists
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "delete own checklist" on public.checklists;
create policy "delete own checklist" on public.checklists
  for delete to authenticated using ((select auth.uid()) = user_id);
