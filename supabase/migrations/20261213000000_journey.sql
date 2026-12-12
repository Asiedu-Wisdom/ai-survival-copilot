-- V2 journey: a student's profile, their journey template, per-task progress and document status.
-- Run this once in the Supabase dashboard (SQL Editor), after the two earlier migrations.
-- Safe to run twice. The V1 `checklists` table is left in place (rollback path, see docs/V2_IMPLEMENTATION_PLAN.md §4.2).
--
-- Never stored here: passport or visa numbers, files, bank details, questions asked to the AI.
-- Every row belongs to one auth user and is deleted with them (delete_my_account() covers it).

-- Keeps updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profile: the answers the journey is built from.
create table if not exists public.student_profiles (
  user_id            uuid primary key references auth.users (id) on delete cascade,
  language           text check (language in ('en', 'fr')),
  nationality        text check (char_length(nationality) <= 40),        -- 'eu' | 'algerian' | 'ghanaian' | 'other' today
  residence_country  text check (char_length(residence_country) <= 2),   -- ISO 3166-1 alpha-2, optional
  immigration_status text check (char_length(immigration_status) <= 40), -- 'vls-ts-student' | 'student-renewal' | 'aps' | 'talent' | 'other'
  pathway            text check (pathway in ('exchange', 'independent', 'in_france', 'unsure')),
  destination_city   text check (char_length(destination_city) <= 40),   -- city id from lib/cities.ts
  institution        text check (char_length(institution) <= 200),
  study_start        date,
  arrival_date       date,
  permit_expiry      date,
  housing            text check (housing in ('crous', 'private', 'homestay', 'none')),
  has_bank           boolean,
  crous_scholarship  boolean,
  updated_at         timestamptz not null default now()
);

-- Which template (and version) the student's journey was built from.
create table if not exists public.student_journeys (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  template_id      text not null check (char_length(template_id) <= 60),
  template_version int  not null check (template_version > 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- One row per task the student has touched. "blocked" is never stored: it is computed from dependencies.
create table if not exists public.student_task_progress (
  user_id      uuid not null references auth.users (id) on delete cascade,
  task_id      text not null check (char_length(task_id) <= 100),
  status       text not null check (status in ('not_started', 'in_progress', 'done', 'not_applicable')),
  na_reason    text check (char_length(na_reason) <= 200),
  note         text check (char_length(note) <= 1000),
  completed_at timestamptz,
  updated_at   timestamptz not null default now(),
  primary key (user_id, task_id)
);

-- Whether each document is ready. Status only: no files, no document numbers.
create table if not exists public.student_documents (
  user_id     uuid not null references auth.users (id) on delete cascade,
  document_id text not null check (char_length(document_id) <= 100),
  status      text not null check (status in ('needed', 'ready', 'not_needed')),
  expires_on  date,
  updated_at  timestamptz not null default now(),
  primary key (user_id, document_id)
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
drop trigger if exists set_updated_at on public.student_profiles;
create trigger set_updated_at before update on public.student_profiles for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.student_journeys;
create trigger set_updated_at before update on public.student_journeys for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.student_task_progress;
create trigger set_updated_at before update on public.student_task_progress for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.student_documents;
create trigger set_updated_at before update on public.student_documents for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: each student can only see and change their own rows. Anonymous visitors get nothing.
alter table public.student_profiles      enable row level security;
alter table public.student_journeys      enable row level security;
alter table public.student_task_progress enable row level security;
alter table public.student_documents     enable row level security;

-- student_profiles
drop policy if exists "read own profile" on public.student_profiles;
create policy "read own profile" on public.student_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "insert own profile" on public.student_profiles;
create policy "insert own profile" on public.student_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "update own profile" on public.student_profiles;
create policy "update own profile" on public.student_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "delete own profile" on public.student_profiles;
create policy "delete own profile" on public.student_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

-- student_journeys
drop policy if exists "read own journey" on public.student_journeys;
create policy "read own journey" on public.student_journeys
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "insert own journey" on public.student_journeys;
create policy "insert own journey" on public.student_journeys
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "update own journey" on public.student_journeys;
create policy "update own journey" on public.student_journeys
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "delete own journey" on public.student_journeys;
create policy "delete own journey" on public.student_journeys
  for delete to authenticated using ((select auth.uid()) = user_id);

-- student_task_progress
drop policy if exists "read own progress" on public.student_task_progress;
create policy "read own progress" on public.student_task_progress
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "insert own progress" on public.student_task_progress;
create policy "insert own progress" on public.student_task_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "update own progress" on public.student_task_progress;
create policy "update own progress" on public.student_task_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "delete own progress" on public.student_task_progress;
create policy "delete own progress" on public.student_task_progress
  for delete to authenticated using ((select auth.uid()) = user_id);

-- student_documents
drop policy if exists "read own documents" on public.student_documents;
create policy "read own documents" on public.student_documents
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "insert own documents" on public.student_documents;
create policy "insert own documents" on public.student_documents
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "update own documents" on public.student_documents;
create policy "update own documents" on public.student_documents
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "delete own documents" on public.student_documents;
create policy "delete own documents" on public.student_documents
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Anonymous visitors: no access at all, even if a policy is added by mistake later.
revoke all on public.student_profiles, public.student_journeys, public.student_task_progress, public.student_documents from anon;
