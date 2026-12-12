-- Access-rule (RLS) test for the V2 journey tables. Run against a THROWAWAY local database only,
-- never production: it creates and deletes test users. See README "Testing the database rules".
--
--   docker run -d --rm --name sc-rls-test -e POSTGRES_PASSWORD=localtest public.ecr.aws/supabase/postgres:17.12.0.006
--   (apply supabase/migrations/*.sql in order, then:)
--   docker exec -i sc-rls-test psql -U postgres -v ON_ERROR_STOP=1 -q < supabase/tests/journey_rls.sql
--
-- Any failed check stops the script with an error. The last line printed is "ALL RLS CHECKS PASSED".

\set owner '''11111111-1111-1111-1111-111111111111'''
\set other '''22222222-2222-2222-2222-222222222222'''

reset role;
delete from auth.users where id in (:owner, :other);
insert into auth.users (id, email) values (:owner, 'owner@example.test'), (:other, 'other@example.test');

-- Helper: runs a statement and passes only if it fails with a permission or RLS error.
create or replace function pg_temp.expect_denied(stmt text, label text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL %: expected to be refused, but it ran', label;
exception
  when insufficient_privilege then null;  -- 42501: no grant, or RLS "new row violates row-level security policy"
end;
$$;
-- Helper: runs a statement and passes only if it changed exactly `want` rows.
create or replace function pg_temp.expect_rows(stmt text, want int, label text) returns void language plpgsql as $$
declare n int;
begin
  execute stmt;
  get diagnostics n = row_count;
  if n <> want then raise exception 'FAIL %: expected % row(s), got %', label, want, n; end if;
end;
$$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------------------------------------------------------------- owner
set role authenticated;
select set_config('request.jwt.claim.sub', :owner, false);

select pg_temp.expect_rows($$insert into public.student_profiles (user_id, language, nationality, pathway, arrival_date, housing) values ('11111111-1111-1111-1111-111111111111', 'fr', 'ghanaian', 'in_france', '2026-09-01', 'crous')$$, 1, 'owner inserts profile');
select pg_temp.expect_rows($$insert into public.student_journeys (user_id, template_id, template_version) values ('11111111-1111-1111-1111-111111111111', 'in-france', 1)$$, 1, 'owner inserts journey');
select pg_temp.expect_rows($$insert into public.student_task_progress (user_id, task_id, status) values ('11111111-1111-1111-1111-111111111111', 'bank', 'done'), ('11111111-1111-1111-1111-111111111111', 'cvec', 'in_progress')$$, 2, 'owner inserts progress');
select pg_temp.expect_rows($$insert into public.student_documents (user_id, document_id, status) values ('11111111-1111-1111-1111-111111111111', 'passport', 'ready')$$, 1, 'owner inserts document');

select pg_temp.expect_rows($$select * from public.student_profiles$$, 1, 'owner reads profile');
select pg_temp.expect_rows($$select * from public.student_task_progress$$, 2, 'owner reads progress');
select pg_temp.expect_rows($$update public.student_task_progress set status = 'done' where task_id = 'cvec'$$, 1, 'owner updates progress');
select pg_temp.expect_rows($$delete from public.student_documents where document_id = 'passport'$$, 1, 'owner deletes document');

-- Owner can't write a row in someone else's name.
select pg_temp.expect_denied($$insert into public.student_task_progress (user_id, task_id, status) values ('22222222-2222-2222-2222-222222222222', 'bank', 'done')$$, 'owner inserts as other user');
select pg_temp.expect_denied($$update public.student_profiles set user_id = '22222222-2222-2222-2222-222222222222'$$, 'owner moves profile to other user');

-- The table checks still apply ("blocked" is computed, never stored).
do $$ begin
  insert into public.student_task_progress (user_id, task_id, status) values ('11111111-1111-1111-1111-111111111111', 'caf', 'blocked');
  raise exception 'FAIL: status "blocked" was accepted';
exception when check_violation then null; end $$;

-- ---------------------------------------------------------------- another signed-in user
select set_config('request.jwt.claim.sub', :other, false);
select pg_temp.expect_rows($$select * from public.student_profiles$$, 0, 'other reads owner profile');
select pg_temp.expect_rows($$select * from public.student_journeys$$, 0, 'other reads owner journey');
select pg_temp.expect_rows($$select * from public.student_task_progress$$, 0, 'other reads owner progress');
select pg_temp.expect_rows($$select * from public.student_documents$$, 0, 'other reads owner documents');
select pg_temp.expect_rows($$update public.student_task_progress set status = 'not_started'$$, 0, 'other updates owner progress');
select pg_temp.expect_rows($$delete from public.student_profiles$$, 0, 'other deletes owner profile');
select pg_temp.expect_denied($$insert into public.student_task_progress (user_id, task_id, status) values ('11111111-1111-1111-1111-111111111111', 'phone', 'done')$$, 'other inserts into owner progress');

-- ---------------------------------------------------------------- anonymous visitor
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.expect_denied($$select * from public.student_profiles$$, 'anon reads profiles');
select pg_temp.expect_denied($$select * from public.student_journeys$$, 'anon reads journeys');
select pg_temp.expect_denied($$select * from public.student_task_progress$$, 'anon reads progress');
select pg_temp.expect_denied($$select * from public.student_documents$$, 'anon reads documents');
select pg_temp.expect_denied($$insert into public.student_task_progress (user_id, task_id, status) values ('11111111-1111-1111-1111-111111111111', 'phone', 'done')$$, 'anon inserts progress');

-- ---------------------------------------------------------------- updated_at trigger and account deletion
reset role;
do $$ declare before timestamptz; after timestamptz; begin
  select updated_at into before from public.student_task_progress where user_id = '11111111-1111-1111-1111-111111111111' and task_id = 'bank';
  perform pg_sleep(0.01);
  update public.student_task_progress set note = 'opened at LCL' where user_id = '11111111-1111-1111-1111-111111111111' and task_id = 'bank';
  select updated_at into after from public.student_task_progress where user_id = '11111111-1111-1111-1111-111111111111' and task_id = 'bank';
  if after <= before then raise exception 'FAIL: updated_at was not refreshed'; end if;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', :owner, false);
select public.delete_my_account();
reset role;
do $$ begin
  if exists (select 1 from public.student_profiles where user_id = '11111111-1111-1111-1111-111111111111')
     or exists (select 1 from public.student_journeys where user_id = '11111111-1111-1111-1111-111111111111')
     or exists (select 1 from public.student_task_progress where user_id = '11111111-1111-1111-1111-111111111111') then
    raise exception 'FAIL: rows left behind after delete_my_account()';
  end if;
end $$;

delete from auth.users where id = :other;
select 'ALL RLS CHECKS PASSED';
