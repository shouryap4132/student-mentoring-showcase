// Runs the real migrations in an in-memory Postgres, then acts as different users.
// Run with: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { before, beforeEach, afterEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const folder = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, folder), "utf8");

const db = new PGlite();
const people = {};

async function signUp(name, meta = {}) {
  const { rows } = await db.query(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [`${name}@example.com`, { full_name: name, ...meta }],
  );
  people[name] = rows[0].id;
  return rows[0].id;
}

/** Runs one statement as a signed-in user, or as a visitor when name is null. */
async function as(name, sql, params = []) {
  await db.exec("savepoint attempt");
  await db.query("select set_config('request.jwt.claim.sub', $1, true)", [name ? people[name] : ""]);
  await db.exec(`set local role ${name ? "authenticated" : "anon"}`);
  try {
    const result = await db.query(sql, params);
    await db.exec("reset role");
    return result;
  } catch (error) {
    await db.exec("rollback to savepoint attempt");
    throw error;
  }
}

const denied = (promise) => assert.rejects(promise, { code: "42501" });
const changed = async (promise) => (await promise).affectedRows;
const roleOf = async (name) =>
  (await db.query("select role from public.profiles where id = $1", [people[name]])).rows[0].role;

const sendRequest = (student, tutor) =>
  as(student, "insert into requests (student_id, tutor_id, subject, status) values ($1, $2, 'Math', 'pending')", [
    people[student],
    people[tutor],
  ]);

before(async () => {
  await db.exec(read("tests/supabase-stub.sql"));
  for (const file of readdirSync(new URL("migrations/", folder)).sort()) {
    await db.exec(read(`migrations/${file}`));
  }
  await signUp("sam", { role: "student", grade_level: "10" });
  await signUp("stella", { role: "student" });
  await signUp("tara", { role: "tutor", subjects: "Physics" });
  await signUp("tom", { role: "tutor", subjects: ["Math", "Art"] });
  await signUp("lee");
  await signUp("max");
  await db.query("update public.profiles set role = 'leadership', roles = '{leadership}' where id = $1", [people.lee]);
  await db.query("update public.profiles set role = 'master', roles = '{master,tutor}' where id = $1", [people.max]);
});

// Every test starts from the same data.
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

test("sign-up creates a profile from the form", async () => {
  const { rows } = await db.query("select role, roles, subjects from public.profiles where id = any($1) order by email", [
    [people.tara, people.tom],
  ]);
  assert.deepEqual(rows, [
    { role: "tutor", roles: ["tutor"], subjects: ["Physics"] },
    { role: "tutor", roles: ["tutor"], subjects: ["Math", "Art"] },
  ]);
});

test("nobody can sign up as staff", async () => {
  await signUp("mallory", { role: "master" });
  await signUp("mike", { role: "leadership" });
  assert.equal(await roleOf("mallory"), "student");
  assert.equal(await roleOf("mike"), "student");
});

test("nobody can raise their own role", async () => {
  await denied(as("sam", "update profiles set role = 'master' where id = $1", [people.sam]));
  await denied(as("sam", "update profiles set roles = '{master}' where id = $1", [people.sam]));
  await denied(as("sam", "select set_user_role($1, 'master')", [people.sam]));
  await denied(as("lee", "select set_user_role($1, 'leadership')", [people.sam]));
  assert.equal(await roleOf("sam"), "student");
});

test("the master account can change other people's roles", async () => {
  await as("max", "select set_user_role($1, 'leadership')", [people.tara]);
  assert.equal(await roleOf("tara"), "leadership");
  await denied(as("max", "select set_user_role($1, 'student')", [people.max]));
});

test("visitors who are not signed in can read nothing", async () => {
  const { rows } = await db.query("select tablename from pg_tables where schemaname = 'public'");
  assert.equal(rows.length, 8);
  for (const { tablename } of rows) await denied(as(null, `select * from ${tablename}`));
  await denied(as(null, "select set_user_role($1, 'master')", [people.sam]));
});

test("every table has row level security", async () => {
  const { rows } = await db.query("select tablename from pg_tables where schemaname = 'public' and not rowsecurity");
  assert.deepEqual(rows, []);
});

test("students see themselves and tutors, but not other students", async () => {
  const { rows } = await as("sam", "select full_name from profiles order by full_name");
  assert.deepEqual(rows.map((row) => row.full_name), ["sam", "tara", "tom"]);
});

test("people edit only their own profile", async () => {
  assert.equal(await changed(as("sam", "update profiles set bio = 'Hi' where id = $1", [people.sam])), 1);
  assert.equal(await changed(as("sam", "update profiles set bio = 'Hi' where id = $1", [people.tara])), 0);
});

test("a request goes from sent to scheduled, with notifications", async () => {
  await sendRequest("sam", "tara");
  const name = await as("tara", "select full_name from profiles where id = $1", [people.sam]);
  assert.equal(name.rows[0].full_name, "sam", "the tutor can now see the student's name");

  // Scheduling before the tutor accepts does nothing.
  const schedule = "update requests set status = 'scheduled', meeting_date = now() where tutor_id = $1";
  assert.equal(await changed(as("sam", schedule, [people.tara])), 0);
  assert.equal(await changed(as("tara", "update requests set status = 'accepted'")), 1);
  assert.equal(await changed(as("sam", schedule, [people.tara])), 1);

  const titles = async (name) => (await as(name, "select title from notifications")).rows.map((row) => row.title);
  assert.deepEqual(await titles("sam"), ["Request accepted"]);
  assert.deepEqual((await titles("tara")).sort(), ["New tutoring request", "Session scheduled"]);
  assert.deepEqual(await titles("tom"), []);
});

test("requests cannot be forged or read by others", async () => {
  await sendRequest("sam", "tara");
  assert.equal((await as("stella", "select * from requests")).rows.length, 0);
  assert.equal((await as("tom", "select * from requests")).rows.length, 0);
  assert.equal((await as("lee", "select * from requests")).rows.length, 1);
  const insert = "insert into requests (student_id, tutor_id, subject, status) values ($1, $2, 'Math', $3)";
  await denied(as("stella", insert, [people.sam, people.tara, "pending"]));
  await denied(as("stella", insert, [people.stella, people.tara, "accepted"]));
  await denied(as("stella", insert, [people.stella, people.sam, "pending"]));
  await denied(as("tara", "update requests set student_id = $1", [people.stella]));
});

test("tutors log hours and only staff approve them", async () => {
  const log = "insert into hours_logs (tutor_id, student_id, session_date, hours, subject) values ($1, $2, now(), 1.5, 'Math')";
  await denied(as("tara", log, [people.tara, people.sam]));
  await sendRequest("sam", "tara");
  await as("tara", log, [people.tara, people.sam]);
  await denied(
    as("tara", "insert into hours_logs (tutor_id, student_id, session_date, hours, subject, approved) values ($1, $2, now(), 9, 'Math', true)", [
      people.tara,
      people.sam,
    ]),
  );
  const approve = "update hours_logs set approved = true, approved_by = $1, approved_at = now()";
  assert.equal(await changed(as("tara", approve, [people.tara])), 0);
  assert.equal(await changed(as("lee", approve, [people.lee])), 1);
});

test("messages stay between the two people in a conversation", async () => {
  const start = "insert into conversations (participant1_id, participant2_id) values ($1, $2) returning id";
  await denied(as("sam", start, [people.sam, people.stella]));
  const id = (await as("sam", start, [people.sam, people.tara])).rows[0].id;
  const send = "insert into messages (conversation_id, sender_id, content) values ($1, $2, 'Hello')";
  await as("sam", send, [id, people.sam]);
  await denied(as("sam", send, [id, people.tara]));
  await denied(as("tom", send, [id, people.tom]));
  assert.equal((await as("tara", "select * from messages")).rows.length, 1);
  assert.equal((await as("tom", "select * from messages")).rows.length, 0);
  assert.equal((await as("max", "select * from messages")).rows.length, 0, "not even the master account");
  await denied(as("tara", "update messages set content = 'Edited'"));
  assert.equal(await changed(as("sam", "update messages set read = true")), 0);
  assert.equal(await changed(as("tara", "update messages set read = true")), 1);
});

test("email can be queued only to people you work with, at their own address", async () => {
  const queue = "insert into email_queue (recipient_user_id, recipient_email, subject, body, status) values ($1, $2, 'Hi', 'Hi', 'pending')";
  await denied(as("sam", queue, [people.tara, "tara@example.com"]));
  await sendRequest("sam", "tara");
  await as("sam", queue, [people.tara, "tara@example.com"]);
  await denied(as("sam", queue, [people.tara, "stranger@example.com"]));
  await denied(as("tara", "select * from email_queue"));
});

test("announcements reach the right people and only staff post them", async () => {
  const post = "insert into announcements (author_id, title, body, target_role) values ($1, $2, 'Text', $3)";
  await as("lee", post, [people.lee, "Everyone", "all"]);
  await as("lee", post, [people.lee, "Tutors", "tutor"]);
  await denied(as("sam", post, [people.sam, "Fake", "all"]));
  assert.equal((await as("sam", "select * from announcements")).rows.length, 1);
  assert.equal((await as("tara", "select * from announcements")).rows.length, 2);
  assert.equal(await changed(as("sam", "delete from announcements")), 0);
});

test("people upload avatars only into their own folder", async () => {
  const upload = "insert into storage.objects (bucket_id, name) values ('avatars', $1)";
  await as("sam", upload, [`${people.sam}/photo.png`]);
  await denied(as("sam", upload, [`${people.tara}/photo.png`]));
  await denied(as("sam", upload, ["photo.png"]));
});
