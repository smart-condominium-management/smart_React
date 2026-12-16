// Usage: node dump-api-samples.mjs
// Needs Node 18+. Logs in as the Ayat condo admin from the v1.2 seed data and saves
// one real response from each list endpoint to api-samples.json.
// Tokens are never written to the file. Send api-samples.json back to Claude.

import { writeFile } from "node:fs/promises";

const BASE = "https://smart-backend-d003.onrender.com/api/v1";
const PHONE = process.env.PHONE || "+251911000010"; // Ayat condo admin (seed, contract v1.2)
const PASSWORD = process.env.PASSWORD || "Admin123!"; // dev seed password (contract v1.2)

const headers = { "Content-Type": "application/json", "X-Client-App": "react-web" };
const out = {};

async function call(name, path, opts = {}) {
  const started = Date.now();
  try {
    const res = await fetch(BASE + path, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text.slice(0, 500); }
    out[name] = { status: res.status, ms: Date.now() - started, body };
    console.log(`${String(res.status).padEnd(4)} ${name}`);
    return body;
  } catch (e) {
    out[name] = { error: String(e) };
    console.log(`ERR  ${name}: ${e}`);
  }
}

console.log("Waking the server (Render free tier can take up to a minute)...");
const login = await call("POST /auth/login", "/auth/login", {
  method: "POST",
  body: JSON.stringify({ phoneNumber: PHONE, password: PASSWORD }),
});
if (!login?.accessToken) {
  console.log("Login failed. Check the phone and password, then run again.");
  await writeFile("api-samples.json", JSON.stringify(out, null, 2));
  process.exit(1);
}
// keep the token out of the saved file
out["POST /auth/login"].body = { ...login, accessToken: "<hidden>", refreshToken: "<hidden>" };

headers.Authorization = `Bearer ${login.accessToken}`;

await call("GET /auth/me", "/auth/me");
await call("GET /admin/payments", "/admin/payments");
await call("GET /admin/payments?status=PENDING", "/admin/payments?status=PENDING");
await call("GET /admin/residents", "/admin/residents");
await call("GET /admin/blocks", "/admin/blocks");
await call("GET /admin/units", "/admin/units");
const reports = await call("GET /admin/reports", "/admin/reports");
await call("GET /announcements (en)", "/announcements", { headers: { "Accept-Language": "en" } });
await call("GET /announcements (am)", "/announcements", { headers: { "Accept-Language": "am" } });
await call("GET /rooms", "/rooms");
await call("GET /lost-found", "/lost-found");
await call("GET /public/promotions", "/public/promotions");

// Endpoints added in contract v1.2
const first = (b) => (Array.isArray(b) ? b[0] : b?.data?.[0]);
await call("GET /admin/dashboard", "/admin/dashboard");
await call("GET /notifications", "/notifications");
await call("GET /equbs", "/equbs");
const iddirs = await call("GET /iddirs", "/iddirs");
const firstIddir = first(iddirs);
if (firstIddir?.id) {
  await call("GET /admin/iddirs/:id/claims", `/admin/iddirs/${firstIddir.id}/claims`);
}
const anns = await call("GET /announcements (all)", "/announcements");
const firstAnn = first(anns);
if (firstAnn?.id) {
  await call("GET /admin/announcements/:id/read-stats", `/admin/announcements/${firstAnn.id}/read-stats`);
}

const firstReport = Array.isArray(reports) ? reports[0] : reports?.data?.[0];
if (firstReport?.id) {
  await call("GET /admin/reports/:id", `/admin/reports/${firstReport.id}`);
}

// Preview does not save anything.
await call("POST /announcements/preview", "/announcements/preview", {
  method: "POST",
  body: JSON.stringify({
    type: "EMERGENCY",
    originalLang: "EN",
    title: "Water cut on Friday",
    body: "Water will be cut off on Friday from 8:00 to 14:00 for pipe repair.",
  }),
});

await writeFile("api-samples.json", JSON.stringify(out, null, 2));
console.log("\nSaved api-samples.json. Send that file to Claude.");
