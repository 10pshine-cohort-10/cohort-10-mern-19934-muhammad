import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import api, { setAccessToken } from "../services/api";
import type { User } from "../types";
export interface AuthValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: (all?: boolean) => Promise<void>;
}
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const accept = useCallback((data: { user: User; accessToken: string }) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);
  useEffect(() => {
    let active = true;
    api
      .post("/auth/refresh", undefined, { _skipRefresh: true })
      .then((r) => {
        if (active) accept(r.data.data);
      })
      .catch(() => {
        setAccessToken(null);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accept]);
  const login = useCallback(
    async (email: string, password: string) => {
      const r = await api.post("/auth/login", { email, password });
      accept(r.data.data);
    },
    [accept],
  );
  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const r = await api.post("/auth/register", { name, email, password });
      accept(r.data.data);
    },
    [accept],
  );
  const logout = useCallback(async (all = false) => {
    try {
      await api.post(all ? "/auth/logout-all" : "/auth/logout");
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);
  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
