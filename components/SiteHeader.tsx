"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export function ZeroDayNetShieldLogo() {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="제로데이넷 방패 로고"
        className="shrink-0"
      >
        <path
          d="M18 3.5L30.5 8.5V17.8C30.5 25.4 25.2 31.6 18 33.5C10.8 31.6 5.5 25.4 5.5 17.8V8.5L18 3.5Z"
          fill="#0F172A"
        />
        <circle cx="18" cy="17" r="5.2" stroke="#F43F5E" strokeWidth="2.1" />
        <line x1="16.2" y1="19.6" x2="19.8" y2="14.4" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
        <circle cx="18" cy="26.5" r="1.8" fill="#10B981" />
      </svg>
      <div className="flex items-baseline gap-1.5">
        <span className="text-lg font-extrabold tracking-tight text-slate-900">제로데이넷</span>
        <span className="font-mono text-xs font-bold text-rose-600">ZeroDayNet</span>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const { user, ready, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="focus:outline-none">
          <ZeroDayNetShieldLogo />
        </Link>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="hidden sm:inline text-slate-500">Zero-Infra CVE &amp; Patch Patterns</span>
          {ready && user ? (
            <>
              <Link
                href="/me"
                className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 hover:bg-slate-200"
                title="내 정보 보기"
              >
                {user.name}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                로그아웃
              </button>
            </>
          ) : ready ? (
            <>
              <Link
                href="/signup"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                회원가입
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800"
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
