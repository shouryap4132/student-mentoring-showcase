import { createClient } from "@supabase/supabase-js";
import demoConfig from "../../demo.config.json";
import { isDemo, readOnlyFetch } from "./demo";

const url = isDemo ? demoConfig.url : import.meta.env.VITE_SUPABASE_URL;
const key = isDemo ? demoConfig.publishableKey : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.warn("Supabase is not set up, so signing in will not work. See the README.");
}

// Both values are public by design: they end up in the browser, and row level security
// decides what they can reach. The service role key must never be used here.
// The fallbacks let the public pages load without a Supabase project.
export const supabase = createClient(
  url || "http://localhost:54321",
  key || "not-configured",
  isDemo ? { global: { fetch: readOnlyFetch } } : undefined,
);
