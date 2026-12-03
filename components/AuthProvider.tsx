"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AuthState,
  AuthUser,
  clearAuth,
  getStoredAuth,
  login as loginApi,
  loginWithGoogle as loginWithGoogleApi,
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
    setAuth(getStoredAuth());
    setReady(true);
  }, []);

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
