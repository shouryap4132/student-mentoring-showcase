-- Locks the public demo. Visitors share four accounts whose password is public, so the
-- database itself has to refuse every change. Run after 1_sample_data.sql.

-- Taking a privilege away from a table also takes it away from each of its columns.
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
revoke execute on function public.set_user_role(uuid, text) from authenticated;
drop policy "Upload own avatar" on storage.objects;

-- Supabase Auth writes to auth.users on its own, so it needs its own lock: no new accounts,
-- and nobody can change the password or email that the next visitor needs.
create function demo.refuse_account_change()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'Accounts cannot be created or changed in the demo' using errcode = '42501';
end;
$$;

create trigger demo_no_sign_up
  before insert or delete on auth.users
  for each row execute function demo.refuse_account_change();

create trigger demo_no_account_change
  before update on auth.users
  for each row
  when (
    old.encrypted_password is distinct from new.encrypted_password
    or old.email is distinct from new.email
    or old.email_change is distinct from new.email_change
    or old.raw_user_meta_data is distinct from new.raw_user_meta_data
  )
  execute function demo.refuse_account_change();
