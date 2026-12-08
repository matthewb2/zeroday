"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AuthState,
  AuthUser,
  clearAuth,
  getStoredAuth,
  isTokenExpired,
  login as loginApi,
  loginWithGoogle as loginWithGoogleApi,
  refreshAuth as refreshAuthApi,
} from "@/lib/auth";

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      const stored = getStoredAuth();
      if (!stored) {
        if (!cancelled) {
          setAuth(null);
          setReady(true);
        }
        return;
      }

      // accessToken이 유효하면 그대로 복원
      if (stored.token?.accessToken && !isTokenExpired(stored.token.accessToken)) {
        if (!cancelled) {
          setAuth(stored);
          setReady(true);
        }
        return;
      }

      // accessToken 만료 시 refreshToken으로 자동 재발급 시도
      try {
        const next = await refreshAuthApi();
        if (!cancelled) setAuth(next);
      } catch {
        if (!cancelled) setAuth(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  // 토큰 만료 임박 시 자동 재발급 (탭이 열려 있는 동안 세션 유지)
  useEffect(() => {
    if (!auth?.token?.accessToken) return;

    const payloadExp = (() => {
      try {
        const part = auth.token.accessToken.split(".")[1];
        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
        const payload = JSON.parse(atob(padded)) as { exp?: number };
        return typeof payload.exp === "number" ? payload.exp : null;
      } catch {
        return null;
      }
    })();

    if (!payloadExp) return;

    const msUntilRefresh = payloadExp * 1000 - Date.now() - 30_000;
    const delay = Math.max(msUntilRefresh, 0);

    const timer = window.setTimeout(async () => {
      try {
        const next = await refreshAuthApi();
        setAuth(next);
      } catch {
        clearAuth();
        setAuth(null);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [auth?.token?.accessToken]);

  // 탭 포커스/복귀 시 만료된 accessToken 자동 재발급
  useEffect(() => {
    if (!ready) return;
    const checkAndRefresh = async () => {
      const stored = getStoredAuth();
      if (!stored?.token?.accessToken || !stored?.token?.refreshToken) return;
      if (!isTokenExpired(stored.token.accessToken)) return;
      try {
        const next = await refreshAuthApi();
        setAuth(next);
      } catch {
        clearAuth();
        setAuth(null);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkAndRefresh();
    };

    window.addEventListener("focus", checkAndRefresh);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("focus", checkAndRefresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: auth?.user ?? null,
      ready,
      login: async (email: string, password: string) => {
        const next = await loginApi(email, password);
        setAuth(next);
      },
      loginWithGoogle: async (credential: string) => {
        const next = await loginWithGoogleApi(credential);
        setAuth(next);
      },
      logout: () => {
        clearAuth();
        setAuth(null);
      },
    }),
    [auth, ready]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
