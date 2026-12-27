# Architecture & Standing Rules

## Folder Map

```text
src/
├── app/                         # App shell, AdminLayout (sidebar/header/bell/theme), AppRoutes, NotFoundPage
├── features/
│   ├── auth/                    # LoginPage, ChangePasswordPage, AuthContext, authService, phone normalization
│   ├── super/                   # Guarded /super placeholder (RequireSuperAdmin) for teammate Super Admin screens
│   └── admin/
│       ├── dashboard/           # DashboardPage & GET /admin/dashboard stats, needsAttention, recentActivity
│       ├── residents/           # ResidentsPage, ResidentDetailPanel, RejectResidentDialog, residentsQuery
│       ├── payments/            # PaymentsPage, PaymentDetailPanel, RejectPaymentDialog, CashPaymentDialog
│       ├── equb/                # EqubPage, EqubDetailPanel, CreateEqubDialog, equbQuery
│       ├── iddir/               # IddirPage, IddirDetailPanel, CreateIddirDialog, GenerateDuesDialog, ApproveClaimDialog
│       ├── announcements/       # AnnouncementsPage, AnnouncementComposePanel, AnnouncementDetailPanel
│       ├── maintenance/         # MaintenancePage, MaintenanceDetailPanel, maintenanceQuery
│       ├── community/           # CommunityPage (Lost & found, Free rooms, Offers), AddRoomDialog, SubmitOfferCard
│       └── blocks-units/        # BlocksUnitsPage, BlockUnitsDetailPanel, AddBlockDialog, AddUnitDialog
├── i18n/                        # en.json dictionary & t() / translateEnum() / translateAuditAction() helpers
├── shared/
│   ├── api/                     # Axios client (single-flight refresh, 60s timeout), ApiError, Zod schemas, queryClient
│   ├── format/                  # String-safe money helpers, Addis Ababa dateTime helpers, phone & resolveFileUrl
│   ├── realtime/                # Module-level singleton Socket.IO client & useRealtimeStatus hook
│   ├── ui/                      # DataTable, ConfirmDialog, ProtectedImage, StatusChip, Empty/Error/Loading/NotAvailable, Toast
│   ├── capabilities.ts          # Single source of truth for feature/endpoint availability flags
│   └── enums.ts                 # All Contract v1.2 §19 enums & §20 ERROR_CODES
└── theme/                       # DESIGN_TOKENS (light/dark), createAppTheme, ThemeModeProvider
```

## Standing Rules Summary

1. **Order of truth:** (1) real responses (`contract/api-samples.json` / live backend), (2) `contract/openapi.json`, (3) Contract v1.2, (4) UI design. Disagreements are logged in [`INTEGRATION_ISSUES.md`](../INTEGRATION_ISSUES.md) and gated behind [`src/shared/capabilities.ts`](../src/shared/capabilities.ts).
2. **Zero mock data:** Every value displayed comes from the live API. Missing endpoints stay disabled under `CAPABILITIES` with `"Not available yet"` (`<NotAvailable />`).
3. **Contract precision:** Paths, `camelCase` JSON keys, and `UPPER_SNAKE_CASE` enums from `src/shared/enums.ts` are exact. Never type raw enum strings outside `src/shared/enums.ts`.
4. **Money safety:** Money values are strings (`"1500.00"`). Never use `parseFloat`, `Number`, or floating-point arithmetic on money; use `formatMoney`, `isPositiveMoneyString`, `normalizeMoneyString`, and `compareMoneyStrings` in `src/shared/format/money.ts`.
5. **Time & phones:** Convert and display UTC ISO timestamps in `Africa/Addis_Ababa` (`formatDateTime`, `addisDateTimeLocalToUtcIso`). Normalize phones to `+251[97]XXXXXXXX` on the wire and format for display with `formatPhone()`.
6. **Tenancy:** Never send `condoId` from the client; the backend derives tenant scope from the JWT.
7. **Errors & i18n:** Map `{ error: { code, message, details } }` to UI text via `getErrorMessageKey(error.code)` (never render raw `error.message`). Highlight fields using `details[].field`. Put every visible string in `src/i18n/en.json` via `t()` and verify with `npm run check:i18n`.
8. **Auth & real-time singletons:** Refresh (`POST /auth/refresh`) and Socket.IO connection management live at module level (single-flight refresh, single socket per session), never inside component effects that double-run under React `StrictMode`. Never auto-retry `POST`, `PATCH`, or `DELETE`.
9. **Protected files:** File URLs (`/api/v1/files/...`) are joined to `VITE_API_ORIGIN` via `resolveFileUrl()`, fetched with the `Authorization` header as blob object URLs (`ProtectedImage`), and show `"Image no longer available"` on `404`/error.
10. **Quality & security:** Support Dark and Light themes (`WCAG AA >= 4.5:1`), keyboard accessibility, loading/empty/error/not-available states, zero `console.error` in normal operation, and never log or commit tokens, passwords, or `.env`.
