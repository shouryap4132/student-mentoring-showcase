-- Sample people and activity for the public demo. Everyone here is made up.
-- Run once in a new project, after the migrations and before 2_read_only.sql.

create schema demo;

-- Short ids such as demo.person(1) keep the rows below readable.
create function demo.person(n int) returns uuid language sql immutable
  as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

-- A time of day, some days from today, in school time.
create function demo.at(days int, clock time) returns timestamptz language sql stable
  as $$ select ((now() at time zone 'America/Los_Angeles')::date + days + clock)
               at time zone 'America/Los_Angeles' $$;

-- The sign-up trigger turns each of these into a profile.
insert into auth.users
  (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at,
   created_at, updated_at, confirmation_token, recovery_token, email_change,
   email_change_token_new)
select demo.person(n), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       mail || '@example.com',
       jsonb_build_object('full_name', full_name, 'role', kind, 'grade_level', grade,
                          'subjects', subjects, 'bio', bio),
       '{"provider": "email", "providers": ["email"]}', now(), now(), now(), '', '', '', ''
from (values
  (1,  'student',    'Alex Rivera',   'student', '10th Grade', '["Physics"]'::jsonb,
       'Getting ready for AP Physics next year.'),
  (2,  'tutor',      'Emily Chen',    'tutor',   '12th Grade', '["Physics", "Algebra II"]',
       'I like drawing a problem before solving it. Happy to help with labs too.'),
  (3,  'leadership', 'Jordan Blake',  'tutor',   '12th Grade', '[]', ''),
  (4,  'master',     'Morgan Reed',   'tutor',   '12th Grade', '[]', ''),
  (11, 'michael',    'Michael Lee',   'tutor',   '11th Grade', '["Chemistry"]',
       'Stoichiometry finally clicked for me last year, so I know where it gets confusing.'),
  (12, 'sophia',     'Sophia Kim',    'tutor',   '12th Grade', '["Biology"]',
       'I make flashcards for everything and I share them.'),
  (13, 'david',      'David Nguyen',  'tutor',   '11th Grade', '["Computer Science", "Java"]',
       'We can debug your own code together, line by line.'),
  (14, 'olivia',     'Olivia Garcia', 'tutor',   '12th Grade', '["English", "Essay writing"]',
       'Bring a messy first draft. That is the best place to start.'),
  (15, 'james',      'James Wilson',  'tutor',   '11th Grade', '["US History"]',
       'I turn each unit into a timeline you can remember.'),
  (16, 'ava',        'Ava Martinez',  'tutor',   '12th Grade', '["Economics"]',
       'Graphs first, vocabulary second.'),
  (17, 'ethan',      'Ethan Davis',   'tutor',   '12th Grade', '["Psychology"]',
       'Good for exam review and study plans.'),
  (21, 'noah',       'Noah Brooks',   'student', '9th Grade',  '[]', ''),
  (22, 'mia',        'Mia Torres',    'student', '11th Grade', '[]', ''),
  (23, 'liam',       'Liam Foster',   'student', '10th Grade', '[]', ''),
  (24, 'zoe',        'Zoe Adams',     'student', '9th Grade',  '[]', '')
) as people (n, mail, full_name, kind, grade, subjects, bio);

-- Visitors sign in as the first four. The password is public on purpose, because
-- 2_read_only.sql stops everyone from changing anything.
update auth.users
set encrypted_password = extensions.crypt('student-mentoring-demo', extensions.gen_salt('bf'))
where id in (demo.person(1), demo.person(2), demo.person(3), demo.person(4));

insert into auth.identities
  (provider_id, user_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select id::text, id, 'email',
       jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
       now(), now(), now()
from auth.users
where id in (demo.person(1), demo.person(2), demo.person(3), demo.person(4));

update public.profiles set role = 'leadership', roles = '{leadership}' where id = demo.person(3);
update public.profiles set role = 'master', roles = '{master,leadership,tutor,student}'
where id = demo.person(4);
update public.profiles set goal_hours = 12, knowledge_level = 'Algebra II, some trigonometry'
where id = demo.person(1);

-- The same photos as the cards on the homepage.
update public.profiles p
set avatar_url = 'https://images.unsplash.com/photo-' || photo || '?auto=format&fit=crop&q=80&w=200'
from (values
  (2,  '1494790108377-be9c29b29330'), (11, '1500648767791-00dcc994a43e'),
  (12, '1573496359142-b8d87734a5a2'), (13, '1539571696357-5a69c17a67c6'),
  (14, '1580489944761-15a19d654956'), (15, '1472099645785-5658abf4ff4e'),
  (16, '1544005313-94ddf0286df2'),    (17, '1527980965255-d3b416303d12')
) as photos (n, photo)
where p.id = demo.person(n);

insert into public.requests (student_id, tutor_id, subject, status, meeting_date, created_at)
select demo.person(student), demo.person(tutor), subject, status, meeting, created
from (values
  (1,  2,  'Physics',          'scheduled', demo.at(2, '16:00'), demo.at(-20, '15:10')),
  (1,  11, 'Chemistry',        'accepted',  null,                demo.at(-2, '17:40')),
  (1,  14, 'Essay writing',    'pending',   null,                demo.at(-1, '19:05')),
  (23, 2,  'Algebra II',       'scheduled', demo.at(4, '15:30'), demo.at(-12, '12:15')),
  (24, 2,  'Physics',          'accepted',  null,                demo.at(-3, '16:20')),
  (21, 2,  'Algebra II',       'pending',   null,                demo.at(-1, '18:30')),
  (22, 2,  'Physics',          'pending',   null,                demo.at(-1, '20:15')),
  (22, 13, 'Java',             'pending',   null,                demo.at(-2, '13:45')),
  (21, 12, 'Biology',          'scheduled', demo.at(3, '17:00'), demo.at(-9, '14:00')),
  (24, 13, 'Computer Science', 'scheduled', demo.at(5, '16:30'), demo.at(-8, '11:30'))
) as r (student, tutor, subject, status, meeting, created);

insert into public.hours_logs
  (tutor_id, student_id, session_date, hours, subject, notes, approved, approved_by, approved_at, created_at)
select demo.person(tutor), demo.person(student), held, hours, subject, notes, ok,
       case when ok then demo.person(3) end, case when ok then held + interval '1 day' end,
       held + interval '2 hours'
from (values
  (2,  1,  demo.at(-18, '16:00'), 1.5,  'Physics',          'Free-body diagrams and Newton''s second law.', true),
  (2,  1,  demo.at(-11, '16:00'), 1,    'Physics',          'Inclined planes. Friction needs one more round.', true),
  (2,  1,  demo.at(-4, '16:00'),  1.5,  'Physics',          'Friction review, then energy conservation.', false),
  (2,  23, demo.at(-9, '15:30'),  1,    'Algebra II',       'Factoring and completing the square.', true),
  (2,  23, demo.at(-2, '15:30'),  1.25, 'Algebra II',       'Graphing parabolas from vertex form.', false),
  (12, 21, demo.at(-6, '17:00'),  1,    'Biology',          'Cell respiration flashcards.', true),
  (13, 24, demo.at(-3, '16:30'),  2,    'Computer Science', 'Loops and arrays, ending with a small game.', false)
) as h (tutor, student, held, hours, subject, notes, ok);

insert into public.conversations (id, participant1_id, participant2_id, created_at)
values (demo.person(101), demo.person(1),  demo.person(2), demo.at(-20, '15:20')),
       (demo.person(102), demo.person(1),  demo.person(11), demo.at(-2, '18:00')),
       (demo.person(103), demo.person(23), demo.person(2), demo.at(-12, '12:30'));

insert into public.messages (conversation_id, sender_id, content, read, created_at)
select demo.person(conversation), demo.person(sender), content, seen, sent
from (values
  (101, 1,  'Hi Emily! Could we go over friction again on our next session?', true,  demo.at(-3, '17:05')),
  (101, 2,  'Of course. Bring the worksheet you got stuck on.',               true,  demo.at(-3, '17:20')),
  (101, 1,  'Will do, thank you!',                                            true,  demo.at(-3, '17:22')),
  (101, 2,  'I added two practice problems for before we meet.',              false, demo.at(-1, '16:45')),
  (102, 11, 'Hi Alex, I accepted your request. Pick any time that works.',    false, demo.at(-1, '15:30')),
  (103, 23, 'Is it okay if we start ten minutes later this week?',            false, demo.at(-1, '14:10'))
) as m (conversation, sender, content, seen, sent);

update public.conversations c
set last_message = m.content, last_message_at = m.created_at
from (select distinct on (conversation_id) * from public.messages
      order by conversation_id, created_at desc) m
where m.conversation_id = c.id;

insert into public.announcements (author_id, title, body, pinned, target_role, created_at)
values
  (demo.person(3), 'Finals study week',
   'Tutors are adding extra sessions the week before finals. Send your requests early so everyone gets a spot.',
   true, 'all', demo.at(-2, '09:00')),
  (demo.person(3), 'Log your hours by Friday',
   'Please log every session by Friday evening so we can approve volunteer hours over the weekend.',
   false, 'tutor', demo.at(-5, '10:30')),
  (demo.person(3), 'How to get more out of a session',
   'Tell your tutor what you already tried. It saves the first ten minutes.',
   false, 'student', demo.at(-8, '12:00'));

-- The request trigger wrote one notification per row above, all dated now. Keep a realistic few.
delete from public.notifications where id is not null;
insert into public.notifications (user_id, title, body, link, read, created_at)
values
  (demo.person(1), 'Request accepted', 'Your request for help with Chemistry was accepted.',
   '/studentdashboard', false, demo.at(-1, '15:29')),
  (demo.person(1), 'Request accepted', 'Your request for help with Physics was accepted.',
   '/studentdashboard', true, demo.at(-19, '16:00')),
  (demo.person(2), 'New tutoring request', 'A student asked for help with Physics.',
   '/tutordashboard', false, demo.at(-1, '20:15')),
  (demo.person(2), 'New tutoring request', 'A student asked for help with Algebra II.',
   '/tutordashboard', false, demo.at(-1, '18:30')),
  (demo.person(2), 'Session scheduled', 'A student picked a time for Physics.',
   '/tutordashboard', true, demo.at(-4, '18:00'));

-- Keeps the sample dates current: "in two days" stays two days away, whenever someone visits.
-- Anyone may call it, because it does nothing more than once a day.
create table demo.state (moved_on date not null);
insert into demo.state values ((now() at time zone 'America/Los_Angeles')::date);

create function public.refresh_demo()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Los_Angeles')::date;
  late int;
begin
  select today - moved_on into late from demo.state for update;
  if late <= 0 then return; end if;

  update public.requests set meeting_date = meeting_date + make_interval(days => late),
    created_at = created_at + make_interval(days => late) where id is not null;
  update public.hours_logs set session_date = session_date + make_interval(days => late),
    approved_at = approved_at + make_interval(days => late),
    created_at = created_at + make_interval(days => late) where id is not null;
  update public.conversations set last_message_at = last_message_at + make_interval(days => late)
    where id is not null;
  update public.messages set created_at = created_at + make_interval(days => late) where id is not null;
  update public.notifications set created_at = created_at + make_interval(days => late) where id is not null;
  update public.announcements set created_at = created_at + make_interval(days => late) where id is not null;
  update demo.state set moved_on = today where moved_on is not null;
end;
$$;
revoke execute on function public.refresh_demo() from public;
grant execute on function public.refresh_demo() to anon, authenticated;
