import { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as api from "./api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Ask the server who we are (reads the cookie) when the app loads
  useEffect(() => {
    api.getMe().then((r) => setUser(r.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      register: async (data) => setUser(await api.register(data)),
      login: async (data) => setUser(await api.login(data)),
      logout: async () => {
        await api.logout().catch(() => {});
        setUser(null);
      },
      patchUser: (patch) => setUser((u) => (u ? { ...u, ...patch } : u)),
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
