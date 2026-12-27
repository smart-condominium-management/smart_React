# Bete Condo Admin (`smart_React`)

Web portal for Condominium Admins on the Bete Smart Condominium platform (React 18, TypeScript, Vite, Material UI v5, TanStack Query v5, Zod, Socket.IO client).

## Prerequisites

- Node.js 20+ (tested on Node 24) and npm
- Google Chrome (for headless CDP browser verification scripts if needed)

## Local Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` for local development (uses Vite's `/api` and `/socket.io` proxy to `VITE_API_ORIGIN`):
   ```powershell
   Copy-Item .env.example .env
   ```
3. Start the dev server:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173`.

## Environment Variables

| Variable | Dev (`.env.example`) | Production (`.env.production.example`) | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | `https://smart-backend-d003.onrender.com/api/v1` | Axios base URL (`src/shared/api/client.ts`) |
| `VITE_API_ORIGIN` | `https://smart-backend-d003.onrender.com` | `https://smart-backend-d003.onrender.com` | Target for Vite proxy and `resolveFileUrl()` |
| `VITE_SOCKET_ORIGIN` | _(optional; defaults to Vite origin in dev)_ | `https://smart-backend-d003.onrender.com` | Socket.IO server origin (`src/shared/realtime/socketClient.ts`) |

Never commit `.env`, passwords, tokens, or `contract/api-samples.json`.

## Available Scripts

- `npm run dev` — Start Vite dev server on port `5173` with `/api` and `/socket.io` proxying.
- `npm run build` — Run TypeScript project build (`tsc -b`) and Vite production bundle (`dist/`).
- `npm run preview` — Serve the production `dist/` bundle locally on port `4173`.
- `npm run lint` — Run ESLint across the repository (`0` warnings/errors allowed).
- `npm run check:i18n` — Run `scripts/check-i18n.mjs` to enforce zero hard-coded JSX UI strings and verify all `t()` keys and `ERROR_CODES` exist in `src/i18n/en.json`.
- `npm run format` / `npm run format:check` — Format or verify Prettier formatting across all files.
- `npm run gen:types` — Regenerate `src/shared/api/openapi.types.ts` from `contract/openapi.json`.
- `npm run verify:api` — Run live backend API verification using runtime env vars (`TEST_ADMIN_PHONE`, `TEST_ADMIN_PASSWORD`).

## Running All Checks

```powershell
npm run format:check
npm run lint
npm run check:i18n
npm run build
```

## Further Documentation

- [`AGENT_RULES.md`](./AGENT_RULES.md) — Standing engineering rules
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Folder structure and architectural rules
- [`docs/SUPER_ADMIN_GUIDE.md`](./docs/SUPER_ADMIN_GUIDE.md) — Guide & backend routes for Super Admin screens
- [`docs/CONTRAST_REPORT.md`](./docs/CONTRAST_REPORT.md) — Measured WCAG contrast ratios (Light & Dark)
- [`INTEGRATION_ISSUES.md`](./INTEGRATION_ISSUES.md) — Contract vs live backend discrepancies
- [`DEPLOY.md`](./DEPLOY.md) — Vercel production deployment instructions
