import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./Api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function me() {
    try {
      const res = await api.get("/auth/me"); // ✅ cookie token
      setUser(res.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    me();
  }, []);

  async function login(email, password) {
    const res = await api.post("/auth/login", { email, password });
    setUser(res.data?.user || null);
    return res.data;
  }

  async function register(name, email, password) {
    const res = await api.post("/auth/register", { name, email, password });
    setUser(res.data?.user || null);
    return res.data;
  }

  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
  }

  const value = { user, loading, me, login, register, logout };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
