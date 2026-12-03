import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken } from "../api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api.get("/auth/me").then((d) => setUser(d.user)).catch(() => localStorage.removeItem("token")).finally(() => setLoading(false));
  }, []);

  const finish = (d) => { localStorage.setItem("token", d.token); setUser(d.user); return d.user; };
  const login = async (email, password) => finish(await api.post("/auth/login", { email, password }));
  const register = async (form) => finish(await api.post("/auth/register", form));
  const logout = () => { localStorage.removeItem("token"); setUser(null); };

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
