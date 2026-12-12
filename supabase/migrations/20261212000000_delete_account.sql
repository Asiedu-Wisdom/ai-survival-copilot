-- Lets a signed-in student delete their own account from the Account page.
-- Deleting the auth user also deletes their saved checklist (on delete cascade).
-- Run this once in the Supabase dashboard (SQL Editor), after 20261211000000_checklists.sql.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer          -- runs with the owner's rights, needed to delete from auth.users
set search_path = ''      -- no search_path tricks: every name below is fully qualified
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;  -- only ever the caller's own account
end;
$$;

-- Only signed-in users may call it (never anonymous visitors).
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
