import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, formatApiError, TOKEN_KEY } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = checking, false = not authed, object = authed
  const [bootstrapped, setBootstrapped] = useState(false);

  const fetchMe = useCallback(async () => {
    // If there's no token in localStorage, don't even try /auth/me — saves a
    // guaranteed-401 round-trip on every cold load and prevents stale-token loops.
    const token = (() => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } })();
    if (!token) {
      setUser(false);
      setBootstrapped(true);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      // The response interceptor already evicted the stale token on 401.
      setUser(false);
    } finally {
      setBootstrapped(true);
    }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  const login = async (email, password) => {
    // Wipe any stale token BEFORE the call — defence in depth on top of the
    // interceptor's auth-open-path skip. Guarantees a clean credential trade.
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    const { data } = await api.post("/auth/login", { email, password });
    if (data.access_token) localStorage.setItem(TOKEN_KEY, data.access_token);
    setUser(data.user);
    return data.user;
  };

  const register = async (email, password, name) => {
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    const { data } = await api.post("/auth/register", { email, password, name });
    if (data.access_token) localStorage.setItem(TOKEN_KEY, data.access_token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try { await api.post("/auth/logout"); } catch {}
    localStorage.removeItem(TOKEN_KEY);
    setUser(false);
  };

  const guest = async () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    const { data } = await api.post("/auth/guest");
    if (data.access_token) localStorage.setItem(TOKEN_KEY, data.access_token);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider value={{ user, bootstrapped, login, register, logout, guest, refresh: fetchMe, formatApiError }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
