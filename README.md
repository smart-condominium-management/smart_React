# Bete — Smart Condominium Management System (Super Admin Web)

React + Vite + Material UI dashboard for the **Super Admin** role of the Smart Condominium Management System industrial project (AAU).

## Stack
- React 18, Vite 5, React Router v6, Material UI v5
- Axios (JWT bearer + refresh rotation, `X-Client-App: react-web`, `Accept-Language`)
- Socket-ready structure (F5 notifications)
- Trilingual UI: **English (EN) · አማርኛ (AM) · Afaan Oromoo (OM)**
- Dark & light Bete themes (gold `#E0A82E` + charcoal `#16191F`)

## Run locally
```bash
npm install --legacy-peer-deps
npm run dev
```
App opens at `http://localhost:5173`.

## Backend
Deployed on Render: `https://smart-backend-d003.onrender.com/api/v1`  
First request after idle can take up to 60s (Render free tier wake-up).

## Seed Super Admin login
| Field | Value |
|---|---|
| Phone | `+251911000001` |
| Password | `Admin123!` |

## Working modules (live against Render)
1. **Dashboard** — `GET /super/dashboard` (condos, residents, pending, revenue)
2. **Condominiums** — `GET /super/condos` (create / assign / status pending backend fix)
3. **Promotion Review** — `GET /super/promotions`, `POST /super/promotions/:id/review`, `POST /super/promotions/:id/mark-paid`
4. **Platform Revenue** — `GET /super/revenue`
5. **Audit Log** — `GET /super/audit-log`

Condo-scoped modules (Residents, Payments, Equb, Iddir, Announcements, Community, Reports) are shown as Phase 2 info cards for Super Admin per Contract §6, since those endpoints are Condo-Admin scoped.

## Trilingual & Theme
Use the `EN | አማ | OM` pill and sun/moon button in the top bar (or on the login card). Selection persists in `localStorage`.

## Project structure
```
src/
  api/           axios.js, super.api.js
  components/    common/{Layout,Sidebar,Topbar,Logo,StatCard,StatusChip,ProtectedRoute}
  context/       AuthContext, ThemeModeContext, LanguageContext
  pages/auth/    LoginPage.jsx
  pages/super/   DashboardPage, CondosListPage, PromotionsPage, RevenuePage, AuditLogPage, Phase2Page
  theme/         theme.js (Bete dark + light)
  utils/         enums.js, errorMessages.js, format.js, i18n.js
```

## Known backend notes (to raise with backend lead)
- `POST /super/condos` returns `404` — needs confirmation of route mounting.
- `GET /super/condos/:id`, `POST /super/condos/:id/status`, `POST /super/condos/:id/admin` also planned per Contract §8.1.
- `GET /super/promotions`, `GET /super/revenue`, `GET /super/audit-log` and `GET /super/dashboard` are confirmed working.