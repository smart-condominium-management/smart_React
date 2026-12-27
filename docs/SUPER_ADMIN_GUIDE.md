# Super Admin Integration Guide

Super Admin screens live under `src/features/super/` and are protected by the `RequireSuperAdmin` guard in [`src/app/router.tsx`](../src/app/router.tsx). Currently [`SuperPlaceholderPage.tsx`](../src/features/super/SuperPlaceholderPage.tsx) occupies `/super`.

## 1. How to Add a Super Admin Screen

1. **Enums (`src/shared/enums.ts`):** Import existing `UPPER_SNAKE_CASE` enums from `src/shared/enums.ts` rather than hardcoding literals.
2. **Capabilities (`src/shared/capabilities.ts`):** Add a boolean flag per new endpoint/control (`true` once confirmed on the live backend, `false` if unconfirmed so `<NotAvailable>` disables the control with `"Not available yet"`).
3. **Zod Schemas (`src/shared/api/schemas.ts`) & Query Keys (`src/shared/api/queryKeys.ts`):**
   - Define strict Zod response schemas using `z.string().min(1)` for IDs (some seeded records use non-UUID string IDs) and strip internal DB columns (`passwordHash`, `deletedAt`, etc.) at the boundary.
   - Normalize list responses with `unwrapList()` (handles both `{ data, meta }` and plain arrays) and single objects with `validateBoundary()`.
4. **Shared API Client (`src/shared/api/client.ts`):**
   - Call `apiClient.get/post/patch/delete(...)` — `Authorization`, `X-Client-App: react-web`, 60 s timeout, single-flight token refresh on `401 TOKEN_EXPIRED`, and `ApiError` parsing are automatic.
   - Never auto-retry mutations; display errors strictly by `error.code` using `getErrorMessageKey(apiErr.code)`.
5. **Routing & Layout:**
   - Replace or nest routes under `<Route element={<RequireSuperAdmin />}>` in `src/app/router.tsx` (e.g., `/super/condos`, `/super/promotions`, `/super/revenue`, `/super/audit-log`).
   - Users with both `CONDO_ADMIN` and `SUPER_ADMIN` roles can switch views from the profile menu (`Switch view`).
6. **i18n & Shared UI:**
   - Add all labels to `src/i18n/en.json` and render via `t('...')` and `translateEnum(...)`.
   - Reuse `PageHeader`, `DataTable`, `StatusChip`, `ConfirmDialog`, `LoadingState`, `EmptyState`, `ErrorState`, `NotAvailable`, `ProtectedImage`, and `useToast()` from `src/shared/ui`.
   - Format money strictly via string helpers (`formatMoney`, `isPositiveMoneyString`, `normalizeMoneyString`) and dates via `formatDateTime` (`Africa/Addis_Ababa`).
7. **Verification Checks:** Run before opening a PR:
   ```powershell
   npm run format:check
   npm run lint
   npm run check:i18n
   npm run build
   ```

---

## 2. Super Admin Routes in `backend-reference`

All Super Admin routes below require `Authorization: Bearer <accessToken>` (`requireAuth`) and `requireRoles("SUPER_ADMIN")`. Note that **none** of the `/super/*` routes call `requireClientApp(...)` or `tenantScope` in `backend-reference`.

> **Mount-order note (`backend-reference/apps/api/src/app.ts`):** Routers are mounted in this order:
> 1. `/api/v1/super` → `adminPropertyRouter` (`condo.routes.ts`)
> 2. `/api/v1/super` → `superAdminRouter` (`super.routes.ts`)
> 3. `/api/v1/super/promotions` → `superPromotionRouter` (`promotion.routes.ts`)
>
> Because `condo.routes.ts` mounts `GET /condos` first, `GET /api/v1/super/condos` hits `condoController.listCondos` (plain array), shadowing `super.routes.ts` (`paginated`). Similarly, `super.routes.ts` mounts `GET /promotions` before `superPromotionRouter`.

### Condominiums & Condo Admins (`condo.routes.ts` & `super.routes.ts`)

| Method | Path | Request Body | Source |
| --- | --- | --- | --- |
| `POST` | `/api/v1/super/condos` | `{ name: string (2–100), city?: string (default "Addis Ababa"), subCity?: string, woreda?: string, kebele?: string, address: string (min 5), treasury?: { bankName: string, accountNumber: string, accountName: string } }` (`CreateCondoBodySchema`) | `condo.routes.ts` |
| `GET` | `/api/v1/super/condos` | _(none)_ | `condo.routes.ts` (shadows `super.routes.ts`) |
| `GET` | `/api/v1/super/condos/:id` | _(none)_ | `super.routes.ts` |
| `POST` | `/api/v1/super/condos/:id/admin` | `{ phoneNumber: string, fullName: string }` _(no Zod validate middleware)_ | `super.routes.ts` |

### Promotions & Offers (`super.routes.ts` & `promotion.routes.ts`)

| Method | Path | Request Body | Source |
| --- | --- | --- | --- |
| `GET` | `/api/v1/super/promotions` | _(none; optional query `?status=`, `?page=`, `?limit=`)_ | `super.routes.ts` (shadows `promotion.routes.ts`) |
| `POST` | `/api/v1/super/promotions/:id/review` | `{ decision: "APPROVE" \| "REJECT", rejectionReason?: string }` (`ReviewPromotionBodySchema`) | `promotion.routes.ts` |
| `POST` | `/api/v1/super/promotions/:id/mark-paid` | _(none)_ | `super.routes.ts` |

### Platform Overview & Audit (`super.routes.ts`)

| Method | Path | Request Body | Source |
| --- | --- | --- | --- |
| `GET` | `/api/v1/super/dashboard` | _(none)_ | `super.routes.ts` |
| `GET` | `/api/v1/super/revenue` | _(none)_ | `super.routes.ts` |
| `GET` | `/api/v1/super/audit-log` | _(none; paginated `?page=`, `?limit=`)_ | `super.routes.ts` |
