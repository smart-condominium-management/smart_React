import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require(path.join(process.cwd(), 'node_modules/esbuild'));

const phoneNumber = process.env.VERIFY_PHONE;
const password = process.env.VERIFY_PASSWORD;

if (!phoneNumber || !password) {
  console.error(
    'Missing credentials. Set VERIFY_PHONE and VERIFY_PASSWORD environment variables before running npm run verify:api.',
  );
  process.exit(1);
}

const apiOrigin = (
  process.env.VITE_API_ORIGIN || 'https://smart-backend-d003.onrender.com'
).replace(/\/+$/, '');
const apiBaseUrl = process.env.VITE_API_BASE_URL || `${apiOrigin}/api/v1`;

const buildResult = esbuild.buildSync({
  entryPoints: ['src/shared/api/index.ts'],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  define: {
    'import.meta.env.DEV': 'true',
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
    'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin),
  },
});

const compiledCode = buildResult.outputFiles[0].text;
const moduleObj = { exports: {} };
const fn = new Function('require', 'module', 'exports', compiledCode);
fn(require, moduleObj, moduleObj.exports);
const api = moduleObj.exports;

async function main() {
  let refreshCount = 0;
  api.registerAuthHandlers({
    onTokensRefreshed: () => {
      refreshCount += 1;
    },
  });

  const loginRes = await api.apiClient.post('/auth/login', { phoneNumber, password });
  console.log('POST /auth/login ->', loginRes.status, loginRes.data.user.roles);
  api.setTokens(loginRes.data.accessToken, loginRes.data.refreshToken);

  const meRes = await api.apiClient.get('/auth/me');
  console.log('GET /auth/me ->', meRes.status);

  const oldRefresh = api.getRefreshToken();
  api.expireAccessTokenForDev();
  const [meRetry, dashRetry] = await Promise.all([
    api.apiClient.get('/auth/me'),
    api.apiClient.get('/admin/dashboard'),
  ]);
  const newRefresh = api.getRefreshToken();
  console.log('Parallel refresh retry ->', {
    meStatus: meRetry.status,
    dashboardStatus: dashRetry.status,
    refreshCount,
    refreshRotated: Boolean(newRefresh && oldRefresh && newRefresh !== oldRefresh),
  });
  if (refreshCount !== 1) {
    throw new Error(`Expected exactly 1 refresh call, got ${refreshCount}`);
  }

  const resListRes = await api.apiClient.get('/admin/residents');
  const parsedResidents = api.unwrapList(
    resListRes.data,
    api.AdminResidentItemSchema,
    'GET /admin/residents',
  );
  console.log('GET /admin/residents ->', resListRes.status, 'count:', parsedResidents.items.length);

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const fd = new FormData();
  fd.append('file', new Blob([png], { type: 'image/png' }), 'verify-api.png');
  const upRes = await api.apiClient.post('/files/upload', fd, {
    headers: { 'Content-Type': undefined },
  });
  console.log('POST /files/upload ->', upRes.status);

  const blobUrl = await api.fetchProtectedFileUrl(upRes.data.url);
  console.log('GET /files/:filename (blob) ->', blobUrl.startsWith('blob:'));
  api.revokeObjectUrl(blobUrl);

  const latestRefresh = api.getRefreshToken();
  const logoutRes = await api.apiClient.post('/auth/logout', { refreshToken: latestRefresh });
  api.clearTokens();
  console.log('POST /auth/logout ->', logoutRes.status);
}

main().catch((err) => {
  console.error('verify:api failed:', err?.code || err?.message || err);
  process.exit(1);
});
