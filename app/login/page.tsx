"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

declare global {
  interface Window {
    google?: any;
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { user, ready, login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (ready && user) {
      router.replace("/");
    }
  }, [ready, user, router]);

  useEffect(() => {
    if (!googleClientId || !ready || user) return;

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
            router.push("/");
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
  }, [googleClientId, ready, user, loginWithGoogle, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.push("/");
    } catch (err) {
      const message = err instanceof Error ? err.message : "로그인에 실패했습니다.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="mb-6">
          <Link href="/" className="text-sm font-semibold text-slate-700 hover:text-slate-950">
            ← 홈으로 돌아가기
          </Link>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-1">
            <p className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              ZeroDayNet
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">로그인</h1>
            <p className="text-sm text-slate-600">계정으로 로그인하거나 Google로 계속하세요.</p>
          </div>

          <div className="mt-6 space-y-3">
            {googleClientId ? (
              <div className="space-y-2">
                <div ref={googleBtnRef} className="w-full min-h-[44px]" />
                {googleLoading && (
                  <p className="text-xs text-slate-500">Google 로그인 처리 중...</p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Google 로그인을 사용하려면 <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> 환경 변수를 설정하세요.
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
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                placeholder="u1@market.com"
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  placeholder="비밀번호"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-900"
                  aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                  title={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.58 10.58a2 2 0 002.83 2.83M9.88 5.09A9.77 9.77 0 0112 4.5c5 0 9.27 3.11 11 7.5a11.83 11.83 0 01-4.13 5.19M6.61 6.61C4.62 7.82 3.07 9.62 2 12c1.73 4.39 6 7.5 11 7.5a9.77 9.77 0 004.12-.91" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2 12s3.64-7.5 10-7.5 10 7.5 10 7.5-3.64 7.5-10 7.5S2 12 2 12z" />
                      <circle cx="12" cy="12" r="2.5" />
                    </svg>
                  )}
                </button>
              </div>
            </label>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "로그인 중..." : "로그인"}
            </button>
          </form>

          <div className="mt-4 space-y-2 text-xs text-slate-500">
            <p>
              비밀번호를 잊으셨나요?{" "}
              <Link href="/find-account" className="font-semibold text-slate-900 underline">
                비밀번호 찾기
              </Link>
            </p>
            <p>
              계정이 없으신가요?{" "}
              <Link href="/signup" className="font-semibold text-slate-900 underline">
                회원가입
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
