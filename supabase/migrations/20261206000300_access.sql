-- Who can do what. Three layers work together:
--   1. Grants decide which columns a signed-in user can write at all.
--   2. Row level security decides which rows they can read or write.
--   3. Anything more sensitive goes through a function, such as set_user_role().
-- Visitors who are not signed in get nothing.

revoke all on all tables in schema public from anon, authenticated;
-- The server key skips row level security but still needs table privileges.
grant all on all tables in schema public to service_role;

alter table public.profiles      enable row level security;
alter table public.requests      enable row level security;
alter table public.hours_logs    enable row level security;
alter table public.conversations enable row level security;
alter table public.messages      enable row level security;
alter table public.notifications enable row level security;
alter table public.email_queue   enable row level security;
alter table public.announcements enable row level security;

-- Profiles ---------------------------------------------------------------------------------
-- No insert (the sign-up trigger does it), and no update of role, roles, email or avg_rating.
grant select on public.profiles to authenticated;
grant update (full_name, grade_level, subjects, bio, avatar_url, qualifications, availability,
              knowledge_level, goal_hours)
  on public.profiles to authenticated;

create policy "Read own profile, tutors, people you work with, or all as staff"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or role = 'tutor'
    or (select public.is_staff())
    or public.works_with(id)
  );

create policy "Update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Requests ---------------------------------------------------------------------------------
-- student_id, tutor_id and subject cannot change once a request is sent.
grant select on public.requests to authenticated;
grant insert (student_id, tutor_id, subject, notes, status) on public.requests to authenticated;
grant update (status, meeting_date, notes, accepted_by, accepted_at)
  on public.requests to authenticated;

create policy "Read own requests, or all as staff"
  on public.requests for select to authenticated
  using ((select auth.uid()) in (student_id, tutor_id) or (select public.is_staff()));

create policy "Students send requests to tutors"
  on public.requests for insert to authenticated
  with check (
    student_id = (select auth.uid()) and status = 'pending' and public.is_tutor(tutor_id)
  );

create policy "Tutors answer their requests"
  on public.requests for update to authenticated
  using (tutor_id = (select auth.uid()))
  with check (tutor_id = (select auth.uid()));

create policy "Students schedule accepted requests"
  on public.requests for update to authenticated
  using (student_id = (select auth.uid()) and status = 'accepted')
  with check (
    student_id = (select auth.uid()) and status = 'scheduled' and meeting_date is not null
  );

create policy "Staff manage requests"
  on public.requests for update to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

-- Hours ------------------------------------------------------------------------------------
-- Tutors cannot write "approved", so they cannot approve their own hours.
grant select on public.hours_logs to authenticated;
grant insert (tutor_id, student_id, session_date, hours, subject, notes)
  on public.hours_logs to authenticated;
grant update (approved, approved_by, approved_at) on public.hours_logs to authenticated;

create policy "Read own hours, or all as staff"
  on public.hours_logs for select to authenticated
  using ((select auth.uid()) in (student_id, tutor_id) or (select public.is_staff()));

create policy "Tutors log hours with their students"
  on public.hours_logs for insert to authenticated
  with check (tutor_id = (select auth.uid()) and public.works_with(student_id));

create policy "Staff approve hours, but not their own"
  on public.hours_logs for update to authenticated
  using ((select public.is_staff()) and tutor_id <> (select auth.uid()))
  with check ((select public.is_staff()) and approved_by = (select auth.uid()));

-- Conversations and messages ---------------------------------------------------------------
grant select on public.conversations to authenticated;
grant insert (participant1_id, participant2_id) on public.conversations to authenticated;
grant update (last_message, last_message_at) on public.conversations to authenticated;

create policy "Read own conversations"
  on public.conversations for select to authenticated
  using ((select auth.uid()) in (participant1_id, participant2_id));

create policy "Start a conversation with a tutor or someone you work with"
  on public.conversations for insert to authenticated
  with check (
    participant1_id = (select auth.uid())
    and (public.is_tutor(participant2_id) or public.works_with(participant2_id))
  );

create policy "Update the preview of own conversations"
  on public.conversations for update to authenticated
  using ((select auth.uid()) in (participant1_id, participant2_id))
  with check ((select auth.uid()) in (participant1_id, participant2_id));

grant select on public.messages to authenticated;
grant insert (conversation_id, sender_id, content, read) on public.messages to authenticated;
grant update (read) on public.messages to authenticated;

-- The subquery is filtered by the conversation policy above, so it only finds your own.
create policy "Read messages in own conversations"
  on public.messages for select to authenticated
  using (conversation_id in (select id from public.conversations));

create policy "Send messages as yourself"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and conversation_id in (select id from public.conversations)
  );

create policy "Mark received messages as read"
  on public.messages for update to authenticated
  using (
    sender_id <> (select auth.uid())
    and conversation_id in (select id from public.conversations)
  );

-- Notifications: the database writes them, people read them ----------------------------------
grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

create policy "Read own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Mark own notifications as read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()));

-- Email queue: write only, and only to people you work with ----------------------------------
grant insert (recipient_user_id, recipient_email, subject, body, status, metadata)
  on public.email_queue to authenticated;

create policy "Queue email to people you work with"
  on public.email_queue for insert to authenticated
  with check (
    status = 'pending'
    and public.works_with(recipient_user_id)
    and recipient_email = (select p.email from public.profiles p where p.id = recipient_user_id)
  );

-- Announcements ----------------------------------------------------------------------------
grant select, delete on public.announcements to authenticated;
grant insert (author_id, title, body, pinned, target_role) on public.announcements to authenticated;
grant update (title, body, pinned, target_role) on public.announcements to authenticated;

create policy "Read announcements meant for you"
  on public.announcements for select to authenticated
  using (
    target_role in ('all', (select public.my_role())) or (select public.is_staff())
  );

create policy "Staff post announcements"
  on public.announcements for insert to authenticated
  with check ((select public.is_staff()) and author_id = (select auth.uid()));

create policy "Staff edit announcements"
  on public.announcements for update to authenticated
  using ((select public.is_staff()));

create policy "Staff delete announcements"
  on public.announcements for delete to authenticated
  using ((select public.is_staff()));

-- Profile photos: public to view, and each user uploads into a folder named after their id -----
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "Upload own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Live updates. Supabase checks the select policies above before sending a change to anyone. ---
alter publication supabase_realtime add table
  public.requests, public.hours_logs, public.conversations, public.messages,
  public.notifications, public.announcements;
