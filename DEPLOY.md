# Deploying to Vercel

## 1. Repository Files

- [`vercel.json`](./vercel.json): Configures the SPA catch-all rewrite so deep links (`/residents`, `/payments`, `/equb`, etc.) serve `/index.html`.
- [`.env.production.example`](./.env.production.example): Production environment variables using absolute HTTPS URLs (no Vite dev proxy in production).

## 2. Vercel Project Settings

1. Import the `smart_React` repository in Vercel.
2. **Framework Preset:** `Vite`
3. **Build Command:** `npm run build`
4. **Output Directory:** `dist`
5. **Install Command:** `npm ci` (or `npm install`)

## 3. Environment Variables (Vercel Dashboard → Settings → Environment Variables)

Set these for **Production** (and **Preview** if testing preview deployments against the Render backend):

| Variable | Example Value | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://smart-backend-d003.onrender.com/api/v1` | Absolute REST API base URL used by Axios (`src/shared/api/client.ts`) |
| `VITE_API_ORIGIN` | `https://smart-backend-d003.onrender.com` | Absolute origin joined to relative `/api/v1/files/...` paths via `resolveFileUrl()` |
| `VITE_SOCKET_ORIGIN` | `https://smart-backend-d003.onrender.com` | Socket.IO server origin used by `resolveSocketOrigin()` in `src/shared/realtime/socketClient.ts` |

## 4. Backend CORS Requirement

In production, the browser calls `https://smart-backend-d003.onrender.com` directly from the Vercel deployment origin (`https://<your-project>.vercel.app`, and any custom domain).

Ask the backend lead to include the exact deployment origin(s) (and `http://localhost:4173` if testing `npm run preview` locally) in the backend `CORS_ORIGIN` configuration, allowing `credentials: true` and headers including `Authorization`, `Content-Type`, `X-Client-App`, `Accept-Language`, and `Idempotency-Key`.

## 5. Local Production Verification

```powershell
npm run build
npm run preview
```

Open `http://localhost:4173` (or `http://127.0.0.1:4173`) and confirm login, list loading, and the Socket.IO `/socket.io` handshake once `CORS_ORIGIN` allows that origin.
