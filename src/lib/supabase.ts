import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.warn("Supabase is not set up, so signing in will not work. See the README.");
}

// Both values are public by design: they end up in the browser, and row level security
// decides what they can reach. The service role key must never be used here.
// The fallbacks let the public pages load without a Supabase project.
export const supabase = createClient(url || "http://localhost:54321", key || "not-configured");
