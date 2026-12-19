import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, setTokens, clearTokens, setOnLogout } from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On boot: if token exists, ask /auth/me who we are
  useEffect(() => {
    (async () => {
      const token = sessionStorage.getItem("accessToken");
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get("/auth/me");
        setUser(data);
        sessionStorage.setItem("authUser", JSON.stringify(data));
      } catch {
        clearTokens();
        sessionStorage.removeItem("authUser");
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();

    setOnLogout(() => {
      clearTokens();
      sessionStorage.removeItem("authUser");
      setUser(null);
    });
  }, []);

  async function login(phoneNumber, password) {
    const { data } = await api.post("/auth/login", { phoneNumber, password });
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    sessionStorage.setItem("authUser", JSON.stringify(data.user));
    return data.user;
  }

  async function logout() {
    try {
      const rt = sessionStorage.getItem("refreshToken");
      if (rt) await api.post("/auth/logout", { refreshToken: rt });
    } catch {
      // ignore — we clear locally regardless
    }
    clearTokens();
    sessionStorage.removeItem("authUser");
    setUser(null);
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      isSuperAdmin: !!user?.roles?.includes("SUPER_ADMIN"),
      login,
      logout,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}