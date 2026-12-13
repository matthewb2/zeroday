"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";
import {
  fetchMyPatterns,
  VulnerabilityPattern,
  SEVERITY_BADGE_CLASS,
  SEVERITY_LABELS,
} from "@/lib/patterns";
import { formatKstDate } from "@/lib/dateFormat";

export default function MePage() {
  const router = useRouter();
  const { user, ready } = useAuth();

  const [showPosts, setShowPosts] = useState(false);
  const [posts, setPosts] = useState<VulnerabilityPattern[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [postsLoaded, setPostsLoaded] = useState(false);

  useEffect(() => {
    if (ready && !user) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  const handleTogglePosts = async () => {
    const next = !showPosts;
    setShowPosts(next);
    if (next && !postsLoaded) {
      setPostsLoading(true);
      setPostsError(null);
      try {
        const data = await fetchMyPatterns();
        setPosts(data);
        setPostsLoaded(true);
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "내가 쓴 글을 불러오지 못했습니다.";
        setPostsError(message);
      } finally {
        setPostsLoading(false);
      }
    }
  };

  const handleRefreshPosts = async () => {
    setPostsLoading(true);
    setPostsError(null);
    try {
      const data = await fetchMyPatterns();
      setPosts(data);
      setPostsLoaded(true);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "내가 쓴 글을 불러오지 못했습니다.";
      setPostsError(message);
    } finally {
      setPostsLoading(false);
    }
  };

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

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTogglePosts}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 transition"
              >
                <i className="bi bi-journal-text" aria-hidden="true" />
                {showPosts ? "내가 쓴 글 숨기기" : "내가 쓴 글 보기"}
              </button>
              {showPosts && (
                <button
                  type="button"
                  onClick={handleRefreshPosts}
                  disabled={postsLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition disabled:opacity-60"
                >
                  <i className="bi bi-arrow-clockwise" aria-hidden="true" />
                  새로고침
                </button>
              )}
            </div>
          </section>

          {showPosts && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">내가 쓴 글</h2>
                  <p className="text-sm text-slate-600">내가 등록한 취약점 패턴 목록입니다.</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  총 {posts.length}개
                </span>
              </div>

              {postsLoading ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-700">
                  <span className="inline-flex items-center gap-2">
                    <i className="bi bi-hourglass-split" aria-hidden="true" />
                    내가 쓴 글을 불러오는 중...
                  </span>
                </div>
              ) : postsError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
                  <p className="inline-flex items-center gap-2 text-sm font-medium text-rose-800">
                    <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                    불러오기에 실패했습니다.
                  </p>
                  <p className="mt-1 text-xs text-rose-700">{postsError}</p>
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
                  <p className="text-sm font-medium text-slate-700">아직 작성한 글이 없습니다.</p>
                  <p className="mt-1 text-xs text-slate-500">새 취약점 패턴을 등록하면 여기에서 확인할 수 있습니다.</p>
                  <Link
                    href="/patterns/new"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <i className="bi bi-plus-circle" aria-hidden="true" />
                    새 패턴 등록
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {posts.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`/patterns/${item.slug}`}
                        className="block px-4 py-4 hover:bg-slate-50 transition"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                  SEVERITY_BADGE_CLASS[item.severity] ?? "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {SEVERITY_LABELS[item.severity] ?? item.severity}
                              </span>
                              {item.category && (
                                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  {item.category}
                                </span>
                              )}
                              <span className="font-mono text-[11px] text-slate-500">
                                {item.cveId || "-"} · {item.cweId || "-"}
                              </span>
                            </div>
                            <p className="font-semibold text-slate-900">{item.title || item.slug}</p>
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {item.summaryCause || "요약 정보가 없습니다."}
                            </p>
                          </div>
                          <div className="shrink-0 text-right text-xs text-slate-500">
                            <p className="inline-flex items-center gap-1">
                              <i className="bi bi-calendar3" aria-hidden="true" />
                              {formatKstDate(item.updatedAtUtc, "full")}
                            </p>
                            <p className="mt-2 inline-flex items-center gap-1 font-medium text-rose-700">
                              자세히 보기
                              <i className="bi bi-arrow-right" aria-hidden="true" />
                            </p>
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
