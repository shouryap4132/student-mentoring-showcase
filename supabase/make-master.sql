-- Run once in the Supabase SQL editor, after signing up through the app.
-- The first master account has to be made here, because the app never lets
-- anyone raise their own role.
update public.profiles
set role = 'master', roles = array['master', 'tutor']
where email = 'you@example.com';
