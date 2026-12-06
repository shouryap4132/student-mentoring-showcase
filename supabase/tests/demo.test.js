// Builds the public demo in an in-memory Postgres and checks that visitors cannot change it.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, beforeEach, afterEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const folder = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, folder), "utf8");
const db = new PGlite({ extensions: { pgcrypto } });

const accounts = { student: 1, tutor: 2, leadership: 3, master: 4 };
const tables = ["profiles", "requests", "hours_logs", "conversations", "messages", "notifications", "email_queue", "announcements"];

async function as(account, sql) {
  await db.exec("savepoint attempt");
  await db.query("select set_config('request.jwt.claim.sub', demo.person($1)::text, true)", [accounts[account]]);
  await db.exec("set local role authenticated");
  try {
    const result = await db.query(sql);
    await db.exec("reset role");
    return result.rows;
  } catch (error) {
    await db.exec("rollback to savepoint attempt");
    throw error;
  }
}
const denied = (promise) => assert.rejects(promise, { code: "42501" });

before(async () => {
  await db.exec(read("tests/supabase-stub.sql"));
  await db.exec(`
    create schema extensions;
    create extension pgcrypto schema extensions;
    alter table auth.users
      add instance_id uuid, add aud text, add role text, add encrypted_password text,
      add raw_app_meta_data jsonb, add email_confirmed_at timestamptz, add created_at timestamptz,
      add updated_at timestamptz, add last_sign_in_at timestamptz, add confirmation_token text,
      add recovery_token text, add email_change text, add email_change_token_new text;
    create table auth.identities (
      provider_id text, user_id uuid, provider text, identity_data jsonb,
      last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz
    );`);
  for (const part of ["migrations", "demo"]) {
    for (const file of readdirSync(new URL(`${part}/`, folder)).sort()) await db.exec(read(`${part}/${file}`));
  }
});
after(() => db.close());
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

test("each account has the role its button promises", async () => {
  for (const account of Object.keys(accounts)) {
    const [me] = await as(account, "select role, email from profiles where id = auth.uid()");
    assert.deepEqual(me, { role: account, email: `${account}@example.com` });
  }
});

test("the dashboards have something to show", async () => {
  const count = async (account, sql) => Number((await as(account, `select count(*) from ${sql}`))[0].count);
  assert.equal(await count("student", "profiles where role = 'tutor'"), 8);
  assert.equal(await count("student", "requests where status = 'scheduled' and meeting_date > now()"), 1);
  assert.equal(await count("student", "messages where not read and sender_id <> auth.uid()"), 2);
  assert.equal(await count("tutor", "requests where status = 'pending'"), 2);
  assert.equal(await count("leadership", "hours_logs where not approved"), 3);
  assert.equal(await count("master", "profiles"), 15);
});

test("no account can write to any table", async () => {
  for (const account of Object.keys(accounts)) {
    for (const table of tables) {
      await denied(as(account, `insert into ${table} default values`));
      await denied(as(account, `delete from ${table}`));
    }
    await denied(as(account, "update profiles set bio = 'x' where id = auth.uid()"));
    await denied(as(account, "update messages set read = true"));
    await denied(as(account, "update requests set status = 'completed'"));
    await denied(as(account, "update announcements set title = 'x'"));
  }
});

test("the master account cannot change roles", () =>
  denied(as("master", "select set_user_role(demo.person(1), 'master')")));

test("nobody can upload a photo", () =>
  denied(as("student", "insert into storage.objects (bucket_id, name) values ('avatars', auth.uid() || '/a.png')")));

test("accounts cannot be created, changed or deleted", async () => {
  for (const sql of [
    "insert into auth.users (email) values ('new@example.com')",
    "update auth.users set encrypted_password = 'x' where email = 'student@example.com'",
    "update auth.users set email_change = 'x@example.com' where email = 'student@example.com'",
    "delete from auth.users where email = 'student@example.com'",
  ]) {
    await db.exec("savepoint attempt");
    await denied(db.query(sql));
    await db.exec("rollback to savepoint attempt");
  }
});

test("signing in still works, because it only records the time", async () => {
  const { affectedRows } = await db.query("update auth.users set last_sign_in_at = now() where email = 'student@example.com'");
  assert.equal(affectedRows, 1);
});

test("refreshing moves the dates to today, once", async () => {
  const days = async () =>
    (await db.query("select round(extract(epoch from min(meeting_date) - now()) / 86400) as d from requests")).rows[0].d;
  const fresh = await days();
  await db.exec("update requests set meeting_date = meeting_date - interval '30 days'; update demo.state set moved_on = moved_on - 30");
  await as("student", "select refresh_demo()");
  assert.equal(await days(), fresh);
  await as("student", "select refresh_demo()");
  assert.equal(await days(), fresh);
});
