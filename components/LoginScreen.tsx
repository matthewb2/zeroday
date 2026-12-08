"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

declare global {
  interface Window {
    google?: any;
  }
}

export function LoginScreen() {
  const { login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!googleClientId) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) {
            setError("Google 인증 응답을 받지 못했습니다.");
            return;
          }
          setError(null);
          setGoogleLoading(true);
          try {
            await loginWithGoogle(response.credential);
          } catch (err) {
            const message =
              err instanceof Error ? err.message : "Google 로그인에 실패했습니다.";
            setError(message);
          } finally {
            setGoogleLoading(false);
          }
        },
      });
      const width = Math.floor(googleBtnRef.current.getBoundingClientRect().width) || 360;
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width,
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "left",
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", initGoogle);
      return () => existing.removeEventListener("load", initGoogle);
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
  }, [googleClientId, loginWithGoogle]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      const message = err instanceof Error ? err.message : "로그인에 실패했습니다.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8f4f9] text-slate-900 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#4A154B] text-white shadow-sm">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M8.5 2.5a1.5 1.5 0 0 0 0 3H10V4a1.5 1.5 0 0 0-1.5-1.5Z" fill="#E01E5A"/>
              <path d="M10 8.5H8.5a1.5 1.5 0 1 0 0 3H10v-3Z" fill="#E01E5A"/>
              <path d="M21.5 8.5a1.5 1.5 0 0 0-3 0V10H20a1.5 1.5 0 0 0 1.5-1.5Z" fill="#36C5F0"/>
              <path d="M15.5 10V8.5a1.5 1.5 0 1 0-3 0V10h3Z" fill="#36C5F0"/>
              <path d="M15.5 21.5a1.5 1.5 0 0 0 0-3H14V20a1.5 1.5 0 0 0 1.5 1.5Z" fill="#2EB67D"/>
              <path d="M14 15.5h1.5a1.5 1.5 0 1 0 0-3H14v3Z" fill="#2EB67D"/>
              <path d="M2.5 15.5a1.5 1.5 0 0 0 3 0V14H4a1.5 1.5 0 0 0-1.5 1.5Z" fill="#ECB22E"/>
              <path d="M8.5 14v1.5a1.5 1.5 0 1 0 3 0V14h-3Z" fill="#ECB22E"/>
            </svg>
          </div>
          <p className="text-sm font-semibold text-[#4A154B]">ZeroDayNet</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            로그인
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            워크스페이스에 로그인하고 팀과 함께 취약점을 공유하세요.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="space-y-3">
            {googleClientId ? (
              <div className="space-y-2">
                <div ref={googleBtnRef} className="w-full min-h-[44px]" />
                {googleLoading && (
                  <p className="text-xs text-slate-500">Google 로그인 처리 중...</p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Google 로그인을 사용하려면{" "}
                <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> 환경 변수를 설정하세요.
              </div>
            )}

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-xs text-slate-500">또는 이메일로 로그인</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">이메일</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4A154B] focus:outline-none focus:ring-2 focus:ring-[#4A154B]/10"
                placeholder="name@work-email.com"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">비밀번호</span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4A154B] focus:outline-none focus:ring-2 focus:ring-[#4A154B]/10"
                  placeholder="비밀번호"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-900"
                  aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                  title={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                >
                  <i className={showPassword ? "bi bi-eye-slash" : "bi bi-eye"} aria-hidden="true" />
                </button>
              </div>
            </label>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full rounded-lg bg-[#4A154B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3b113c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "로그인 중..." : "이메일로 로그인"}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-500">
            <Link href="/find-account" className="font-semibold text-[#4A154B] hover:underline">
              비밀번호 찾기
            </Link>
            <p>
              계정이 없으신가요?{" "}
              <Link href="/signup" className="font-semibold text-[#4A154B] hover:underline">
                회원가입
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          로그인하면 ZeroDayNet 워크스페이스에 참여합니다.
        </p>
      </div>
    </main>
  );
}
