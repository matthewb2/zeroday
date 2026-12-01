"use client";

import React from "react";
import Link from "next/link";
import { ZeroDayNetShieldLogo } from "@/components/ZeroDayNetShieldLogo";
import { useAuth } from "@/components/AuthProvider";

export function Navbar() {
  const { user, ready, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="focus:outline-none">
          <ZeroDayNetShieldLogo />
        </Link>

        <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-slate-600">
          <Link href="/" className="hover:text-slate-950 transition">
            취약 패턴 검색
          </Link>
          {ready && user ? (
            <>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
              >
                로그아웃
              </button>
            </>
          ) : ready ? (
            <>
              <Link
                href="/signup"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
              >
                회원가입
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white hover:bg-slate-800"
              >
                로그인
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
