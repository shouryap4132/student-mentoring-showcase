-- Functions and triggers.
--
-- The helpers are SECURITY DEFINER so that a policy on "profiles" can look at "profiles"
-- without calling itself forever. Each one sets an empty search_path and answers only about
-- the person who is signed in.

create function public.my_role()
returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.my_role() in ('leadership', 'master'), false);
$$;

create function public.is_tutor(person uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = person and role = 'tutor');
$$;

-- True when the signed-in user and the other person share a request or a conversation.
create function public.works_with(person uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.requests
    where (student_id = auth.uid() and tutor_id = person)
       or (tutor_id = auth.uid() and student_id = person)
  ) or exists (
    select 1 from public.conversations
    where (participant1_id = auth.uid() and participant2_id = person)
       or (participant2_id = auth.uid() and participant1_id = person)
  );
$$;

-- Creates the profile when someone signs up. Everything in raw_user_meta_data comes from the
-- browser, so the role is limited to the two that people may choose for themselves.
-- An error here cancels the sign-up, which means no account can exist without a profile.
create function public.create_profile_for_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  chosen_role text := case when meta ->> 'role' = 'tutor' then 'tutor' else 'student' end;
  chosen_subjects text[] := '{}';
begin
  if jsonb_typeof(meta -> 'subjects') = 'array' then
    select coalesce(array_agg(subject), '{}') into chosen_subjects
    from jsonb_array_elements_text(meta -> 'subjects') as subject;
  elsif nullif(meta ->> 'subjects', '') is not null then
    chosen_subjects := array[meta ->> 'subjects'];
  end if;

  insert into public.profiles
    (id, email, full_name, role, roles, grade_level, subjects, bio, qualifications)
  values (
    new.id,
    new.email,
    coalesce(nullif(meta ->> 'full_name', ''), new.email),
    chosen_role,
    array[chosen_role],
    nullif(meta ->> 'grade_level', ''),
    chosen_subjects,
    coalesce(meta ->> 'bio', ''),
    coalesce(meta ->> 'qualifications', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

-- The only way to change a role from the app. Clients cannot update the column directly.
create function public.set_user_role(target_user uuid, new_role text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.my_role() is distinct from 'master' then
    raise exception 'Only the master account can change roles' using errcode = '42501';
  end if;
  if target_user = auth.uid() then
    raise exception 'You cannot change your own role' using errcode = '42501';
  end if;
  update public.profiles set role = new_role, roles = array[new_role] where id = target_user;
  if not found then
    raise exception 'User not found';
  end if;
end;
$$;

-- Tells the other person when a request is sent, answered or scheduled.
create function public.notify_about_request()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, title, body, link)
    values (new.tutor_id, 'New tutoring request',
            'A student asked for help with ' || new.subject || '.', '/tutordashboard');
  elsif new.status is distinct from old.status then
    if new.status = 'scheduled' then
      insert into public.notifications (user_id, title, body, link)
      values (new.tutor_id, 'Session scheduled',
              'A student picked a time for ' || new.subject || '.', '/tutordashboard');
    elsif new.status in ('accepted', 'declined') then
      insert into public.notifications (user_id, title, body, link)
      values (new.student_id,
              case when old.status = 'scheduled' then 'Pick a new time'
                   else 'Request ' || new.status end,
              case when old.status = 'scheduled'
                   then 'Your tutor asked to move your ' || new.subject || ' session.'
                   else 'Your request for help with ' || new.subject || ' was ' || new.status || '.' end,
              '/studentdashboard');
    end if;
  end if;
  return new;
end;
$$;

create trigger on_request_change
  after insert or update on public.requests
  for each row execute function public.notify_about_request();

-- Postgres lets everyone run new functions by default. Allow signed-in users only, and keep
-- the trigger functions private.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.my_role(), public.is_staff(), public.is_tutor(uuid), public.works_with(uuid),
  public.set_user_role(uuid, text)
to authenticated;
