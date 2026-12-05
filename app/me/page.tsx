"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";

export default function MePage() {
  const router = useRouter();
  const { user, ready } = useAuth();

  useEffect(() => {
    if (ready && !user) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  if (!ready) {
    return (
      <>
        <SiteHeader />
        <main className="min-h-screen bg-slate-50 p-8 text-sm text-slate-700">로딩 중...</main>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <SiteHeader />
        <main className="min-h-screen bg-slate-50 p-8 text-sm text-slate-700">로그인 페이지로 이동합니다...</main>
      </>
    );
  }

  const typeLabel = user.type === "admin" ? "관리자" : "일반 회원";

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="space-y-1">
              <p className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                내 정보
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{user.name}</h1>
              <p className="text-sm text-slate-600">로그인한 회원 정보를 확인할 수 있습니다.</p>
            </div>

            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                <dt className="font-semibold text-slate-600">이름</dt>
                <dd className="col-span-2 text-slate-900">{user.name || "-"}</dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                <dt className="font-semibold text-slate-600">이메일</dt>
                <dd className="col-span-2 text-slate-900">{user.email || "-"}</dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                <dt className="font-semibold text-slate-600">회원 유형</dt>
                <dd className="col-span-2 text-slate-900">{typeLabel}</dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                <dt className="font-semibold text-slate-600">로그인 방식</dt>
                <dd className="col-span-2 text-slate-900">{user.loginType || "email"}</dd>
              </div>
              {user.phone && (
                <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                  <dt className="font-semibold text-slate-600">전화번호</dt>
                  <dd className="col-span-2 text-slate-900">{user.phone}</dd>
                </div>
              )}
              {user.address && (
                <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                  <dt className="font-semibold text-slate-600">주소</dt>
                  <dd className="col-span-2 text-slate-900">{user.address}</dd>
                </div>
              )}
              <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                <dt className="font-semibold text-slate-600">회원 ID</dt>
                <dd className="col-span-2 text-slate-900">{user._id}</dd>
              </div>
              {user.createdAt && (
                <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                  <dt className="font-semibold text-slate-600">가입일</dt>
                  <dd className="col-span-2 text-slate-900">{user.createdAt}</dd>
                </div>
              )}
            </dl>
          </section>
        </div>
      </main>
    </>
  );
}
