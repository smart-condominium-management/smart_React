import axios from "axios";
import { CLIENT_APP, ErrorCode } from "../utils/enums";
import { getErrorMessage } from "../utils/errorMessages";

// Deployed Render backend (fallback if .env is missing)
const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://smart-backend-d003.onrender.com/api/v1";

// Token holder (prototype uses sessionStorage per Contract §7.4)
let accessToken = sessionStorage.getItem("accessToken") || null;
let refreshToken = sessionStorage.getItem("refreshToken") || null;
let onLogout = null;

export function setTokens(access, refresh) {
  accessToken = access || null;
  refreshToken = refresh || null;
  if (access) sessionStorage.setItem("accessToken", access);
  else sessionStorage.removeItem("accessToken");
  if (refresh) sessionStorage.setItem("refreshToken", refresh);
  else sessionStorage.removeItem("refreshToken");
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("refreshToken");
}

export function setOnLogout(fn) {
  onLogout = fn;
}

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // Render free tier can take up to ~60s to wake
  headers: { "Content-Type": "application/json" },
});

// ---- Request interceptor ----
api.interceptors.request.use((config) => {
  config.headers["X-Client-App"] = CLIENT_APP;

  // Prefer the user's backend-declared language, then manual UI selection, then AM
  let lang = "AM";
  try {
    const rawUser = sessionStorage.getItem("authUser");
    if (rawUser) {
      const u = JSON.parse(rawUser);
      if (u?.preferredLanguage) lang = u.preferredLanguage;
    }
  } catch {
    // ignore parse errors
  }
  const uiLang = localStorage.getItem("bete-language");
  if (uiLang) lang = uiLang;

  config.headers["Accept-Language"] = lang;

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// ---- Response interceptor ----
let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, token = null) {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  pendingQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const status = err.response?.status;
    const code = err.response?.data?.error?.code;

    // Try refresh on expired token once
    if (
      status === 401 &&
      (code === ErrorCode.TOKEN_EXPIRED || code === ErrorCode.UNAUTHORIZED) &&
      !original._retry &&
      refreshToken
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${BASE_URL}/auth/refresh`,
          { refreshToken },
          {
            headers: {
              "X-Client-App": CLIENT_APP,
              "Content-Type": "application/json",
            },
            timeout: 60000,
          }
        );
        setTokens(data.accessToken, data.refreshToken);
        processQueue(null, data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearTokens();
        if (onLogout) onLogout();
        return Promise.reject(normalizeError(refreshErr));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeError(err));
  }
);

/** Turn any Axios error into { status, code, message, details } */
export function normalizeError(err) {
  const status = err.response?.status || 0;
  const serverErr = err.response?.data?.error;
  const code =
    serverErr?.code || (status ? ErrorCode.INTERNAL_ERROR : "NETWORK_ERROR");

  return {
    status,
    code,
    message:
      code === "NETWORK_ERROR"
        ? "Cannot reach the server. Render may be waking up — wait a moment and try again."
        : getErrorMessage(code, serverErr?.message || "Request failed."),
    details: serverErr?.details || [],
  };
}