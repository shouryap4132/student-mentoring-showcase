# The Supabase setup

## Data model

```mermaid
erDiagram
  profiles ||--o{ requests : "sends or receives"
  profiles ||--o{ hours_logs : "teaches or learns"
  profiles ||--o{ conversations : "takes part in"
  conversations ||--o{ messages : contains
  profiles ||--o{ notifications : receives
  profiles ||--o{ email_queue : "is emailed by"
  profiles ||--o{ announcements : writes
```

Each profile has the same id as its Supabase Auth account, and deleting the account deletes everything that belongs to it.

A request moves through these states:

```mermaid
stateDiagram-v2
  [*] --> pending: student asks
  pending --> accepted: tutor accepts
  pending --> declined: tutor declines
  accepted --> scheduled: student picks a time
  scheduled --> accepted: tutor asks for a new time
  scheduled --> completed
```

The access rules control the student's steps. Tutors can set any status on their own requests.

## Three layers of access

1. **Grants** decide which columns a signed-in user can write. Tutors have no grant for inserting `hours_logs.approved`, so they cannot log hours that are already approved.
2. **Row level security** decides which rows a user can read or change.
3. **Functions** handle what neither can express. `set_user_role()` checks that the caller is the master account before it changes anything.

Visitors who are not signed in have no access to any table.

| Table | Read | Write |
|---|---|---|
| `profiles` | Yourself, all tutors, people you work with; staff read all | Your own, except role, email and rating |
| `requests` | The student and tutor involved; staff read all | Students send and schedule, tutors answer, staff manage |
| `hours_logs` | The student and tutor involved; staff read all | Tutors log, staff approve hours that are not their own |
| `conversations` | The two participants | Start one with a tutor or someone you work with |
| `messages` | The two participants, and nobody else | Send as yourself, mark received ones as read |
| `notifications` | Your own | The database creates them; you mark them as read |
| `email_queue` | Nobody, except the server key | Add an email to someone you work with |
| `announcements` | Those aimed at you; staff read all | Staff |

"Staff" means leadership and master. Two people "work with" each other when they share a request or a conversation.

## Details worth knowing

**Helper functions avoid endless recursion.** A policy on `profiles` that reads `profiles` to check a role would trigger itself. `my_role()` and `is_staff()` are `security definer` functions, so they read the table without going through the policy. They set an empty `search_path`, so nobody can make them use a table with the same name in another schema.

**Policies wrap calls in a subselect.** `(select auth.uid())` lets Postgres run the function once per query instead of once per row.

**A failed profile cancels the sign-up.** The trigger does not catch errors, so an account can never exist without a profile.

**Live updates follow the same rules.** Supabase Realtime checks the select policies before it sends a change to a browser.

**Photos live in one folder per user.** The upload policy compares the folder name with the user's id. The bucket accepts only PNG, JPEG and WebP files of up to 2 MB.
