"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, getToken, setToken } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  refresh: () => Promise<User | null>;
  setUser: (user: User | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (): Promise<User | null> => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return null;
    }
    const res = await api<User>("/api/auth/me", { token });
    if (res.ok && res.data) {
      setUser(res.data);
      return res.data;
    }
    // 401 = expired/invalid token, 403 = blocked account. Clear it so the user can sign in again.
    if (res.status === 401 || res.status === 403) {
      setToken(null);
      setUser(null);
    }
    return null;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = getToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      const res = await api<User>("/api/auth/me", { token });
      if (!active) return;
      if (res.ok && res.data) setUser(res.data);
      else if (res.status === 401 || res.status === 403) {
        setToken(null);
        setUser(null);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback((token: string, nextUser: User) => {
    setToken(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, logout, refresh, setUser }),
    [user, loading, login, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
