-- Tables, constraints and indexes.

create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  email           text unique not null,
  full_name       text not null,
  -- "role" decides what the database allows. "roles" lets one account open several dashboards.
  role            text not null default 'student'
                  check (role in ('student', 'tutor', 'leadership', 'master')),
  roles           text[] not null default '{student}',
  grade_level     text,
  subjects        text[] not null default '{}',
  bio             text not null default '',
  avatar_url      text,
  qualifications  text not null default '',
  availability    text not null default '',
  knowledge_level text not null default '',
  goal_hours      integer not null default 30,
  avg_rating      numeric(3, 2) not null default 5.00,
  created_at      timestamptz not null default now()
);

-- A student asks a tutor for help: pending -> accepted -> scheduled -> completed, or declined.
create table public.requests (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles (id) on delete cascade,
  tutor_id     uuid not null references public.profiles (id) on delete cascade,
  subject      text not null,
  status       text not null default 'pending'
               check (status in ('pending', 'accepted', 'scheduled', 'completed', 'declined')),
  meeting_date timestamptz,
  notes        text,
  accepted_by  uuid references public.profiles (id) on delete set null,
  accepted_at  timestamptz,
  created_at   timestamptz not null default now(),
  check (student_id <> tutor_id)
);

-- Volunteer hours. They count once leadership approves them.
create table public.hours_logs (
  id           uuid primary key default gen_random_uuid(),
  tutor_id     uuid not null references public.profiles (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  session_date timestamptz not null,
  hours        numeric(5, 2) not null check (hours > 0 and hours <= 24),
  subject      text not null,
  notes        text,
  approved     boolean not null default false,
  approved_by  uuid references public.profiles (id) on delete set null,
  approved_at  timestamptz,
  created_at   timestamptz not null default now()
);

create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  participant1_id uuid not null references public.profiles (id) on delete cascade,
  participant2_id uuid not null references public.profiles (id) on delete cascade,
  last_message    text,
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  check (participant1_id <> participant2_id)
);

-- One conversation per pair of people, whoever started it.
create unique index conversations_pair_idx on public.conversations (
  least(participant1_id, participant2_id),
  greatest(participant1_id, participant2_id)
);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  content         text not null,
  read            boolean not null default false,
  created_at      timestamptz not null default now()
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  title      text not null,
  body       text not null,
  link       text,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

-- Outgoing email waits here. The service that would send it was never built.
create table public.email_queue (
  id                uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles (id) on delete cascade,
  recipient_email   text not null,
  subject           text not null,
  body              text not null,
  status            text not null default 'pending',
  metadata          jsonb,
  sent_at           timestamptz,
  created_at        timestamptz not null default now()
);

create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  body        text not null,
  pinned      boolean not null default false,
  target_role text not null default 'all' check (target_role in ('all', 'student', 'tutor')),
  created_at  timestamptz not null default now()
);

create index requests_student_idx on public.requests (student_id);
create index requests_tutor_idx on public.requests (tutor_id);
create index hours_logs_student_idx on public.hours_logs (student_id);
create index hours_logs_tutor_idx on public.hours_logs (tutor_id);
create index conversations_second_idx on public.conversations (participant2_id);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index announcements_created_idx on public.announcements (created_at desc);
