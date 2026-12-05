"use client";

import React, { useState } from "react";
import Link from "next/link";
import { resetPassword, sendPasswordResetCode, verifyPasswordResetCode } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";

type Step = "email" | "code" | "reset" | "done";

export default function FindAccountPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const resetAll = () => {
    setStep("email");
    setEmail("");
    setCode("");
    setResetToken("");
    setNewPassword("");
    setNewPasswordConfirm("");
    setShowNewPassword(false);
    setLoading(false);
    setError(null);
    setInfo(null);
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await sendPasswordResetCode(email.trim());
      setStep("code");
      setInfo("인증 코드를 이메일로 발송했습니다. 메일함을 확인해 주세요.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "인증 메일 발송에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const result = await verifyPasswordResetCode(email.trim(), code.trim());
      setResetToken(result.resetToken ?? "");
      setStep("reset");
      setInfo("이메일 인증이 완료되었습니다. 새 비밀번호를 설정해 주세요.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "인증에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (newPassword.length < 8) {
      setError("비밀번호는 8자 이상이어야 합니다.");
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim(), resetToken, newPassword);
      setStep("done");
      setInfo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "비밀번호 재설정에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none";

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
          <div className="mb-6">
            <Link href="/login" className="text-sm font-semibold text-slate-700 hover:text-slate-950">
              ← 로그인으로 돌아가기
            </Link>
          </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-1">
            <p className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              ZeroDayNet
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">비밀번호 찾기</h1>
            <p className="text-sm text-slate-600">가입한 이메일로 인증 코드를 받아 비밀번호를 재설정합니다.</p>
          </div>

          {step === "email" && (
            <form onSubmit={handleSendCode} className="mt-6 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">이메일</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={inputClass}
                  placeholder="가입한 이메일을 입력하세요"
                  autoComplete="email"
                />
              </label>
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {loading ? "발송 중..." : "인증 코드 받기"}
              </button>
            </form>
          )}

          {step === "code" && (
            <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <span className="font-semibold">{email}</span> 로 인증 코드를 보냈습니다.
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">인증 코드</span>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  className={inputClass}
                  placeholder="6자리 인증 코드"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setStep("email"); setCode(""); setInfo(null); setError(null); }} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  뒤로
                </button>
                <button type="submit" disabled={loading} className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                  {loading ? "확인 중..." : "인증 확인"}
                </button>
              </div>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">새 비밀번호</span>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className={`${inputClass} pr-11`}
                    placeholder="8자 이상"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-900"
                    aria-label={showNewPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                  >
                    {showNewPassword ? (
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
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">새 비밀번호 확인</span>
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  required
                  minLength={8}
                  className={inputClass}
                  placeholder="비밀번호를 다시 입력하세요"
                  autoComplete="new-password"
                />
              </label>
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {loading ? "재설정 중..." : "비밀번호 재설정"}
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                비밀번호가 성공적으로 재설정되었습니다. 새 비밀번호로 로그인해 주세요.
              </div>
              <div className="flex gap-2">
                <Link href="/login" className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800">
                  로그인하러 가기
                </Link>
                <button type="button" onClick={resetAll} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  다시 하기
                </button>
              </div>
            </div>
          )}

          {info && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              {info}
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}
        </section>
      </div>
    </main>
    </>
  );
}
