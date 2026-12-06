# Student Mentoring

A web platform where high school students tutor each other. Students find a tutor and book a session, tutors log volunteer hours, and a leadership team approves them.

**Status: archived.** I built this between April and October 2026. It shut down because school club policy did not allow online meetings with students. The code stays here to show how it was designed, especially the Supabase side.

![The homepage, with the headline "Modern Mentoring"](docs/home.png)

![Tutor cards that slide sideways as you scroll](docs/tutors.png)

## What it does

| Role | Can do |
|---|---|
| Student | Find tutors, send requests, schedule accepted sessions, message tutors, follow progress |
| Tutor | Accept or decline requests, message students, log volunteer hours |
| Leadership | Approve hours, manage requests, post announcements |
| Master | Everything leadership can do, plus change people's roles |

## How it fits together

```mermaid
flowchart LR
  subgraph Browser
    App["React app on Vercel"]
  end
  subgraph Supabase
    Auth["Auth"]
    API["Data API"]
    RT["Realtime"]
    Files["Storage: avatars"]
    DB[("Postgres with row level security")]
  end
  App -->|sign up, sign in| Auth
  App -->|read and write as the user| API --> DB
  App -->|upload photo| Files
  Auth -->|trigger creates profile| DB
  DB -->|changes the user may see| RT --> App
```

There is no server of my own. The browser talks straight to Supabase, so **the database has to enforce every rule**. Hiding a button in React protects nothing.

- **React 19, TypeScript and Vite** for the app, with Tailwind CSS and Framer Motion
- **Supabase** for Postgres, sign-in, live updates and file storage
- **Vercel** for hosting

## The Supabase setup

| File | What is in it |
|---|---|
| [`tables.sql`](supabase/migrations/20261206000100_tables.sql) | Eight tables, with constraints and indexes |
| [`functions.sql`](supabase/migrations/20261206000200_functions.sql) | Profile creation at sign-up, role changes, notifications |
| [`access.sql`](supabase/migrations/20261206000300_access.sql) | Grants, row level security, storage and live updates |
| [`demo`](supabase/demo) | Sample data for a public demo, and the lock that makes it read-only |
| [`tests`](supabase/tests) | Tests that act as different users and try to break the rules |

[docs/supabase.md](docs/supabase.md) explains the data model and the reasons behind each rule.

## Run it yourself

You need Node.js 22.13 or newer and a free [Supabase](https://supabase.com) project.

1. Clone this repository and run `npm install`.
2. In the Supabase SQL editor, run the three files in `supabase/migrations` in order. Use a new project.
3. Copy `.env.example` to `.env` and fill in your project URL and **publishable** key. Never put the secret or service role key in this file, because everything in it is sent to the browser.
4. Run `npm run dev` and sign up.
5. To make yourself the master account, put your email in `supabase/make-master.sql` and run it in the SQL editor.

To host it on Vercel, import the repository, add the same two variables in the project settings, and delete `buildCommand` and `crons` from `vercel.json`. Those two lines build the demo instead.

## The demo version

`npm run build:demo` builds a version where visitors pick a role instead of signing up. They share four accounts with a public password, so the database refuses every change:

- [`1_sample_data.sql`](supabase/demo/1_sample_data.sql) adds made-up people, requests, hours and messages. A function moves their dates forward, so the next session is always a few days away.
- [`2_read_only.sql`](supabase/demo/2_read_only.sql) takes away every write permission and blocks new accounts and password changes.
- [`demo.config.json`](demo.config.json) holds the address and publishable key of the demo project.

To make your own, run the migrations and then these two files in a new Supabase project.

## Test the access rules

```bash
npm test
```

The tests run the real migrations in an in-memory Postgres, so they need no Supabase account or Docker.

## What I learned

While archiving the project I went back over the database and rebuilt the access rules. These were the biggest lessons:

- **Sign-up data comes from the browser.** My first trigger copied the role from the sign-up form, so a crafted request could have created a master account. The database now allows only student or tutor.
- **Row level security works on rows, not columns.** "Users can update their own profile" also let them update their own role. Column grants fix that.
- **A blocked update is silent.** Students had no permission to schedule sessions, but Supabase returned no error and the app said it had worked. The app now checks which rows changed.
- **Rules need tests.** Each of these problems was invisible in normal use.

## Known limits

- Emails are added to a queue, but I never built the service that sends them.
- Signed-in users can read tutors' full profiles, including their email addresses. A separate public view would fix that.
- The study materials and resource library pages show sample content.

## License

[MIT](LICENSE)
