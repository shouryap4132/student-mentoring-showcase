/** True in the public demo, which is built with `npm run build:demo`. */
export const isDemo = import.meta.env.MODE === "demo";

export const repository = "https://github.com/shouryap4132/student-mentoring-showcase";

// Public on purpose. These accounts can read sample data and change nothing,
// see supabase/demo/2_read_only.sql.
export const demoPassword = "student-mentoring-demo";
export const demoAccounts = [
  { email: "student@example.com", label: "Student", desc: "Find tutors, book sessions, follow progress" },
  { email: "tutor@example.com", label: "Tutor", desc: "Answer requests, log volunteer hours" },
  { email: "leadership@example.com", label: "Leadership", desc: "Approve hours, post announcements" },
  { email: "master@example.com", label: "Master", desc: "Manage every user and role" },
];

/**
 * The demo database refuses every change. Answering here instead of sending the request
 * gives visitors a sentence they understand rather than "permission denied for table".
 */
export const readOnlyFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  const { pathname } = new URL(request.url);
  const reads = request.method === "GET" || request.method === "HEAD";
  const changes =
    (!reads && pathname.startsWith("/rest/v1/") && pathname !== "/rest/v1/rpc/refresh_demo") ||
    (!reads && pathname.startsWith("/storage/v1/")) ||
    pathname === "/auth/v1/signup";

  if (!changes) return fetch(request);
  return Response.json({ code: "42501", message: "This is a demo, so changes are not saved." }, { status: 403 });
};
