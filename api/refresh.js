// Vercel runs this once a day (see vercel.json). It moves the demo's sample dates to today.
import config from "../demo.config.json" with { type: "json" };

export default async function handler(_request, response) {
  const { ok, status } = await fetch(`${config.url}/rest/v1/rpc/refresh_demo`, {
    method: "POST",
    headers: { apikey: config.publishableKey, "Content-Type": "application/json" },
    body: "{}",
  });
  response.status(ok ? 200 : 502).json({ ok, status });
}
