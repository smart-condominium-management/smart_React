# Condo Admin Endpoint Map & Source Conflict Report

> **Step 1 Deliverable (Updated with Appendix B & `probe-results.json`)** — Generated from reading:
> 1. `contract/api-samples.json` & Appendix B (real backend responses measured 11–12 Dec 2026 — Source #1)
> 2. `probe-results.json` (live route probe attached in Step 1 review — Source #1a)
> 3. `contract/openapi.json` & `contract/Smart_Condominium_API.postman_collection.json` (Source #2)
> 4. `contract/Smart_Condominium_API_Contract_v1.2.docx` (Contract v1.2 — Source #3)
> 5. `contract/Bete_Admin_UI_Light.pdf`, `contract/Bete_Admin_UI_Dark.pdf`, and Part B Design Decisions (Source #4)
> 6. `contract/dump-api-samples.mjs`
>
> **Base URL, Origin & File URL Rules (Contract 5.1, OpenAPI, Appendix B & Step 1 Review):**
> - API Origin (`VITE_API_ORIGIN`): `https://smart-backend-d003.onrender.com` (local proxy origin in dev)
> - API Base URL (`VITE_API_BASE_URL`): `https://smart-backend-d003.onrender.com/api/v1` (or `/api/v1` via Vite proxy)
> - Socket.IO: `VITE_API_ORIGIN`, path `/socket.io`
> - **File URLs (`photoUrl`, `receiptUrl`, etc.)**: arrive as relative paths that **already start with `/api/v1`** (e.g. `/api/v1/files/8235e29332d69e5f943326c56a299f5d.png`). Join them to the **API origin** (`VITE_API_ORIGIN + url`), **not** `VITE_API_BASE_URL` (which would duplicate `/api/v1`). Per Appendix C, `GET /files/:filename` requires the `Authorization` header (`requireAuth`) — always fetch files as a blob with the token, display via object URL, and revoke on unmount.
> - Standard Condo Admin headers: `Authorization: Bearer <accessToken>`, `X-Client-App: react-web`, `Content-Type: application/json`, `Accept-Language: EN` (English-only per Part B #17).

---

## Status Legend

- **Confirmed in `api-samples.json`**: Called against the live backend in `api-samples.json` and returned 2xx.
- **Exists on server**: Confirmed present on the live backend by `probe-results.json` (200, or 400/404 domain validation such as `"Resident not found"` / `"No file uploaded"` rather than `"Route not found"`).
- **Missing on server**: Confirmed absent on the live backend by `probe-results.json` or `api-samples.json` (`404 Route not found: ...`) or blocked for `CONDO_ADMIN` (`403 Requires one of roles: RESIDENT`).
- **Only in Contract / OpenAPI**: Defined in `openapi.json` (and Postman) and/or Contract v1.2, and not included in `api-samples.json` or `probe-results.json`.
- **Missing**: Needed by a Condo Admin screen/design flow, and absent from Contract, OpenAPI, `api-samples.json`, and `probe-results.json`.

---

## 1. Condo Admin Screens & Endpoints

### 1.1 Auth, Shell & Profile Menu
Screens: Login (`Bete_Admin_UI_*` p.1/p.2), Topbar & Profile Dropdown (`Change password`, `Sign out`, theme toggle; Part B #8, #9, #17, #18), Notification Bell.

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| Sign in | `POST /api/v1/auth/login` | Header: `X-Client-App: react-web`. Body: `{ phoneNumber, password }` | `accessToken`, `refreshToken`, `expiresIn`, `mustChangePassword`, `user: { id, fullName, roles, preferredLanguage, status, mustChangePassword, condo: { id, name, code }, unit }` | **Confirmed in `api-samples.json`** (200; ~20 s on cold start) |
| Current user | `GET /api/v1/auth/me` | Bearer token | `id`, `fullName`, `roles`, `preferredLanguage`, `status`, `mustChangePassword`, `condo: { id, name, code }`, `unit` | **Confirmed in `api-samples.json`** (200) |
| Refresh token | `POST /api/v1/auth/refresh` | Body: `{ refreshToken }` | `accessToken`, `refreshToken`, `expiresIn`, `mustChangePassword`, `user` (same shape as login) | **Exists on server** (`probe: 400 VALIDATION_ERROR` on empty body; also in OpenAPI & Contract 7.3) |
| Change password | `POST /api/v1/auth/change-password` | Body: `{ currentPassword, newPassword }` | Clears `mustChangePassword` (`200` per Contract 5.5/7.3; exact body unverified) | **Exists on server** (`probe: 400 VALIDATION_ERROR` on empty body; in Contract 7.3; missing from OpenAPI) |
| Sign out | `POST /api/v1/auth/logout` | Body: `{ refreshToken }` | `204 No Content` | **Only in Contract** (Section 7.3; not in `probe-results.json` or OpenAPI) |
| Upload file (shared helper) | `POST /api/v1/files/upload` | `multipart/form-data` image (JPEG/PNG, up to 5 MB) | `{ url }` (e.g. `/api/v1/files/abc123.jpg` per Contract 7.1) | **Exists on server** (`probe: 400 VALIDATION_ERROR "No file uploaded"`; missing from OpenAPI) |
| List notifications (bell) | `GET /api/v1/notifications` | Query: `?page=&unreadOnly=` | — | **Missing on server** (`api-samples.json` & `probe: 404 Route not found`. **Appendix B workaround:** bell badge = `stats.pendingPayments + pendingResidents + openClaims`, dropdown = `recentActivity` from `GET /admin/dashboard`) |
| Mark notification read | `PATCH /api/v1/notifications/:id/read` | Path: `id` | — | **Only in Contract** (Section 18.1; `GET /notifications` is 404 on server; missing from OpenAPI) |
| Mark all notifications read | `POST /api/v1/notifications/read-all` | None | — | **Only in Contract** (Section 18.1; `GET /notifications` is 404 on server; missing from OpenAPI) |
| Real-time socket | `WS /socket.io` | Origin: `VITE_API_ORIGIN`, `path: "/socket.io"`, `auth: { token }` | v1.2 events: `payment:updated`, `report:created`, `announcement:published`, `equb:winner_drawn`, `iddir:claim_approved` | **Only in Contract** (Section 12; not probed) |

---

### 1.2 Dashboard
Screen: Dashboard (`Bete_Admin_UI_*` p.2 Light / p.1 Dark; Part B #10, #11; no "Send reminder" button; no total-residents stat in API).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| Dashboard summary | `GET /api/v1/admin/dashboard` | None | `stats: { pendingPayments, pendingResidents, openClaims }`, `needsAttention: { claims[], reports[], equbs[] }`, `paymentsToApprove: []`, `recentActivity: [{ id, condoId, actorId, action, entityType, entityId, metadata, ipAddress, createdAt, actor: { fullName } }]` | **Confirmed in `api-samples.json`** (200; missing from OpenAPI/Postman) |
| Approve payment inline | `POST /api/v1/admin/payments/:id/approve` | Header: `X-Client-App: react-web`. Path: `id` | `{ id, status, referenceNumber, amount, method, createdAt, approvedAt, allocations: [{ chargeId, amount }], remainingBalance }` | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Reject payment inline | `POST /api/v1/admin/payments/:id/reject` | Header: `X-Client-App: react-web`. Path: `id`. Body: `{ reason }` | `200` (updated payment with `REJECTED`) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Announcement read-rate card | `GET /api/v1/announcements/:id/read-stats` | Path: `id` | `{ totalResidents, readCount, unreadCount, readPercentage }` (`totalResidents` counts ACTIVE residents) | **Exists on server** (Appendix C / second probe confirmed `GET /announcements/:id/read-stats`, not `/admin/announcements/...`; missing from OpenAPI) |
| Equb progress card | `GET /api/v1/admin/equbs` (discovered in probe) / `GET /api/v1/equbs/:id` | None | `GET /equbs` is 403 (`RESIDENT` only); `GET /admin/equbs` returns 200; `GET /equbs/:id` is 404 | **`GET /admin/equbs` Exists on server** (`probe: 200`); **`GET /equbs/:id` Missing on server** (`probe: 404`) |

---

### 1.3 Residents
Screen: Residents (`Bete_Admin_UI_*` p.4; Part B #3, #4, #5, #7: tabs `Pending`, `Active`, `Suspended`; note that temporary passwords must be changed at first login).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List residents | `GET /api/v1/admin/residents` | Contract 8.2 mentions `?status=&search=` (unconfirmed in OpenAPI/samples) | `{ data: [{ id, fullName, phoneNumber, email, passwordHash, mustChangePassword, roles, status, preferredLanguage, condoId, unitId, faydaIdHash, faydaIdEncrypted, frontIdUrl, backIdUrl, verifiedAt, verifiedById, profilePhoto, createdById, lastLoginAt, createdAt, updatedAt, deletedAt, unit: { id, condoId, blockId, floorNo, unitNo, createdAt, updatedAt, block: { id, condoId, name, floors, createdAt, updatedAt } } \| null }], meta: { page, limit, total, totalPages } }` — **Note (Appendix B):** includes `CONDO_ADMIN` user rows (filter to `roles.includes('RESIDENT')`) and leaks sensitive fields (`passwordHash`, `faydaIdHash`, `faydaIdEncrypted`) which Zod must strip at boundary | **Confirmed in `api-samples.json`** (200) |
| Verify / reject resident | `POST /api/v1/admin/residents/:id/verify` | Path: `id`. Body: `{ decision: "VERIFY" \| "REJECT", reason? }` (`reason` required 1–500 chars on `REJECT`; works only while `PENDING_ACTIVATION`, else `409 INVALID_STATE`) | Updated user (`200`; `REJECT` sets `SUSPENDED` and audits reason) | **Exists on server** (`probe: 404 "Resident not found"`; in Contract 7.1/8.2; missing from OpenAPI) |
| Reject resident *(legacy route — do not use)* | `POST /api/v1/admin/residents/:id/reject` | Path: `id`. Takes **no body** (sets `SUSPENDED` without reason) | `200` (no schema in OpenAPI) | **Exists on server** (do not use per Appendix C update #2; use `/verify` with `REJECT` + `reason`) |
| Suspend resident | `POST /api/v1/admin/residents/:id/suspend` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 8.2) |
| Update resident | `PATCH /api/v1/admin/residents/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 8.2) |
| Create resident (committee) | `POST /api/v1/admin/residents` | Body: unspecified in Contract 7.2/8.2 | Created user + one-time temporary password | **Only in Contract** (Section 7.2, 8.2; not in `probe-results.json` or OpenAPI; gated by capability flag) |
| Send individual reminder | `POST /api/v1/admin/residents/:id/remind` | Path: `id`. Body: `{ message }` (1..500 chars) | `200` | **Only in Contract / OpenAPI** (not in `probe-results.json`; note Part B #10 rejected broadcast reminder) |
| View ID front/back photos | `GET /api/v1/files/...` (short-lived private link per Contract 8.2) | `frontIdUrl`, `backIdUrl` (relative `/api/v1/files/...` joined to `VITE_API_ORIGIN`) | Image bytes | **Unverified / Missing signed-link endpoint** (no private-link endpoint in OpenAPI or `probe-results.json`; gated by capability flag) |

---

### 1.4 Payments
Screen: Payments (`Bete_Admin_UI_*` p.3; Part B #1, #2, #3, #5: optional `receiptUrl`, show allocations after approval, empty reject reason dropdown + `"Other"` free text).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List payments | `GET /api/v1/admin/payments` | Query: `?status=PENDING\|APPROVED\|REJECTED`, `?page=&limit=` | `{ data: [...], meta: { page, limit, total, totalPages } }` — Appendix C: includes `payer: { fullName, unit: { unitNo } }` (no block/floor), `referenceNumber`, `amount`, `method`, `status`, `createdAt`, optional `receiptUrl` | **Confirmed in `api-samples.json`** (200; `data` empty in sample, item fields learned from Appendix C) |
| Approve payment | `POST /api/v1/admin/payments/:id/approve` | Header: `X-Client-App: react-web`. Path: `id` | `{ id, status, referenceNumber, amount, method, createdAt, approvedAt, allocations: [{ chargeId, amount }], remainingBalance }` | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Reject payment | `POST /api/v1/admin/payments/:id/reject` | Header: `X-Client-App: react-web`. Path: `id`. Body: `{ reason }` (1..200 chars) | `200` (Contract 5.5/9.2: updated payment with status `REJECTED`) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Record cash payment | `POST /api/v1/admin/payments/cash` | Header: `X-Client-App: react-web`. Body: `{ userId, amount }` | `201` — Appendix C: creates payment already `APPROVED` (`CASH-<timestamp>`); does **not** allocate to charges or change resident balance | **Only in Contract / OpenAPI** (not in `probe-results.json`) |

---

### 1.5 Equb
Screen: Equb (`Bete_Admin_UI_*` p.8).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List Equbs (admin) | `GET /api/v1/admin/equbs` | *(Discovered by probe; params unknown)* | Returned `200` in probe (item shape not captured in `probe-results.json`) | **Exists on server** (`probe: 200`; **undocumented** in Contract & OpenAPI; replaces `GET /equbs` which returned `403 RESIDENT` only) |
| List Equbs (resident path) | `GET /api/v1/equbs` | Query: `?status=OPEN\|ACTIVE\|COMPLETED` | — | **Missing / Blocked for `CONDO_ADMIN` on server** (`api-samples.json: 403 "Requires one of roles: RESIDENT"`; missing from OpenAPI) |
| Create Equb | `POST /api/v1/equbs` | Body: `{ name, originalLang, contributionAmount, cycleDays, maxMembers, description? }` | `{ id, name, status, contributionAmount, cycleDays, maxMembers, currentRound, memberCount }` | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Approve Equb join request | `POST /api/v1/admin/equbs/:id/members/:memberId/approve` | Path: `id`, `memberId` | Updated member | **Exists on server** (`probe: 404 "Member not found"`; in Contract 13.3; missing from OpenAPI) |
| Draw round winner | `POST /api/v1/admin/equbs/:id/draw` | Path: `id` | `{ roundNo, winnerId, winnerName, payoutAmount, message }` | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Get Equb details & members | `GET /api/v1/equbs/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 13.3) |
| List Equb join requests | `GET /api/v1/equbs/:id/join-requests` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 13.3) |
| Get Equb rounds | `GET /api/v1/equbs/:id/rounds` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 13.3/A-16) |
| Start Equb | `POST /api/v1/equbs/:id/start` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 13.3/A-16) |
| Cancel Equb | `POST /api/v1/equbs/:id/cancel` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 13.3/A-16) |
| Mark Equb payout paid | `POST /api/v1/disbursements/:id/mark-paid` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 13.3/A-16) |

---

### 1.6 Iddir & Claims
Screen: Iddir & claims (`Bete_Admin_UI_*` p.9).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List Iddirs (admin) | `GET /api/v1/admin/iddirs` | *(Discovered by probe; params unknown)* | Returned `200` in probe (item shape not captured in `probe-results.json`) | **Exists on server** (`probe: 200`; **undocumented** in Contract & OpenAPI; replaces `GET /iddirs` which returned `403 RESIDENT` only) |
| List Iddirs (resident path) | `GET /api/v1/iddirs` | None | — | **Missing / Blocked for `CONDO_ADMIN` on server** (`api-samples.json: 403 "Requires one of roles: RESIDENT"`; missing from OpenAPI) |
| Create Iddir | `POST /api/v1/iddirs` | Body: `{ name, monthlyContribution, description?, leaderId? }` | `201` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Approve Iddir member | `POST /api/v1/admin/iddirs/:id/members/:memberId/approve` | Path: `id`, `memberId` | Updated member | **Exists on server** (`probe: 404 "Member not found"`; in Contract 14.2; missing from OpenAPI) |
| Generate monthly dues | `POST /api/v1/admin/iddirs/:id/generate-dues` | Path: `id`. Body: `{ period }` (`"YYYY-MM"`) | Created / skipped counts | **Exists on server** (`probe: 404 "Iddir not found"`; in Contract 14.2; missing from OpenAPI) |
| List Iddir claims | `GET /api/v1/admin/iddirs/:id/claims` | Path: `id` | Paginated claims (probe returned `200` with placeholder UUID; item shape unverified) | **Exists on server** (`probe: 200`; also in OpenAPI & Contract 14.2) |
| Approve Iddir claim | `POST /api/v1/admin/iddirs/:id/claims/:claimId/approve` | Path: `id`, `claimId`. Body: `{ amountApproved, adminNote? }` | `200` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Reject Iddir claim | `POST /api/v1/admin/iddirs/:id/claims/:claimId/reject` | Path: `id`, `claimId` | — | **Missing on server** (`probe: 404 "Route not found"`; absent from Contract & OpenAPI; needed by UI p.9) |
| Mark claim disbursement paid | `POST /api/v1/disbursements/:id/mark-paid` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 14.2/A-16) |

---

### 1.7 Announcements (Smart Publish)
Screen: Announcements (`Bete_Admin_UI_*` p.5; Part B correction: Smart publish has no editable translation boxes).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List announcements | `GET /api/v1/announcements` | Header: `Accept-Language: AM \| OM \| EN` | **Plain array**: `[{ id, type, isPinned, originalLang, title, body, language, fallbackUsed, availableLanguages, summary: string[] (3 items), aiStatus, publishedAt, createdAt }]` (note: server AI is in mock mode `[MOCK EN]`) | **Confirmed in `api-samples.json`** (200) |
| Preview AI translations | `POST /api/v1/announcements/preview` | Header: `X-Client-App: react-web`. Body: `{ type, originalLang, title, body, isPinned?, expiresAt? }` | `{ preview, originalLang, titleAm, titleOm, titleEn, bodyAm, bodyOm, bodyEn, summaryAm: string[] (3), summaryOm: string[] (3), summaryEn: string[] (3), aiStatus }` (note: server AI is in mock mode `[MOCK AM]`/`[MOCK OM]`) | **Confirmed in `api-samples.json`** (200) |
| Publish announcement | `POST /api/v1/announcements` | Header: `X-Client-App: react-web`. Body: `{ type, originalLang, title, body, isPinned?, expiresAt? }` | Single announcement object (`201`, same item shape as `GET /announcements`) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Get single announcement (admin) | `GET /api/v1/admin/announcements/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`) |
| Read stats per announcement | `GET /api/v1/announcements/:id/read-stats` | Path: `id` | `{ totalResidents, readCount, unreadCount, readPercentage }` (`totalResidents` counts ACTIVE residents) | **Exists on server** (confirmed in Appendix C / second probe; `/admin/announcements/:id/read-stats` was wrong path; missing from OpenAPI) |

---

### 1.8 Maintenance
Screen: Maintenance requests (`Bete_Admin_UI_*` p.6).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List reports | `GET /api/v1/admin/reports` | Header: `X-Client-App: react-web`. Query: `?status=&category=` | `{ data: [{ id, condoId, reporterId, unitId, title, description, photoUrl, originalLang, category, priority, status, assignedToId, resolutionNotes, resolvedAt, aiStatus, aiCategory, aiPriority, aiConfidence, aiReason, createdAt, updatedAt, deletedAt, reporter: { fullName, phoneNumber } }], meta: { page, limit, total, totalPages } }` — `photoUrl` starts with `/api/v1`; `unitId` is `null` in sample | **Confirmed in `api-samples.json`** (200) |
| Get report detail & thread | `GET /api/v1/admin/reports/:id` | Header: `X-Client-App: react-web`. Path: `id` | Same report object + `responses: []` (item shape unknown) | **Confirmed in `api-samples.json`** (200) |
| Update report status / priority / notes | `PATCH /api/v1/admin/reports/:id` | Header: `X-Client-App: react-web`. Path: `id`. Body: `{ status, resolutionNotes?, assignedToId?, priority? }` | Updated report object (`200`) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Assign report | `POST /api/v1/admin/reports/:id/assign` | Header: `X-Client-App: react-web`. Path: `id`. Body: `{ assignedToId, priority? }` | `200` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| List staff for assignment | `GET /api/v1/admin/staff` | None | — | **Missing on server** (`probe: 404 "Route not found"`; blocks staff picker in assign UI) |
| Reply to report thread | `POST /api/v1/reports/:id/responses` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 11/A-16) |

---

### 1.9 Community (Lost & Found, Free Rooms, Local Offers)
Screen: Community (`Bete_Admin_UI_*` p.10; Part B #12: no Admin "Add item" for lost & found; Part B #14: no AI preview for promotions).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List lost & found items | `GET /api/v1/lost-found` | Contract 16 notes `?type=&status=&lang=` | **Plain array**: `[{ id, condoId, type, reporterId, category, originalLang, titleAm, titleOm, titleEn, descriptionAm, descriptionOm, descriptionEn, photoUrl, location, dateLostFound, status, claimedById, claimVerified, verifiedById, createdAt, updatedAt, deletedAt, reporter: { fullName } }]` | **Confirmed in `api-samples.json`** (200) |
| Update lost & found status | `PATCH /api/v1/lost-found/:id` | Path: `id`. Body: `{ status }` (`OPEN \| MATCHED \| CLAIMED \| ARCHIVED`) | `200` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Verify lost & found claim | `POST /api/v1/lost-found/:id/verify` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 16/A-16) |
| List room listings | `GET /api/v1/rooms` | Contract 15 notes `?status=&model=&lang=` | **Plain array** (`[]` in `api-samples.json`; item fields unverified) | **Confirmed in `api-samples.json`** (200) |
| Add room listing (`Add room` button) | `POST /api/v1/rooms` | Body: `{ model, price, originalLang, title, contactPhone, description?, blockName?, floorNo? }` | `201` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Update room status | `PATCH /api/v1/rooms/:id` | Path: `id`. Body: `{ status }` (`AVAILABLE \| RESERVED \| RENTED \| WITHDRAWN`) | `200` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| List active public offers | `GET /api/v1/public/promotions` | Contract 17.2 notes `?lang=&category=&page=` | **Plain array** (`[]` in `api-samples.json`; only `ACTIVE` promotions) | **Confirmed in `api-samples.json`** (200) |
| List condo promotions (awaiting review) | `GET /api/v1/admin/promotions` | None | — | **Missing on server** (`probe: 404 "Route not found"`; absent from Contract & OpenAPI) |
| Submit condo promotion | `POST /api/v1/admin/promotions` | Body: business + promotion details (`scope: "CONDO"`) | Created promotion | **Only in Contract** (Section 17.2; not in `probe-results.json` or OpenAPI; see Conflict #14) |

---

### 1.10 Blocks & Units (and Own Condo Settings / Audit)
Screen: Blocks & units (`Bete_Admin_UI_*` p.11; Part B #13: "Who lives in this unit" & residents per block deferred; Part B correction: no Audit log in Condo Admin sidebar).

| Action | Method & Path | Request Body / Params | Response Fields | Status |
|---|---|---|---|---|
| List blocks | `GET /api/v1/admin/blocks` | None | `{ data: [{ id, condoId, name, floors, createdAt, updatedAt, _count: { units } }], meta: { page, limit, total, totalPages } }` | **Confirmed in `api-samples.json`** (200) |
| Create block | `POST /api/v1/admin/blocks` | Body: `{ name, floors? }` | `201` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Update block | `PATCH /api/v1/admin/blocks/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 8.2) |
| Delete block | `DELETE /api/v1/admin/blocks/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 8.2) |
| List units | `GET /api/v1/admin/units` | Contract 8.2 notes filter by block | `{ data: [{ id, condoId, blockId, floorNo, unitNo, createdAt, updatedAt, block: { name } }], meta: { page, limit, total, totalPages } }` | **Confirmed in `api-samples.json`** (200) |
| Create unit | `POST /api/v1/admin/units` | Body: `{ blockId, floorNo, unitNo }` | `201` (no schema in OpenAPI) | **Only in Contract / OpenAPI** (not in `probe-results.json`) |
| Update unit | `PATCH /api/v1/admin/units/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 8.2) |
| Delete unit | `DELETE /api/v1/admin/units/:id` | Path: `id` | — | **Missing on server** (`probe: 404 "Route not found"`; only in Contract 8.2) |
| Read / update own condo | `GET / PATCH /api/v1/admin/condo` | None / body | — | **Missing on server** (`probe: 404 "Route not found"` for `GET /admin/condo`; only in Contract 8.2) |
| Condo admin audit log | `GET /api/v1/admin/audit-logs` | None | — | **Missing on server** (`probe: 404 "Route not found"`; Contract 18.2 / A-16) |

---

### 1.11 Out-of-Scope Placeholder (`src/features/super/`)
Per Part A Rule 8, Super Admin screens (`/super/condos`, `/super/promotions`, `/super/revenue`, `/super/audit-log`, `/super/dashboard`) are **out of scope** and will only have an empty placeholder route guard in `src/features/super/`.

---

## 2. All Conflicts Between Sources

### Conflict 1 — List response wrapper (`{ data, meta }` vs plain array)
- **Sources:** Contract v1.2 (Section 5.4, 10.2) vs `openapi.json` vs `api-samples.json` / Appendix B.
- **Details:**
  - Contract 5.4 states list endpoints accept `?page=1&limit=20` and return `{ data: [...], meta: { page, limit, total, totalPages } }`.
  - In `api-samples.json`: `GET /admin/payments`, `GET /admin/residents`, `GET /admin/blocks`, `GET /admin/units`, and `GET /admin/reports` return `{ data, meta }`.
  - In `api-samples.json`: `GET /announcements`, `GET /rooms`, `GET /lost-found`, and `GET /public/promotions` return **plain JSON arrays** `[...]` with no pagination metadata.
  - In `openapi.json`: `GET /api/v1/admin/reports` declares a **plain array** schema, contradicting `api-samples.json` (`{ data, meta }`). Contract 10.2 says `GET /announcements` is `"Paginated, newest first"`, contradicting both `api-samples.json` and `openapi.json` (plain array).
- **Owner:** Backend lead (align OpenAPI/Contract/list envelopes); React Web handles both via `unwrapList()`.

### Conflict 2 — Backend AI is in mock mode (`[MOCK EN]`, `[MOCK AM]`, `[MOCK OM]`)
- **Sources:** `api-samples.json` & Appendix B vs Contract v1.2 (Section 4, 10) & `Bete_Admin_UI_*` p.5.
- **Details:** `GET /announcements` and `POST /announcements/preview` return mock-prefixed translations (`"[MOCK EN] ..."`, `"[MOCK AM] ..."`, `"[MOCK OM] ..."`) and placeholder summaries (`"Summary point 1: ..."`). Per Appendix B, the UI must render returned text verbatim without stripping prefixes; the backend must switch `AI_MODE=live` before demo.
- **Owner:** Backend lead.

### Conflict 3 — Cold-start latency (~20 s on first request after idle)
- **Sources:** `api-samples.json` (`POST /auth/login` took `19,812 ms`; subsequent calls took `136–639 ms`) & Appendix B vs typical interactive UI expectations.
- **Details:** Render free-tier hosting sleeps when idle; first request takes ~20 s. Client must use a 60 s timeout and show `"Waking up the server…"` if a request takes > 4 s (Step 4).
- **Owner:** Backend lead (hosting) / React Web (UX handling).

### Conflict 4 — `GET /admin/residents` leaks `passwordHash`, Fayda fields, and includes `CONDO_ADMIN` rows
- **Sources:** `api-samples.json` & Appendix B vs Contract v1.2 (Sections 7.1, 8.2).
- **Details:**
  - Contract 7.1 says Fayda is never returned again and 8.2 says Fayda numbers are masked (last 4 digits) in lists.
  - Real response in `api-samples.json` returns raw database columns: `passwordHash`, `faydaIdHash`, `faydaIdEncrypted`, `frontIdUrl`, `backIdUrl`, `createdById`, `deletedAt`.
  - Real response also includes `CONDO_ADMIN` user rows (`roles: ["CONDO_ADMIN"]`, `unit: null`) alongside `RESIDENT` rows.
  - Per Appendix B, Zod schemas must whitelist only needed UI fields and strip the leaked fields at the API boundary, and the Residents table must filter to rows whose `roles` include `RESIDENT`.
- **Owner:** Backend lead (security fix to strip sensitive columns and filter roles).

### Conflict 5 — `POST /announcements/preview` request & response shape + 3 summary bullets
- **Sources:** Contract v1.2 (Section 10.2, 10.3) vs `openapi.json` vs `api-samples.json`.
- **Details:**
  - Request: Contract 10.2 example sends `"priority": "URGENT"` and omits `isPinned`/`expiresAt`; `openapi.json` has `isPinned` and `expiresAt` and **no `priority`**.
  - Response: Contract 10.2 specifies nested `{ aiStatus, translations: { AM: {title,body}, OM, EN }, summaries: { AM: [2], OM: [2], EN: [2] } }`. Actual backend (`api-samples.json`) returns flat fields `{ preview: true, originalLang, titleAm, titleOm, titleEn, bodyAm, bodyOm, bodyEn, summaryAm, summaryOm, summaryEn, aiStatus }`.
  - Bullet count: Contract 10.2/10.3 says **2** summary bullets; `api-samples.json` returns **3** bullets in both `GET /announcements` (`summary`) and `POST /announcements/preview` (`summaryAm/Om/En`).
- **Owner:** Backend lead (update Contract/OpenAPI) & React Web (follow `api-samples.json`).

### Conflict 6 — Announcement publish path, editable translations & missing read-stats
- **Sources:** Contract v1.2 (Section 10.1 vs 10.2) vs `openapi.json` vs `api-samples.json` / `probe-results.json` vs `Bete_Admin_UI_*` p.2, p.5.
- **Details:**
  - Contract 10.1 mentions `POST /admin/announcements` saving edited translations; Contract 10.2 & `openapi.json` use `POST /api/v1/announcements` (re-translates on publish; no editable translation boxes per Part B).
  - `GET /admin/announcements/:id` returned `404 Route not found` in `probe-results.json`. Earlier `404` on `/admin/announcements/:id/read-stats` was due to probing the wrong path: Appendix C / second probe confirmed **`GET /api/v1/announcements/:id/read-stats` exists on the server** (though absent from `openapi.json`).
- **Owner:** Backend lead.

### Conflict 7 — Notifications endpoints return 404 on server
- **Sources:** Contract v1.2 (Section 18.1) & `Bete_Admin_UI_*` bell vs `openapi.json` vs `api-samples.json` / `probe-results.json`.
- **Details:** `GET /notifications` returned `404 Route not found` in both `api-samples.json` and `probe-results.json`; notifications routes are absent from `openapi.json`. Appendix B specifies using `GET /admin/dashboard` `stats` for the bell badge and `recentActivity` for the dropdown while gating `notifications` capability to `false`.
- **Owner:** Backend lead.

### Conflict 8 — Equb & Iddir paths (`GET /equbs` & `GET /iddirs` 403 vs `GET /admin/equbs` & `GET /admin/iddirs` 200) and missing lifecycle endpoints
- **Sources:** Contract v1.2 (Sections 13.2, 13.3, 14.2, A-12, A-16) vs `openapi.json` vs `api-samples.json` vs `probe-results.json` vs `Bete_Admin_UI_*` p.8, p.9.
- **Details:**
  - `GET /equbs` and `GET /iddirs` returned `403 FORBIDDEN ("Requires one of roles: RESIDENT")` in `api-samples.json`, whereas `probe-results.json` discovered undocumented **`GET /admin/equbs` (200)** and **`GET /admin/iddirs` (200)** that exist on the server.
  - `probe-results.json` confirmed these Equb/Iddir endpoints are **Missing on server** (`404 Route not found`): `GET /equbs/:id`, `GET /equbs/:id/join-requests`, `GET /equbs/:id/rounds`, `POST /equbs/:id/start`, `POST /equbs/:id/cancel`, `POST /disbursements/:id/mark-paid`, and `POST /admin/iddirs/:id/claims/:id/reject` (UI p.9 has Reject button & Rejected tab).
  - `probe-results.json` confirmed these **Exist on server**: `GET /admin/iddirs/:id/claims` (200), `POST /admin/equbs/:id/members/:id/approve` (404 Member not found), `POST /admin/iddirs/:id/members/:id/approve` (404 Member not found), `POST /admin/iddirs/:id/generate-dues` (404 Iddir not found).
  - Contract 13.2 says any resident can create an Equb; `openapi.json` & A-12 say `CONDO_ADMIN` only.
- **Owner:** Backend lead.

### Conflict 9 — `GET /admin/dashboard` missing from OpenAPI & missing total-residents count
- **Sources:** `api-samples.json` & Contract v1.2 (Section 8.2) vs `openapi.json` vs `Bete_Admin_UI_*` p.2.
- **Details:** `GET /admin/dashboard` works (200) in `api-samples.json` and is in Contract 8.2, but is absent from `openapi.json` and Postman. Its `stats` object has `{ pendingPayments, pendingResidents, openClaims }` and omits the total residents count shown in the UI design (`Residents 1,240`).
- **Owner:** Backend lead.

### Conflict 10 — Residents actions & OpenAPI mismatch
- **Sources:** Contract v1.2 (Sections 7.1, 7.2, 8.2) vs `openapi.json` vs `probe-results.json`.
- **Details:**
  - `POST /admin/residents/:id/verify` (`Exists on server` per probe) is in Contract 7.1/8.2 but missing from `openapi.json`.
  - `POST /admin/residents/:id/reject` (`Exists on server` per probe) is in `openapi.json` with **no request body**, whereas Part B #5 / UI require a rejection reason.
  - `POST /admin/residents/:id/suspend` and `PATCH /admin/residents/:id` (Contract 8.2) are **Missing on server** (`404 Route not found` in probe) and missing from `openapi.json`.
  - `POST /admin/residents` (create resident, Contract 7.2/8.2) has no schema in `openapi.json` or Contract and was not probed.
  - ID photo retrieval (short-lived private link in Contract 8.2) has no documented endpoint.
- **Owner:** Backend lead.

### Conflict 11 — Maintenance reports schema, missing staff list & missing reply endpoint
- **Sources:** `api-samples.json` vs `openapi.json` vs `probe-results.json` vs Contract v1.2 (Section 11, A-16) vs `Bete_Admin_UI_*` p.6.
- **Details:**
  - `api-samples.json` `GET /admin/reports` returns `{ data, meta }` and extra fields (`condoId`, `reporterId`, `unitId: null`, `assignedToId`, `resolutionNotes`, `resolvedAt`, `deletedAt`, `reporter: { fullName, phoneNumber }`) absent from `openapi.json`.
  - `GET /admin/reports/:id` returns `responses: []` (no schema in `openapi.json`).
  - `POST /reports/:id/responses` (Contract 11, A-16) and `GET /admin/staff` (needed to populate assignee picker) are both **Missing on server** (`404 Route not found` in probe).
  - Contract 11 example uses `"aiStatus": "DONE"`, invalid per Section 19 (`AiStatus`: `PENDING | OK | FALLBACK`); `api-samples.json` returns `"aiStatus": "OK"`.
- **Owner:** Backend lead.

### Conflict 12 — Lost & Found trilingual format & missing verify endpoint
- **Sources:** Contract v1.2 (Sections 5.3, 16, A-16) vs `api-samples.json` vs `probe-results.json` vs `openapi.json`.
- **Details:**
  - `GET /lost-found` in `api-samples.json` returns raw columns (`titleAm/Om/En`, `descriptionAm/Om/En`) instead of the resolved `{ title, description, language, fallbackUsed, availableLanguages }` shape from Contract 5.3.
  - `POST /lost-found/:id/verify` (Contract 16, A-16) is **Missing on server** (`404 Route not found` in probe) and absent from `openapi.json`.
- **Owner:** Backend lead.

### Conflict 13 — Promotions for Condo Admin
- **Sources:** Contract v1.2 (Section 17.2) vs `openapi.json` vs `probe-results.json` vs `Bete_Admin_UI_*` p.10 vs Part A Rule 6.
- **Details:**
  - `GET /admin/promotions` is **Missing on server** (`404 Route not found` in probe) and absent from Contract and OpenAPI, leaving no way to list `"Awaiting review"` condo promotions (`GET /public/promotions` returns `ACTIVE` only).
  - `POST /admin/promotions` (Contract 17.2) is missing from `openapi.json` (`openapi.json` only has `POST /public/promotions` with optional `condoId`, which conflicts with Part A Rule 6).
- **Owner:** Backend lead.

### Conflict 14 — Blocks, Units, Condo settings & Audit log gaps
- **Sources:** Contract v1.2 (Sections 8.2, 18.2) vs `openapi.json` vs `api-samples.json` vs `probe-results.json`.
- **Details:**
  - `GET /admin/condo`, `GET /admin/audit-logs`, `PATCH /admin/blocks/:id`, `DELETE /admin/blocks/:id`, `PATCH /admin/units/:id`, and `DELETE /admin/units/:id` are all **Missing on server** (`404 Route not found` in probe) and missing from `openapi.json`.
  - `GET /admin/blocks` in `api-samples.json` includes `_count: { units }`, undocumented in Contract 8.2 and `openapi.json`.
- **Owner:** Backend lead.

### Conflict 15 — Auth endpoints missing from OpenAPI
- **Sources:** Contract v1.2 (Section 7.3) vs `openapi.json` vs `probe-results.json` vs `api-samples.json`.
- **Details:**
  - `POST /auth/change-password` (`Exists on server` per probe) and `POST /auth/logout` are in Contract 7.3 but missing from `openapi.json`.
  - `POST /auth/login` and `GET /auth/me` in `api-samples.json` include `user.status` (matching `openapi.json`), which Contract 7.3's example omitted.
- **Owner:** Backend lead.

### Conflict 16 — Real-time Socket.IO event names (A-14)
- **Sources:** Contract v1.2 (Sections 12.2–12.4, 22.1, A-14).
- **Details:** Contract A-14 states v1.2 emits `payment:updated` instead of `payment:created`, and does not emit `resident:pending`, Equb/Iddir join events, room, lost-and-found, chat, or promotion events, contradicting Sections 12.2, 12.4, and 22.1.
- **Owner:** Backend lead & React/Flutter leads.

### Conflict 17 — Relative file URLs vs OpenAPI `format: "uri"` & undocumented `/files/upload`
- **Sources:** `api-samples.json`, `probe-results.json`, Contract v1.2 (Sections 7.1, 9.2) vs `openapi.json`.
- **Details:**
  - `photoUrl` in `api-samples.json` (`"/api/v1/files/8235e29332d69e5f943326c56a299f5d.png"`) and `receiptUrl` examples in Contract 9.2 are relative paths already prefixed with `/api/v1` (must be joined to `VITE_API_ORIGIN`, not `VITE_API_BASE_URL`).
  - `openapi.json` marks `receiptUrl` with `"format": "uri"` (which may reject relative paths if Zod validates strict URIs), and `POST /files/upload` (`Exists on server` per probe: `400 "No file uploaded"`) is absent from `openapi.json`.
- **Owner:** Backend lead.
