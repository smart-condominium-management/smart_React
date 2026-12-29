# Backend Sync Report (Step 12)

- **Frontend baseline:** `src/shared/capabilities.ts` and `src/` API layer (Milestone 1 + Milestone 2 screens synced up to `e76dca7` + `ae060a6` Equb/Iddir routes)
- **`backend-reference` pulled:** `e76dca7..a0b178d` (`main`, commit `a0b178d` on 25 Dec 2026)
- **Deployed probe:** Updated `probe-results.json` (40 routes probed on deployed server, provided 28 Dec 2026). **Rule applied:** flags were enabled (`true`) **only** where both `backend-reference` code and `probe-results.json` confirm `EXISTS`; routes still `MISSING` (`404`) or absent remain `false`.
- **Code changes made:** Updated capability flags only in `src/shared/capabilities.ts` (`notifications`, `lostFoundVerify`, `lostFoundDetail`, `residentResetPassword`, `condoChat` set to `true`; all 18 missing capabilities kept `false`). No UI or other code changes.

---

## Table 1 — Full Route Comparison (`backend-reference/apps/api/src` vs `CAPABILITIES` & Frontend API Layer)

> Mounted in `backend-reference/apps/api/src/app.ts` under `/api/v1` (plus `GET /api/v1/health`).

| Method & Full Path | Router / Source | Auth & Middleware | Frontend API Layer | Capability Flag (`CAPABILITIES`) | Sync & Deployed Status |
|---|---|---|---|---|---|
| `GET /api/v1/health` | `app.ts` | Public | _(unused)_ | — | Synced (no UI needed) |
| `POST /api/v1/auth/register` | `auth.routes.ts` | Public, `validate(RegisterBodySchema)` | _(Resident only)_ | — | Out of Condo Admin scope |
| `POST /api/v1/auth/login` | `auth.routes.ts` | Public, `validate(LoginBodySchema)` | `authService.ts` | — | Synced & deployed (`200`) |
| `POST /api/v1/auth/refresh` | `auth.routes.ts` | Public, `validate(RefreshBodySchema)` | `client.ts` (`refreshSessionSingleFlight`) | — | Synced & deployed |
| `POST /api/v1/auth/logout` | `auth.routes.ts` | Public, `validate(LogoutBodySchema)` | `authService.ts` | — | Synced |
| `GET /api/v1/auth/me` | `auth.routes.ts` | `requireAuth` | `authService.ts` | — | Synced & deployed (`200`) |
| `POST /api/v1/auth/change-password` | `auth.routes.ts` | `requireAuth`, `validate(ChangePasswordBodySchema)` | `authService.ts` | — | Synced & deployed |
| `POST /api/v1/admin/residents/:id/verify` | `resident.routes.ts` | `requireAuth`, `CONDO_ADMIN`, `tenantScope`, `validate(VerifyResidentBodySchema)` | `residentsQuery.ts` | `residentsVerify: true` | Synced & deployed |
| `GET /api/v1/admin/residents` | `condo.routes.ts` (`adminPropertyRouter`) | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | `residentsQuery.ts`, `paymentsQuery.ts`, `iddirQuery.ts` | `residentsList: true` | Synced & deployed (`200`) |
| `POST /api/v1/admin/residents/:id/reject` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | _(not called; `/verify` used per Part B / Update 2)_ | — | Synced (legacy route intentionally unused) |
| `POST /api/v1/admin/residents/:id/remind` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | _(rejected in Part B #10)_ | — | Out of UI scope (Part B #10) |
| `POST /api/v1/admin/residents/:id/reset-password` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | _(UI wiring pending)_ | `residentResetPassword: true` | **New & deployed (`probe: 404 Resident not found — EXISTS`)** |
| `GET /api/v1/admin/blocks` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | `blocksUnitsQuery.ts` | `blocksList: true` | Synced & deployed |
| `POST /api/v1/admin/blocks` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope`, `validate(CreateBlockBodySchema)` | `blocksUnitsQuery.ts` | `blocksCreate: true` | Synced & deployed |
| `GET /api/v1/admin/units` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | `blocksUnitsQuery.ts` | `unitsList: true` | Synced & deployed |
| `POST /api/v1/admin/units` | `condo.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope`, `validate(CreateUnitBodySchema)` | `blocksUnitsQuery.ts` | `unitsCreate: true` | Synced & deployed |
| `GET /api/v1/admin/dashboard` | `dashboard.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `dashboardQuery.ts` | `dashboard: true` | Synced & deployed (added `requireClientApp`) |
| `POST /api/v1/admin/dashboard/reset-demo` | `dashboard.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | _(explicitly forbidden in client)_ | — | Synced (`1b22645`; never call from UI/scripts) |
| `GET /api/v1/admin/payments` | `finance.routes.ts` (`adminFinanceRouter`) | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `paymentsQuery.ts` | `paymentsList: true` | Synced & deployed |
| `POST /api/v1/admin/payments/:id/approve` | `finance.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `paymentsQuery.ts` | `paymentsApprove: true` | Synced & deployed |
| `POST /api/v1/admin/payments/:id/reject` | `finance.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope`, `validate` | `paymentsQuery.ts` | `paymentsReject: true` | Synced & deployed |
| `POST /api/v1/admin/payments/cash` | `finance.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `paymentsQuery.ts` | `paymentsCash: true` | Synced & deployed |
| `GET /api/v1/residents/me/balance` | `finance.routes.ts` (`residentFinanceRouter`) | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Out of Condo Admin scope |
| `GET /api/v1/payments/me` | `finance.routes.ts` | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Out of Condo Admin scope |
| `POST /api/v1/payments` | `finance.routes.ts` | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope`, `validate` | _(Resident only)_ | — | Out of Condo Admin scope |
| `GET /api/v1/admin/reports` | `report.routes.ts` (`adminReportRouter`) | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `maintenanceQuery.ts` | `reportsList: true` | **Changed schema (`a0b178d`: adds `aiSuggestion`)**; deployed route (field unprobed) |
| `GET /api/v1/admin/reports/:id` | `report.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `maintenanceQuery.ts` | `reportsDetail: true` | **Changed schema (`a0b178d`: adds `aiSuggestion`)**; deployed route (field unprobed) |
| `POST /api/v1/admin/reports/:id/assign` | `report.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `maintenanceQuery.ts` | `reportsAssign: true` | Synced & deployed |
| `PATCH /api/v1/admin/reports/:id` | `report.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope`, `validate` | `maintenanceQuery.ts` | `reportsUpdate: true` | Synced & deployed |
| `GET /api/v1/reports/me` | `report.routes.ts` (`residentReportRouter`) | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Out of Condo Admin scope |
| `POST /api/v1/reports` | `report.routes.ts` | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope`, `uploadSingle`, `validate` | _(Resident only)_ | — | Out of Condo Admin scope (changed: `unitId?`, lowercase `originalLang`) |
| `GET /api/v1/announcements` | `announcement.routes.ts` | `requireAuth`, `tenantScope` | `announcementsQuery.ts` | — | Synced & deployed |
| `POST /api/v1/announcements/preview` | `announcement.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope`, `validate` | `announcementsQuery.ts` | `announcementsPreview: true` | Synced & deployed (added Zod preprocessor) |
| `POST /api/v1/announcements` | `announcement.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope`, `validate` | `announcementsQuery.ts` | `announcementsPublish: true` | Synced & deployed (now writes `ANNOUNCEMENT_PUBLISHED` audit log) |
| `GET /api/v1/announcements/:id/read-stats` | `announcement.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `tenantScope` | `announcementsQuery.ts` | `announcementsReadStats: true` | Synced & deployed |
| `POST /api/v1/files/upload` | `files.routes.ts` | `requireAuth`, `uploadSingle` | _(available; not called yet)_ | `filesUpload: true` | Synced & deployed (`probe: 400 No file uploaded`) |
| `GET /api/v1/files/:filename` | `files.routes.ts` | `requireAuth` | `files.ts` (`fetchProtectedFileObjectUrl`) | — | Synced & deployed |
| `POST /api/v1/admin/equbs` | `equb.routes.ts` (`adminEqubRouter`) | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope`, `validate` | `equbQuery.ts` | `equbCreate: true` | Synced & deployed |
| `GET /api/v1/admin/equbs` | `equb.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `equbQuery.ts` | `equbsList: true` | Synced & deployed |
| `GET /api/v1/admin/equbs/:id/join-requests` | `equb.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `equbQuery.ts` | `equbJoinRequestList: true` | Added in `ae060a6`; already synced & deployed |
| `POST /api/v1/admin/equbs/:id/members/:memberId/approve` | `equb.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `equbQuery.ts` | `equbJoinRequestApprove: true` | Synced & deployed |
| `POST /api/v1/admin/equbs/:id/draw` | `equb.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `equbQuery.ts` | `equbDraw: true` | Synced & deployed |
| `POST /api/v1/admin/equbs/:id/close` | `equb.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `equbQuery.ts` | `equbClose: true` | Added in `ae060a6`; already synced & deployed |
| `GET /api/v1/equbs` | `equb.routes.ts` (`equbRouter`) | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Out of Condo Admin scope |
| `POST /api/v1/equbs/:id/join-requests` | `equb.routes.ts` | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Replaced `POST /equbs/:id/join` in `ae060a6`; out of Condo Admin scope |
| `POST /api/v1/admin/iddirs` | `iddir.routes.ts` (`adminIddirRouter`) | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope`, `validate` | `iddirQuery.ts` | `iddirCreate: true` | Synced & deployed |
| `GET /api/v1/admin/iddirs` | `iddir.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `iddirQuery.ts` | `iddirsList: true` | Synced & deployed |
| `GET /api/v1/admin/iddirs/:id/join-requests` | `iddir.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `iddirQuery.ts` | `iddirPendingJoinList: true` | Added in `ae060a6`; already synced & deployed |
| `POST /api/v1/admin/iddirs/:id/members/:memberId/approve` | `iddir.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `iddirQuery.ts` | `iddirMemberApprove: true` | Synced & deployed |
| `POST /api/v1/admin/iddirs/:id/generate-dues` | `iddir.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `iddirQuery.ts` | `iddirGenerateDues: true` | Synced & deployed |
| `GET /api/v1/admin/iddirs/:id/claims` | `iddir.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope` | `iddirQuery.ts` | `iddirClaimsList: true` | Synced & deployed |
| `POST /api/v1/admin/iddirs/:id/claims/:claimId/approve` | `iddir.routes.ts` | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope`, `validate` | `iddirQuery.ts` | `iddirClaimApprove: true` | Synced & deployed |
| `GET /api/v1/iddirs` | `iddir.routes.ts` (`iddirRouter`) | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Out of Condo Admin scope |
| `POST /api/v1/iddirs/:id/join` | `iddir.routes.ts` | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope` | _(Resident only)_ | — | Out of Condo Admin scope |
| `POST /api/v1/iddirs/:id/claims` | `iddir.routes.ts` | `requireAuth`, `RESIDENT`, `flutter-resident`, `tenantScope`, `validate` | _(Resident only)_ | — | Out of Condo Admin scope |
| `GET /api/v1/rooms` | `room.routes.ts` | `requireAuth`, `tenantScope` | `communityQuery.ts` | `roomsList: true` | Synced & deployed |
| `POST /api/v1/rooms` | `room.routes.ts` | `requireAuth`, `tenantScope`, `validate` | `communityQuery.ts` | `roomsCreate: true` | Synced & deployed |
| `PATCH /api/v1/rooms/:id` | `room.routes.ts` | `requireAuth`, `tenantScope`, `validate` | `communityQuery.ts` | `roomsUpdateStatus: true` | Synced & deployed |
| `GET /api/v1/lost-found` | `lostfound.routes.ts` | `requireAuth`, `tenantScope` | `communityQuery.ts` | `lostFoundList: true` | Synced & deployed |
| `POST /api/v1/lost-found` | `lostfound.routes.ts` | `requireAuth`, `tenantScope`, `validate` | _(rejected in Part B #12)_ | — | Out of Condo Admin UI scope (Part B #12) |
| `GET /api/v1/lost-found/:id` | `lostfound.routes.ts` | `requireAuth`, `tenantScope` | _(UI wiring pending)_ | `lostFoundDetail: true` | **New & deployed (`probe: 404 Item not found — EXISTS`)** |
| `PATCH /api/v1/lost-found/:id` | `lostfound.routes.ts` | `requireAuth`, `tenantScope`, `validate` | `communityQuery.ts` | `lostFoundUpdateStatus: true` | Synced & deployed |
| `POST /api/v1/lost-found/:id/claim` | `lostfound.routes.ts` | `requireAuth`, `tenantScope`, `validate(ClaimLostFoundBodySchema)` | _(Resident claim flow)_ | — | **New in backend (`2da7fa7`); resident flow** |
| `POST /api/v1/lost-found/:id/verify-claim` | `lostfound.routes.ts` | `requireAuth`, `tenantScope`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web` | _(UI wiring pending)_ | `lostFoundVerify: true` | **New path deployed (`probe: 404 Item not found — EXISTS`; old `/verify` `404 MISSING`)** |
| `GET /api/v1/public/promotions` | `promotion.routes.ts` | Public | _(unused in Condo Admin)_ | — | Public / Resident scope |
| `POST /api/v1/public/promotions` | `promotion.routes.ts` | Public, `validate` | _(unused in Condo Admin)_ | — | Public business form |
| `POST /api/v1/admin/promotions` | `promotion.routes.ts` (`adminPromotionRouter`) | `requireAuth`, `CONDO_ADMIN \| SUPER_ADMIN`, `react-web`, `tenantScope`, `validate` | `communityQuery.ts` | `promotionsSubmit: true` | **Changed middleware (`737b020`: added `SUPER_ADMIN` role)**; deployed |
| `GET /api/v1/chat/messages` | `chat.routes.ts` | `requireAuth`, `tenantScope` | _(UI wiring pending)_ | `condoChat: true` | **New in backend (`2da7fa7`); `/chat/online` confirmed `200`, messages unprobed directly** |
| `POST /api/v1/chat/messages` | `chat.routes.ts` | `requireAuth`, `tenantScope`, `validate(SendMessageBodySchema)` | _(UI wiring pending)_ | `condoChat: true` | **New in backend (`2da7fa7`); `/chat/online` confirmed `200`, messages unprobed directly** |
| `DELETE /api/v1/chat/messages/:id` | `chat.routes.ts` | `requireAuth`, `tenantScope` | _(UI wiring pending)_ | `condoChat: true` | **New in backend (`2da7fa7`); `/chat/online` confirmed `200`, messages unprobed directly** |
| `GET /api/v1/chat/online` | `chat.routes.ts` | `requireAuth`, `tenantScope` | _(UI wiring pending)_ | `condoChat: true` | **New & deployed (`probe: 200 EXISTS`)** |
| `GET /api/v1/notifications` | `notification.routes.ts` | `requireAuth` | _(UI wiring pending; bell uses `/admin/dashboard`)_ | `notifications: true` | **New & deployed (`probe: 200 EXISTS`)** |
| `GET /api/v1/notifications/unread-count` | `notification.routes.ts` | `requireAuth` | _(UI wiring pending)_ | `notifications: true` | **New & deployed (`probe: 200 EXISTS`)** |
| `POST /api/v1/notifications/:id/read` | `notification.routes.ts` | `requireAuth` | _(UI wiring pending; `POST` instead of Contract `PATCH`)_ | `notifications: true` | **New & deployed (`probe: 404 Notification not found — EXISTS`)** |
| `POST /api/v1/notifications/mark-all-read` | `notification.routes.ts` | `requireAuth` | _(UI wiring pending; `/mark-all-read` instead of Contract `/read-all`)_ | `notifications: true` | **New in backend (`2da7fa7`); not individually probed, peer routes `EXISTS`** |
| `POST/GET /api/v1/super/condos`, `GET /super/condos/:id`, `GET /super/condos/:id/summary`, `POST /super/condos/:id/admin`, `GET /super/condos/:id/{residents,payments,equbs,iddirs,reports,rooms,lost-found}`, `GET /super/promotions`, `POST /super/promotions/:id/{review,mark-paid}`, `GET /super/payments`, `POST /super/users/:id/reset-password`, `POST/GET /super/announcements`, `PATCH/DELETE /super/announcements/:id`, `GET /super/{revenue,dashboard,audit-log}` | `super.routes.ts`, `super.announcement.routes.ts`, `promotion.routes.ts` | `requireAuth`, `SUPER_ADMIN` | `SuperPlaceholderPage.tsx` (guard only per Part A #8) | — | Out of Condo Admin scope (Super Admin expanded in `b4697b1`, `737b020`, `6aad111`) |

### Still Missing in Both `backend-reference` (`a0b178d`) & Deployed Server (Remain `CAPABILITIES.* = false`)

The following disabled flags in `src/shared/capabilities.ts` remain **absent** from `backend-reference` routes and must stay `false`:
`residentCreate`, `residentSuspend`, `residentEdit`, `blockEditDelete`, `unitEditDelete`, `equbDetails`, `equbRounds`, `equbStart`, `equbCancel`, `equbJoinRequestReject`, `equbMarkPaid`, `iddirClaimReject`, `iddirMarkPaid`, `reportReply`, `staffListForAssign`, `editableTranslationsBeforePublish`, `condoAdminAuditLog`, `adminPromotionsList`.

---

## Table 2 — What Is New, Changed, or Removed Since Last Sync (`e76dca7..a0b178d`)

| Category | Item / Endpoint / Symbol | Details | Impact on Condo Admin Frontend & `CAPABILITIES` |
|---|---|---|---|
| **New routes** | Notifications module (`GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/:id/read`, `POST /notifications/mark-all-read`) | Added in `2da7fa7`; uses `requireAuth` only; HTTP method/path differ slightly from Contract §18.1 (`POST` vs `PATCH`, `/mark-all-read` vs `/read-all`) | Probe confirmed `GET /notifications` (`200`), `/unread-count` (`200`), and `POST /:id/read` (`EXISTS`); flipped `CAPABILITIES.notifications = true` (UI still uses dashboard bell until wired) |
| **New routes** | Condo Chat module (`GET /chat/messages`, `POST /chat/messages`, `DELETE /chat/messages/:id`, `GET /chat/online`) | Added in `2da7fa7` with `replyToId`, `lostFoundId`, and `ChatType` (`TEXT \| PHOTO`) | Probe confirmed `GET /chat/online` (`200 EXISTS`); added `CAPABILITIES.condoChat = true` (no UI wired yet) |
| **New routes** | `POST /admin/residents/:id/reset-password` | Added in `6aad111`; sets random `Tmp-...` password (`mustChangePassword: true`), writes `RESIDENT_PASSWORD_RESET` audit log | Probe confirmed `EXISTS` (`404 Resident not found`); added `CAPABILITIES.residentResetPassword = true` (Part B #7 UI decision still applies until updated) |
| **New routes** | `GET /lost-found/:id`, `POST /lost-found/:id/claim`, `POST /lost-found/:id/verify-claim` | Added in `2da7fa7` (`verify-claim` requires `CONDO_ADMIN \| SUPER_ADMIN` + `react-web`) | Probe confirmed `GET /lost-found/:id` & `POST /lost-found/:id/verify-claim` `EXISTS` (old `/verify` `404 MISSING`); enabled `CAPABILITIES.lostFoundVerify = true` and `CAPABILITIES.lostFoundDetail = true` |
| **New field** | `Report.aiSuggestion` (`string \| null`) | Added in `a0b178d` (`schema.prisma`, `report.schema.ts`, `ai.ts`, `report.service.ts`) | Not yet in `AdminReportItemSchema` (`src/shared/api/schemas.ts`) or Maintenance detail UI; logged for next UI sync |
| **New routes (earlier sync)** | `GET /admin/equbs/:id/join-requests`, `POST /admin/equbs/:id/close`, `GET /admin/iddirs/:id/join-requests` | Added in `ae060a6` | Already wired in Milestone 2 (`equbJoinRequestList: true`, `equbClose: true`, `iddirPendingJoinList: true`) |
| **New Super Admin routes** | `/super/condos/:id/summary`, 7 `/super/condos/:id/*` drilldowns, `/super/payments`, `/super/users/:id/reset-password`, `/super/announcements/*` | Added in `b4697b1`, `737b020`, `6aad111` | Out of Condo Admin scope; `docs/SUPER_ADMIN_GUIDE.md` noted as behind `a0b178d` |
| **Changed middleware / behavior** | `dashboard.routes.ts` (`requireClientApp("react-web")`), `promotion.routes.ts` (`SUPER_ADMIN` added), `tenantScope` (`?condoId=` for `SUPER_ADMIN`), `announcement.service.ts` (`ANNOUNCEMENT_PUBLISHED` audit log), `payment.schema.ts` (coerced amount), `report.schema.ts` (`unitId?`), `cors` wildcard support | Across `c8956c6`..`737b020` | `react-web` header already sent by `apiClient`; `ANNOUNCEMENT_PUBLISHED` audit entry now feeds dashboard bell once deployed |
| **New Socket.IO events** | `chat:presence`, `chat:typing`, `notification:new`, `report:updated` | `socket.ts` + `chat.service.ts` + `report.service.ts` | `socketClient.ts` continues subscribing strictly to the 5 v1.2 Condo Admin events + existing room/lostfound events; `notification:new` is emitted to `condo:${condoId}` (payload includes target `userId`) |
| **Contracts package (`enums.ts`)** | Added `PromotionScope`, `PromotionCategory`, `PromotionStatus`, `PromotionPaymentStatus`, `NotificationType` (incl. `CHAT_REPLY`) | Added in `2da7fa7` (`19` enum exports now closer to Section 19) | `EqubRoundStatus` and `ChatType` are still missing from `packages/contracts/src/enums.ts` (`ALREADY_PROCESSED`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` still missing in `errors.ts`) |
| **Removed / Replaced** | Resident `POST /api/v1/equbs/:id/join` → `POST /api/v1/equbs/:id/join-requests` | Replaced in `ae060a6` | Resident route only; no Condo Admin route removed |

---

## Table 3 — `Notification` Payload Shapes per `NotificationType`

> Checked across all `prisma.notification.create(...)` calls in `backend-reference/apps/api/src` and `apps/api/prisma/seed.ts`, plus `enum NotificationType` in `apps/api/prisma/schema.prisma` (`15` enum values total).
>
> List endpoint shape (`GET /api/v1/notifications`): `{ data: [{ id: string, type: NotificationType, payload: Json, readAt: string | null, createdAt: string }], meta: { page, limit, total, totalPages } }` (`NotificationResponseSchema` types `payload: z.any()`).

| `NotificationType` | Creation Site (`notification.create`) | Exact `payload` JSON Fields | Socket Emission | Notes |
|---|---|---|---|---|
| `CHAT_REPLY` | `apps/api/src/modules/chat/chat.service.ts` (`sendMessage` when `replyToId` replies to another user) | `{ messageId: string, fromUserId: string, fromName: string, preview: string }` (`preview` = first 100 chars of `body.content`) | `emitToCondo(condoId, "notification:new", { userId: replyToOriginal.senderId, notificationId: notification.id, type: "CHAT_REPLY", preview, fromName })` | Note: emitted to entire condo room (`condo:${condoId}`) with target `userId` in payload |
| `PAYMENT_CREATED` | 1. `apps/api/src/modules/condo/condo.service.ts` (`sendReminder`, `POST /admin/residents/:id/remind`)<br>2. `apps/api/prisma/seed.ts` (seed row for `ayatResident1`) | 1. `{ message: string, from: string (adminId), sentAt: string (ISO UTC) }`<br>2. `{ message: string }` | None | `sendReminder` reuses `PAYMENT_CREATED` for general admin reminders; resident payment submission (`finance.service.ts`) does not create a notification |
| `LOST_FOUND_CREATED` | `apps/api/src/modules/lostfound/lostfound.service.ts` (`claimItem`, `POST /lost-found/:id/claim`) | `{ itemId: string, message: "Someone claimed your lost/found item", claimedById: string, proofNote: string \| null }` | None | Reuses `LOST_FOUND_CREATED` enum for item claim alerts to the original reporter |
| `PAYMENT_APPROVED` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `payment:approved` to user & `payment:updated` to condo)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `PAYMENT_REJECTED` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `payment:rejected` to user)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `ANNOUNCEMENT_PUBLISHED` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `announcement:published` to condo)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `PROBLEM_CREATED` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `report:created` to condo)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `PROBLEM_UPDATED` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `report:updated` to reporter)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `EQUB_JOIN_REQUESTED` | _(none in `apps/api/src`)_ | _(not created)_ | None | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `EQUB_JOIN_DECIDED` | _(none in `apps/api/src`)_ | _(not created)_ | None | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `EQUB_ROUND_DRAWN` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `equb:winner_drawn` to condo)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `IDDIR_JOIN_REQUESTED` | _(none in `apps/api/src`)_ | _(not created)_ | None | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `IDDIR_CLAIM_UPDATED` | _(none in `apps/api/src`)_ | _(not created)_ | _(uses `iddir:claim_approved` to condo)_ | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `ROOM_LISTING_CREATED` | _(none in `apps/api/src`)_ | _(not created)_ | None | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
| `PROMOTION_PUBLISHED` | _(none in `apps/api/src`)_ | _(not created)_ | None | Enum defined in `schema.prisma` / `packages/contracts`; no `notification.create` call yet |
