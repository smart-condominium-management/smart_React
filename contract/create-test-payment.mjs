// Usage: node create-test-payment.mjs
// Needs Node 18+. Logs in as the Ayat resident from the seed data and submits ONE
// pending test payment, so the admin Payments screen has a real item to show.
// It writes to the shared dev database, so tell your team. Run it once.

const BASE = "https://smart-backend-d003.onrender.com/api/v1";
const PHONE = process.env.PHONE || "+251911000101"; // Ayat Resident One (seed)
const PASSWORD = process.env.PASSWORD || "Resident123!";

const h = { "Content-Type": "application/json", "X-Client-App": "flutter-resident" };

async function call(method, path, body, extra = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...h, ...extra },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  console.log(res.status, method, path);
  return { status: res.status, json };
}

console.log("Waking the server (can take up to a minute)...");
const login = await call("POST", "/auth/login", { phoneNumber: PHONE, password: PASSWORD });
if (!login.json?.accessToken) { console.log("Login failed:", JSON.stringify(login.json)); process.exit(1); }
h.Authorization = `Bearer ${login.json.accessToken}`;

const bal = await call("GET", "/residents/me/balance");
console.log("Balance response:", JSON.stringify(bal.json, null, 2));
const outstanding = bal.json?.outstandingBalance;
if (!outstanding || outstanding === "0.00") {
  console.log("\nThis resident has no outstanding balance, so a payment cannot be created.");
  console.log("Ask the backend lead to seed a PENDING payment, then re-run dump-api-samples.mjs.");
  process.exit(0);
}

const ref = "TEST-" + Date.now(); // 6-40 letters, digits or hyphens
const pay = await call(
  "POST", "/payments",
  { referenceNumber: ref, amount: outstanding, method: "CBE" },
  { "Idempotency-Key": crypto.randomUUID() }
);
console.log("Payment response:", JSON.stringify(pay.json, null, 2));
console.log("\nNow run: node dump-api-samples.mjs   (the new payment should appear in /admin/payments)");
