# Condo Admin Dashboard: Agent Brief

**Brief version: 13 Dec 2026 (after Step 4 review).** Replace any older copy. The newest notes are at the very end of Appendix C.

Project: Smart Condominium Management System ("Bete"), React web app, **Condo Admin side**.
Contract: API & Integration Contract **v1.2** (11 Dec 2026). Backend: `https://smart-backend-d003.onrender.com/api/v1`.

## How to use this file

1. Put these files in the repo under `/contract` and give them to the agent **before any code**: contract v1.2 (docx), `openapi/openapi.json`, the Postman collection, `api-samples.json` (output of `dump-api-samples.mjs`), the dark and light design PDFs, and this brief.
2. Paste **Part A** as the first message (also save it as `AGENT_RULES.md` in the repo root).
3. Give the agent **one step at a time** from Part C. After each step the agent stops and reports. Check the "Done when" list before moving on.

---

## Part A. Standing rules (paste first)

1. **Order of truth.** (1) Real responses in `api-samples.json`, (2) `openapi/openapi.json`, (3) Contract v1.2, (4) the design. If two sources disagree, do not guess and do not work around it silently. Write it in `INTEGRATION_ISSUES.md` (endpoint, expected, actual, who owns it) and continue with that feature behind a capability flag.
2. **No mock data. Ever.** No hard-coded rows, no faker, no MSW, no fake JSON files, no placeholder numbers, no fake delays. Every value on screen comes from the real backend. If an endpoint does not exist or fails, show a real "Not available yet" or error state. Develop against the real backend with the seed accounts in Section 21 of the contract.
3. **Contract rules.** Paths, field names and enum values are exact and case-sensitive. camelCase JSON. Enums UPPER_SNAKE_CASE, defined **once** in `src/shared/enums.ts` from contract Section 19 (never typed by hand elsewhere). Languages are `AM`, `OM`, `EN`.
4. **Money** is a string with two decimals ("1500.00"). Never use `parseFloat`, `Number` or floating-point math on money. Display with string-safe helpers only.
5. **Time.** Timestamps arrive as ISO UTC. Display in `Africa/Addis_Ababa`. **Phones** are E.164 on the wire (`+2519XXXXXXXX`); format only for display.
6. **Tenancy.** Never send a `condoId` from the client. The server derives it from the token.
7. **Errors.** Every error has `{ error: { code, message, details } }`. Show UI text chosen by `error.code` (contract Section 20). Never show `error.message`. Highlight fields using `details[].field`.
8. **Scope.** Build the shared core and the **Condo Admin** screens only. Do **not** build Super Admin screens (a teammate owns them). Only create `src/features/super/` as an empty placeholder with a route guard. Do not invent endpoints or fields. If a screen needs something the contract lacks, switch that control off (Part A, rule 9) and log it.
9. **Capability flags.** One file, `src/shared/capabilities.ts`, lists every endpoint or feature that is missing or unconfirmed. When a flag is `false`, the control stays visible but disabled with the tooltip "Not available yet", and nothing is faked. Flipping a flag to `true` must be the only change needed to enable it.
10. **Every screen must have** loading, empty, error and not-available states, work in dark and light themes, and be keyboard accessible. No `console.error` in normal use, no TODOs, no unused code.
11. **Never** log tokens or passwords. No secrets in the repo; use `.env.example`. Add `api-samples.json` to `.gitignore`.
12. **Process.** Small steps. After each step report: files changed, how to run it, what was verified against the **real** API (with status codes), and open issues. Stop and wait.

---

## Part B. Design decisions (already made)

| # | Design feature | Decision |
|---|---|---|
| 1 | Receipt image on Payments | Accept as **optional** evidence; show only if the payment has `receiptUrl` |
| 2 | Allocation preview before approving | Reject. **Show the allocation after approval** from the approve response |
| 3 | Search boxes | Accept. Use the API's own params where they exist; otherwise filter the loaded page |
| 4 | "Rejected" tab for residents | Reject. Tabs: **Pending, Active, Suspended** (reject sets SUSPENDED) |
| 5 | Preset reject reasons | Accept, but the dropdown starts empty and includes "Other" with a free-text box |
| 6 | Invite admin by SMS link | Reject (Super Admin side anyway) |
| 7 | "Change password" for another user | Reject. Show a note: temporary passwords must be changed at first login |
| 8 | Forgot password | Reject for now (to raise with backend lead later) |
| 9 | Account settings, notification preferences | Reject. Profile menu has only **Change password** and **Sign out** |
| 10 | "Send reminder" broadcast | Reject |
| 11 | Dashboard "Needs attention" and "Recent activity" | Accept; use `GET /admin/dashboard` |
| 12 | Admin "Add item" for lost and found | Reject |
| 13 | "Who lives in this unit", residents per block | Defer |
| 14 | AI preview for promotions | Reject |
| 15 | Offers and Paid cards, progress bar | Super Admin side, not in this scope |
| 16 | Client-side filters | As #3 |
| 17 | Language switcher | English only now. Put **every** label in `src/i18n/en.json` and use `t('key')` so AM and OM can be added later. Hide the switcher |
| 18 | Light, dark, system theme | Accept |

Other design corrections: the Admin sidebar has no Audit log (not available for Condo Admin). Dashboard has no "Send reminder" button. Smart publish has no editable translation boxes (see Step 9d).

---

## Part C. Steps

> **Override rule.** Appendix B below was measured from the **real backend** on 11 Dec 2026. Where Appendix B disagrees with a step, Appendix B wins. Re-run `dump-api-samples.mjs` whenever the backend changes and update Appendix B.

### Step 1. Read and report (no code)

Read every file. Produce `docs/endpoint-map.md`: for each Condo Admin screen, the endpoints it needs with method, path, request body, and response fields, and the status of each: **confirmed in api-samples.json**, **only in contract/OpenAPI**, or **missing**. Also list every conflict between sources (for example paths, field names, pagination shape, whether lists return `{data, meta}` or a plain array).

Done when: I have reviewed the map and the conflicts list.

### Step 2. Scaffold

- Vite, React 18, **TypeScript strict**, MUI v5, React Router v6, Axios, `socket.io-client`, TanStack Query, Zod, `openapi-typescript`, ESLint, Prettier.
- Folders: `src/app`, `src/shared` (api, enums, capabilities, format utils, ui states), `src/i18n`, `src/theme`, `src/features/admin/*`, `src/features/super` (empty placeholder).
- `.env.example` with `VITE_API_BASE_URL=/api/v1` and `VITE_API_ORIGIN`.
- **Vite dev proxy** for `/api` and `/socket.io` (with `ws: true`) to the backend, so the browser sees one origin and CORS does not block development.

Done when: `npm run dev` starts; the proxy reaches the backend; `npm run build` passes.

### Step 3. Types, enums and validation

- Generate API types from `openapi/openapi.json`.
- Write `src/shared/enums.ts` from contract Section 19 as union types and const arrays.
- Write Zod schemas **only for the responses we use**, based on `api-samples.json`. Validate at the API boundary. In development, log mismatches with the endpoint name and field; never crash the screen.
- Write `unwrapList()` that accepts both `{ data, meta }` and a plain array, and returns `{ items, meta | null }`.
- Write `formatMoney`, `formatDateTime`, `formatPhone` (string-safe, `Africa/Addis_Ababa`).

Done when: types compile and every field name used later comes from a real sample.

### Step 4. API client (integration-critical)

- Axios instance. Request: `Authorization: Bearer <accessToken>`, `X-Client-App: react-web`, `Accept-Language: EN`.
- **Tokens.** Access token in memory only. Refresh token in `sessionStorage` (contract 7.4, prototype only).
- **Refresh is single-flight.** On `401 TOKEN_EXPIRED`, exactly one refresh request runs; all other failed requests wait for it, then retry once. **The refresh token rotates, and reusing an old one revokes all of the user's sessions**, so never send two refreshes with the same token, and save the new refresh token before retrying anything. On refresh failure, log out.
- `401 UNAUTHORIZED`: log out. `403 PASSWORD_CHANGE_REQUIRED`: go to the change-password screen. `403 ROLE_NOT_ALLOWED` and `ACCOUNT_*`: show the contract's message.
- **Cold start.** Render's free tier sleeps. Use a 60 s timeout. If a request takes longer than 4 s, show "Waking up the server…". Retry a failed **GET** once; **never auto-retry a POST, PATCH or DELETE.**
- `409 INVALID_STATE`: refetch the item and show the message. Disable action buttons while a request is in flight (double-click safety).
- `Idempotency-Key` (UUID) helper for the POSTs that accept it.
- Map every error `code` in contract Section 20 to a text key in `en.json`.

Done when: a real login works through the client; an expired token (clear the access token manually) refreshes once and retries; two parallel requests trigger **one** refresh.

### Step 5. Capabilities and shared UI states

- `capabilities.ts`, initial values `false` for: resident ID-photo link, resident create (until body confirmed), report reply, staff list for assign, Equb start / rounds / cancel / mark-paid, Equb join-request reject, Iddir claim reject, Iddir pending join list, Iddir mark-paid, editing translations before publish, condo-admin audit log, promotion submissions list. Set each to `true` only if `api-samples.json` or the live API proves it.
- Shared components: `PageHeader`, `DataTable`, `StatusChip`, `EmptyState`, `ErrorState` (with Retry), `LoadingState`, `NotAvailable`, `ConfirmDialog`, `Toast`.

Done when: a disabled control shows "Not available yet" and does nothing.

### Step 6. Theme, layout and i18n

- Dark, light and system themes from the design PDFs. Gold accent, tokens in one file. WCAG AA contrast, including gold text on light backgrounds (use a darker gold there). Persist the theme choice. Use a font with Ethiopic glyphs in the stack (for example Noto Sans Ethiopic) for later.
- Layout: sidebar (Dashboard, Residents, Payments, Equb, Iddir and claims, Announcements, Maintenance, Community, Blocks and units), header with the notification bell and the profile menu (name, role, Change password, Sign out).
- `en.json` and `t()` for **every** visible string, including statuses and error codes.

Done when: all 9 routes show empty shells in both themes.

### Step 7. Auth

- Login (phone and password): `POST /auth/login`, then `GET /auth/me`. **No pre-filled credentials** and no default password in the UI.
- On app load: if a refresh token exists, refresh, then `/auth/me`.
- Route guard by `roles`. A user must have `CONDO_ADMIN` to see these screens. `SUPER_ADMIN`-only users go to the Super placeholder. If a user has both roles, add "Switch view" to the profile menu.
- If `mustChangePassword` is true, force the change-password screen before anything else (`POST /auth/change-password`).
- Sign out: `POST /auth/logout` with the refresh token, then clear everything.

Done when: Ayat admin logs in; a resident account is refused with `ROLE_NOT_ALLOWED`; logout clears storage.

### Step 8. Real-time and notifications

- `io(API_ORIGIN, { path: '/socket.io', auth: { token } })`. After every token refresh, reconnect with the new token. On `connect_error` with `UNAUTHORIZED`, refresh once.
- Subscribe **only** to events that v1.2 emits: `payment:updated`, `report:created`, `announcement:published`, `equb:winner_drawn`, `iddir:claim_approved`. Do not subscribe to `resident:pending` or others (not emitted).
- Treat events as **hints**: on an event, invalidate the relevant queries and refetch; never build UI state from the payload. Ignore an event `id` already shown. On every (re)connect, invalidate all active queries. Show a "Live" badge from the real connection state.
- Because `resident:pending` does not exist, refetch the dashboard and residents on window focus and every 60 s.
- Bell: `GET /notifications?unreadOnly=true`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.

Done when: approving a payment from another browser tab or Postman updates the pending list without a manual refresh.

### Step 9. Screens (build in this order, one at a time)

**9a. Payments**
- `GET /admin/payments?status=` (default `PENDING`); tabs Pending / Approved / Rejected. Columns: resident, unit label, reference, amount, method, status, date. Search filters the loaded page.
- Detail panel: reference, amount, method, receipt (only if `receiptUrl`). **Image pitfall:** the file URL may need the token. Try a plain `<img>`; if it returns 401 or 403, fetch it as a blob with the Authorization header and use an object URL. Record which worked.
- Approve: `POST /admin/payments/:id/approve`. Then show **what was applied**: allocations (`chargeId`, `amount`) and `remainingBalance`. Look up charge names only if the response provides them; otherwise show the amounts.
- Reject: reason required, 1 to 200 characters, preset dropdown (empty by default) plus "Other"; `POST /admin/payments/:id/reject`.
- Cash: dialog with an active-resident picker (from `GET /admin/residents`) and an amount; `POST /admin/payments/cash` with `{ userId, amount }`. Confirm dialog first.

**9b. Residents**
- `GET /admin/residents` using the API's `status` and `search` params. Tabs: Pending (PENDING_ACTIVATION), Active, Suspended.
- Detail: phone, Fayda (masked exactly as returned, never reveal), unit label, status. ID photos: capability flag off until a private-link endpoint is confirmed.
- Verify: `POST /admin/residents/:id/verify { decision: "VERIFY" }`. Reject: check `openapi.json` and samples for whether it is `/verify` with `REJECT` and a reason, or `/reject`; use the real one and require a reason in the UI either way. Suspend: `POST /admin/residents/:id/suspend`.
- Create resident (temporary password shown **once** with Copy and a warning): behind a capability flag until the body is confirmed.

**9c. Dashboard**
- Use `GET /admin/dashboard` and render **only the fields it returns**: counts, pending payments (reuse the Payments row component), needs-attention, recent activity.
- Read-rate card: `GET /admin/announcements/:id/read-stats` for the latest announcement (`totalResidents`, `readCount`, `unreadCount`, `readPercentage`). No reminder button.
- Equb progress card: only from `GET /equbs` and `GET /equbs/:id`. Do not draw rounds that the API does not return.

**9d. Announcements (Smart publish)**
- Form: `originalLang`, `type` (AnnouncementType), `title`, `body`, `isPinned`, `expiresAt`.
- **Preview:** `POST /announcements/preview`. Render AM, OM and EN **read-only**, with the two summary bullets for each, and the "AI-generated, please review" badge. If `aiStatus` is `FALLBACK`, show a banner that the other languages are empty.
- **Publish:** `POST /announcements`. The backend **re-translates on publish**, so the published text can differ from the preview. Translation editing stays off (capability flag). If the OpenAPI shows a different path or an extra field such as `priority`, follow the OpenAPI and log the conflict.
- List: `GET /announcements?lang=EN`, paginated. Read-stats load only for the row the admin opens.

**9e. Maintenance (reports)**
- `GET /admin/reports?status=&category=`. Rows show status, priority, AI category, `aiConfidence`, and `aiStatus` (`FALLBACK` shows "Under review"). The photo uses the same image-auth rule as receipts.
- Detail: `GET /admin/reports/:id` with the reply thread (read-only; reply box disabled by capability flag).
- Actions: `PATCH /admin/reports/:id` for status, priority and `resolutionNotes`. Assigning needs a staff list, which does not exist, so keep it behind the capability flag.

**9f. Blocks and units**
- `GET` and `POST /admin/blocks` (name, floors); `PATCH` and `DELETE` (a delete with units returns an error: show it).
- `GET` and `POST /admin/units` (`blockId`, `floorNo`, `unitNo`), filtered by block; `PATCH` and `DELETE`. No resident information.

**9g. Iddir**
- `GET /iddirs`; claims `GET /admin/iddirs/:id/claims`. Approve opens a dialog with `amountApproved` (defaults to the requested amount, must be greater than 0) and `adminNote`: `POST /admin/iddirs/:id/claims/:claimId/approve`.
- Create Iddir (`name`, `monthlyContribution`, `description`, optional `leaderId` from a resident picker). Generate dues: `POST /admin/iddirs/:id/generate-dues { period: "YYYY-MM" }`; show the skipped count. Reject claim, pending join list and mark-paid stay behind capability flags.

**9h. Equb**
- `GET /equbs`, `GET /equbs/:id`, join requests `GET /equbs/:id/join-requests`, approve `POST /admin/equbs/:id/members/:memberId/approve`.
- Draw: `POST /admin/equbs/:id/draw` behind a confirm panel ("cannot be undone"); show the winner and seed hash **from the response**.
- Create Equb: `POST /equbs { name, contributionAmount, cycleDays, maxMembers, originalLang }`. Start, rounds, cancel, mark-paid and join-request reject stay behind capability flags. No round dots unless the rounds endpoint is confirmed.

**9i. Community**
- Rooms: `GET /rooms`, `POST /rooms`, `PATCH /rooms/:id` (status). Lost and found: `GET /lost-found`, `PATCH /lost-found/:id` (status). No "Add item".
- Promotions: `POST /admin/promotions` form. The offers list stays behind a capability flag. The text says offers are reviewed by the platform team; do not link to Super Admin pages.

Done when (each screen): all four states work; actions hit the real API and show real results; shown against the seed data.

### Step 10. Integration test pass (before calling it done)

Run against the real backend and record results in `INTEGRATION_ISSUES.md` (table: #, area, endpoint, expected with contract section, actual status and body, severity, owner, workaround):
- Ayat admin `+251911000010` / `Admin123!`; Summit admin `+251911000020` / `Admin123!`; a resident account (expect `ROLE_NOT_ALLOWED`).
- **A1-6 tenant isolation:** with the Summit admin, request an Ayat record by ID. Expect `404 NOT_FOUND`, never 403.
- **A2-6:** approve the same payment twice. Expect `409 INVALID_STATE` and no double allocation.
- **A3-1, A3-2, A3-5:** preview in EN; a failure shows `FALLBACK` without a 500; an empty body gives `400 VALIDATION_ERROR` with field details.
- Token expiry and single-flight refresh. Image loading with and without auth. Cold start (first call after idle). Socket connect, reconnect after refresh, and an event updating a list.
- Pagination shape on every list. Money values stay strings end to end.

### Step 11. Deploy readiness

- Production uses an absolute `VITE_API_BASE_URL` and `VITE_API_ORIGIN` (Vercel rewrites do not proxy WebSockets).
- **Before deploying, ask the backend lead to allow the Vercel origin in CORS for both HTTP and Socket.IO.**
- `npm run build` clean; no console errors; test the deployed app with all three seed accounts.

---

## Appendix. Seed accounts (contract v1.2, Section 21, development only)

| Account | Phone | Password |
|---|---|---|
| Super Admin | +251911000001 | Admin123! |
| Ayat condo admin | +251911000010 | Admin123! |
| Summit condo admin | +251911000020 | Admin123! |
| Ayat resident (active) | +251911000101 | Resident123! |
| Ayat resident (pending) | +251911000102 | Resident123! |
| Summit resident (active) | +251911000201 | Resident123! |

Condo codes: Ayat `CND-AYT-4821`, Summit `CND-SMT-7700`.


---

## Appendix B. Verified against the real API (11 Dec 2026, Ayat admin)

**Server behaviour.** The first request after idle took about 20 s (login). Later calls took 130 to 650 ms. Keep the 60 s timeout and the "Waking up the server…" message.

**List envelopes are not consistent.**
- `{ data: [...], meta: { page, limit, total, totalPages } }`: `/admin/payments`, `/admin/residents`, `/admin/blocks`, `/admin/units`, `/admin/reports`.
- **Plain arrays, no pagination:** `/announcements`, `/rooms`, `/lost-found`, `/public/promotions`. `unwrapList()` must handle both.

**Security rule for the agent.** `GET /admin/residents` currently returns `passwordHash`, `faydaIdHash`, `faydaIdEncrypted`, `frontIdUrl`, `backIdUrl`, `createdById`, `deletedAt` and other internal fields. Zod schemas must **whitelist only the fields the UI needs** and drop the rest at the boundary. Never render, store, cache or log those fields. (Raised as a backend bug; the contract says Fayda is never returned and is masked.)

**Endpoints by status for the Condo Admin account**

| Endpoint | Result | Consequence |
|---|---|---|
| `POST /auth/login`, `GET /auth/me` | 200 | Works. User has `id, fullName, roles, preferredLanguage, status, mustChangePassword, condo{id,name,code}, unit:null` |
| `GET /admin/payments` (also `?status=PENDING`) | 200, **empty** | Item shape **unknown** until a payment exists. Build the table from the contract fields (`referenceNumber, amount, method, status, createdAt, receiptUrl`, payer name and unit label) and validate leniently; fix from the first real sample |
| `GET /admin/residents` | 200, 3 rows | Includes the **admin's own account** (`roles: ["CONDO_ADMIN"]`). Show only rows whose `roles` include `RESIDENT`. No pending resident exists in the data |
| `GET /admin/blocks`, `/admin/units` | 200 | Blocks: `id, name, floors, _count.units`. Units: `id, blockId, floorNo, unitNo, block.name`. **No resident counts** |
| `GET /admin/reports`, `/admin/reports/:id` | 200 | Has `reporter{fullName,phoneNumber}`, `photoUrl` (`/api/v1/files/....png`), AI fields, `assignedToId` (an id only), `resolutionNotes`. `unitId` is **null**, so no unit label; show reporter name and phone. Detail adds `responses: []` (item shape unknown) |
| `GET /announcements` | 200, **array** | Items: `id, type, isPinned, originalLang, title, body, language, fallbackUsed, availableLanguages, summary (array of 3), aiStatus, publishedAt, createdAt`. No `expiresAt`, no read counts, no priority field |
| `POST /announcements/preview` | 200 | **Flat shape**, not the contract's: `preview, originalLang, titleAm, titleOm, titleEn, bodyAm, bodyOm, bodyEn, summaryAm, summaryOm, summaryEn (3 items each), aiStatus` |
| `GET /lost-found` | 200, array | Flat language columns: `titleAm/Om/En`, `descriptionAm/Om/En`, `type, category, status, location, dateLostFound, photoUrl, claimVerified, reporter.fullName`. Pick the language field with fallback to `originalLang` |
| `GET /rooms`, `GET /public/promotions` | 200, **empty** | Shapes unknown. Build lenient; confirm from the first real item |
| `GET /admin/dashboard` | 200 | `stats{pendingPayments,pendingResidents,openClaims}`, `needsAttention{claims[],reports[],equbs[]}`, `paymentsToApprove[]`, `recentActivity[{id,action,entityType,entityId,metadata,createdAt,actor{fullName}}]`. **No total-residents count.** Activity is raw audit records: map `action` values (for example `PAYMENT_APPROVED`, `REPORT_STATUS_UPDATED`) to readable `en.json` text; show the raw action if unmapped |
| `GET /notifications` | **404** | Not implemented. Bell badge = `stats.pendingPayments + pendingResidents + openClaims` from the dashboard; its dropdown = `recentActivity`. Capability flag `notifications` = false |
| `GET /admin/announcements/:id/read-stats` | **404** | Not implemented. Read-rate card hidden (capability false) |
| `GET /equbs`, `GET /iddirs` | **403** "Requires one of roles: RESIDENT" | Resident-only routes. **Admins use `GET /admin/equbs` and `GET /admin/iddirs` (both 200, confirmed by route probe).** Response shapes are not yet sampled; re-run `dump-api-samples.mjs` and build 9g and 9h from those samples |

**AI is in mock mode on the server.** Preview and announcement text contains `[MOCK AM]`, `[MOCK OM]` and `[MOCK EN]` prefixes and placeholder summaries. Show the text exactly as returned. Do not strip the prefixes. The backend must switch to live AI before the demo.

**Field facts confirmed:** IDs are UUIDs; timestamps are ISO UTC; allocation amounts are strings (`"500.00"`); enums are uppercase; `aiConfidence` is a number (0.91); audit-based activity has `metadata.allocations[{chargeId, amount}]`.

**Still unverified (no data or no endpoint to call):** payment item shape, `status` and `search` params on residents, resident verify and reject bodies, cash payment response, room and promotion shapes, `needsAttention` item shapes, whether `/api/v1/files/...` URLs need the Authorization header.

**File URLs.** `photoUrl` (and `receiptUrl`) arrive as origin-relative paths that already start with `/api/v1`, for example `/api/v1/files/8235e2....png`. Join them to the API **origin** (`VITE_API_ORIGIN`), never to `VITE_API_BASE_URL`, or the result becomes `/api/v1/api/v1/files/...`.

**Route probe results (11 Dec 2026).** Exist: `GET /admin/equbs`, `GET /admin/iddirs`, `GET /admin/iddirs/:id/claims`, `POST /admin/residents/:id/verify`, `POST /admin/residents/:id/reject`, `POST /admin/equbs/:id/members/:id/approve`, `POST /admin/iddirs/:id/members/:id/approve`, `POST /admin/iddirs/:id/generate-dues`, `POST /files/upload`, `POST /auth/change-password`, `POST /auth/refresh`. **Missing:** `/admin/condo`, `/admin/audit-logs`, `/admin/promotions`, `/admin/announcements/:id`, read-stats, `/notifications`, `/admin/staff`, resident suspend and edit, block and unit edit and delete, `/equbs/:id` (details, join-requests, rounds, start, cancel), Iddir claim reject, disbursement mark-paid, report responses, lost-found verify. Equb details, rounds, start and cancel may exist under `/admin/equbs/:id/...`; a second probe is pending.


---

## Appendix C. Findings from the backend source code (repo `smart-condominium-management/smart_backend`, commit e76dca7, 12 Dec 2026)

The repo is public. Clone it **read-only** next to the project (`../backend-reference`) and use it to learn exact request and response shapes: `packages/contracts/src/schemas/*.ts` (Zod schemas) and `apps/api/src/modules/*/*.service.ts`. It can be **newer than the deployed server**, so the deployed responses in `api-samples.json` stay authoritative for what actually runs today. Never edit the backend repo.

**Corrections to earlier statements**
- **Read stats path is `GET /announcements/:id/read-stats`** (not `/admin/announcements/...`). The earlier 404 came from probing the wrong path. Re-probe the right one; if it returns 200, enable the read-rate card (`totalResidents, readCount, unreadCount, readPercentage`; `totalResidents` counts only ACTIVE residents).
- **`GET /files/:filename` requires the Authorization header** (`requireAuth`). A plain `<img src>` will fail. Always fetch files as a blob with the token and show an object URL; revoke it on unmount.
- **Condo Admin routes require `X-Client-App: react-web`** (payments, reports, Equb, Iddir, promotions). A missing or wrong header is rejected.

**Confirmed behaviour**
- `GET /admin/payments` returns payment columns plus `payer: { fullName, unit: { unitNo } }`. There is **no block or floor**, so show the unit as `unitNo` only. Supported query: `status` (and `page`, `limit`).
- `POST /admin/payments/cash` `{ userId, amount }` creates a payment that is **already APPROVED** with reference `CASH-<timestamp>`. It does **not** allocate to charges or write the ledger, so the resident's balance will not change. Show the real response; do not claim the balance dropped. (Raised as a backend bug.)
- `POST /admin/residents/:id/reject` takes **no body** and just sets `SUSPENDED`. No reason can be sent. `POST /admin/residents/:id/verify` needs `{ decision: "VERIFY" | "REJECT" }` and only works while the resident is `PENDING_ACTIVATION`; otherwise `409 INVALID_STATE`.
- `POST /admin/promotions` exists for CONDO_ADMIN (submit). There is no admin list of promotions.
- Admin Equb and Iddir routes: `GET/POST /admin/equbs`, `POST /admin/equbs/:id/members/:memberId/approve`, `POST /admin/equbs/:id/draw`; `GET/POST /admin/iddirs`, `POST /admin/iddirs/:id/members/:memberId/approve`, `POST /admin/iddirs/:id/generate-dues`, `GET /admin/iddirs/:id/claims`, `POST /admin/iddirs/:id/claims/:claimId/approve`.
- `AI_MODE` defaults to `mock`. Live AI needs `AI_MODE=live` and `GEMINI_API_KEY` on the server.
- CORS is controlled by the server variable `CORS_ORIGIN`. The deployed frontend origin must be added there.

**Confirmed missing in source (not just on the deployed server):** notifications, resident suspend and edit, Equb details, join-requests, rounds, start and cancel, Iddir claim reject and mark-paid, report replies, lost-and-found verify, block and unit edit and delete, `/admin/condo`, a staff list, a Condo Admin audit log. These stay behind capability flags.

**Update after the second probe and source check (12 Dec 2026).**
- `GET /announcements/:id/read-stats` **exists** on the deployed server (200 or "Announcement not found"). Enable the read-rate card. The `/admin/announcements/...` paths do not exist.
- **Reject a resident with `POST /admin/residents/:id/verify` and `{ "decision": "REJECT", "reason": "..." }`** (reason required, 1 to 500 characters). It sets SUSPENDED and stores the reason in the audit log. Do **not** use `/admin/residents/:id/reject` (no body, no reason). The resident does not see the reason.
- `POST /admin/residents/:id/verify` works only while the resident is `PENDING_ACTIVATION`; otherwise `409 INVALID_STATE`.
- No `/admin/equbs/:id/...` variants exist beyond list, create, member approve and draw. No further probe is needed for Equb.

**Correction (Step 4 review).** The resident ID photos are needed on the Verify screen. `frontIdUrl` and `backIdUrl` are file paths, not secrets, and `GET /files/:filename` already requires login. **Keep `frontIdUrl` and `backIdUrl` in the admin resident schema (for display only, loaded as blobs, never logged or cached in storage).** Still strip `passwordHash`, `faydaIdHash`, `faydaIdEncrypted`, `createdById` and `deletedAt`. The capability `residentIdPhotos` becomes `true`.

**Uploaded files are not durable.** The server stores uploads on local disk, and Render's free tier wipes it on restart or redeploy. Photos, receipts and ID images can return `404` later. Every image must have a graceful "Image no longer available" state, and the demo needs fresh uploads (or a persistent storage fix from the backend lead).
