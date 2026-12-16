// Usage: node create-test-resident.mjs
// Needs Node 18+. Registers ONE test resident (status PENDING_ACTIVATION) in the Ayat
// condominium, so the admin Residents screen has a real pending person to verify or reject.
// Run it once per test you need (once for Verify, once for Reject). It writes to the
// shared dev database, so tell your team. The ID photos are a real 1x1 test PNG.

const BASE = "https://smart-backend-d003.onrender.com/api/v1";
const PHONE = process.env.PHONE || "+251911000010"; // Ayat condo admin (seed)
const PASSWORD = process.env.PASSWORD || "Admin123!";
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

const h = { "X-Client-App": "react-web" };
const jsonH = { ...h, "Content-Type": "application/json" };
const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

async function json(res) { const t = await res.text(); try { return JSON.parse(t); } catch { return t; } }

console.log("Waking the server (can take up to a minute)...");
let res = await fetch(BASE + "/auth/login", { method: "POST", headers: jsonH, body: JSON.stringify({ phoneNumber: PHONE, password: PASSWORD }) });
const login = await json(res);
if (!login.accessToken) { console.log("Login failed:", JSON.stringify(login)); process.exit(1); }
const auth = { Authorization: `Bearer ${login.accessToken}` };
const condoCode = login.user.condo.code;

res = await fetch(BASE + "/admin/units", { headers: { ...jsonH, ...auth } });
const units = await json(res);
const unit = (units.data || units)[0];
if (!unit?.id) { console.log("No unit found:", JSON.stringify(units)); process.exit(1); }

async function upload(name) {
  const fd = new FormData();
  fd.append("file", new Blob([PNG], { type: "image/png" }), name);
  const r = await fetch(BASE + "/files/upload", { method: "POST", headers: { ...h, ...auth }, body: fd });
  const j = await json(r);
  if (!j.url) { console.log("Upload failed:", r.status, JSON.stringify(j)); process.exit(1); }
  return j.url;
}
const frontIdUrl = await upload("id-front.png");
const backIdUrl = await upload("id-back.png");

const phoneNumber = "+2519" + digits(8);
const body = {
  condoCode,
  fullName: "Test Pending " + digits(3),
  phoneNumber,
  password: "Test12345!",
  faydaId: digits(12),
  email: null,
  unitId: unit.id,
  frontIdUrl,
  backIdUrl,
};
res = await fetch(BASE + "/auth/register", { method: "POST", headers: jsonH, body: JSON.stringify(body) });
const out = await json(res);
console.log(res.status, JSON.stringify(out, null, 2));
if (res.status === 201) console.log(`\nCreated pending resident ${body.fullName} (${phoneNumber}). It should now show in /admin/residents.`);
