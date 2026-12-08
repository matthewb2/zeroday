"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchPatterns, VulnerabilityPattern, SEVERITY_BADGE_CLASS, SEVERITY_LABELS } from "@/lib/patterns";
import { formatKstDate } from "@/lib/dateFormat";
import { useAuth } from "@/components/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";


function getMatchedSnippet(pattern: VulnerabilityPattern, query: string): string {
  const q = query.trim().toLowerCase();
  if (q) {
    const lineMatch = pattern.vulnerableLines.find((l) =>
      l.code.toLowerCase().includes(q)
    );
    if (lineMatch) return `L${lineMatch.line}: ${lineMatch.code.trim()}`;
  }
  const highlighted = pattern.vulnerableLines.find((l) => l.highlight === "vuln");
  return highlighted
    ? `L${highlighted.line}: ${highlighted.code.trim()}`
    : pattern.vulnerableLines[0]?.code.trim() ?? "";
}

export default function ZeroDayNetHomePage() {
  const { user } = useAuth();
  const [patterns, setPatterns] = useState<VulnerabilityPattern[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [selectedLang, setSelectedLang] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchPatterns()
      .then((data) => {
        if (!cancelled) {
          setPatterns(data);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          const message = e instanceof Error ? e.message : "패턴 데이터를 불러오지 못했습니다.";
          setError(message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const languages = useMemo(() => {
    const set = new Set(patterns.map((p) => p.language));
    return ["ALL", ...Array.from(set)];
  }, [patterns]);

  const categories = useMemo(() => {
    const set = new Set(patterns.map((p) => p.category));
    return ["ALL", ...Array.from(set)];
  }, [patterns]);

  const filteredPatterns = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patterns.filter((item) => {
      const langOk = selectedLang === "ALL" || item.language === selectedLang;
      const catOk = selectedCategory === "ALL" || item.category === selectedCategory;
      if (!langOk || !catOk) return false;
      if (!q) return true;

      const haystack = [
        item.title,
        item.cveId,
        item.cweId,
        item.language,
        item.category,
        item.summaryCause,
        item.summaryDefense,
        ...item.tags,
        ...item.vulnerableLines.map((l) => l.code),
        ...item.patchedLines.map((l) => l.code),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [patterns, query, selectedLang, selectedCategory]);

  return (
    <>
      <SiteHeader />

      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
          {/* 브랜드 헤더 */}
          <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                <i className="bi bi-shield-lock" aria-hidden="true" />
                제로데이넷(ZeroDayNet) · 취약 코드 &amp; 방어 패턴 탐색기
              </span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <i className="bi bi-database" aria-hidden="true" />
                  총 {patterns.length}개 패턴 등록됨
                </span>
                {user && (
                  <Link
                    href="/patterns/new"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <i className="bi bi-plus-circle" aria-hidden="true" />
                    새 취약점 등록
                  </Link>
                )}
              </div>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              왜 취약한 코드가 뚫리는지, 어떻게 고쳐야 하는지 한눈에 찾으세요
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              CVE/CWE 번호, 언어, 취약 유형 또는 코드 키워드(예: PreparedStatement, strcpy, ../, SSRF)로 검색해 취약 코드와 방어 코드를 즉시 비교할 수 있습니다.
            </p>

            {/* 검색 입력창 */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <i className="bi bi-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="검색어 입력 (예: SQLI, strcpy, CVE-2024, resolve, XSS)"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
              {(query || selectedLang !== "ALL" || selectedCategory !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedLang("ALL");
                    setSelectedCategory("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                  필터 초기화
                </button>
              )}
            </div>

            {/* 언어 필터 */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <i className="bi bi-code-slash" aria-hidden="true" />
                언어:
              </span>
              {languages.map((lang) => {
                const active = selectedLang === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLang(lang)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {lang === "ALL" ? "전체 언어" : lang}
                  </button>
                );
              })}
            </div>

            {/* 취약점 유형 필터 */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <i className="bi bi-bug" aria-hidden="true" />
                유형:
              </span>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-rose-600 text-white"
                        : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                    }`}
                  >
                    {cat === "ALL" ? "전체 유형" : cat}
                  </button>
                );
              })}
            </div>
          </header>

          {/* 검색 결과 카운트 */}
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <i className="bi bi-list-ul" aria-hidden="true" />
              검색 결과 <strong className="text-slate-900">{filteredPatterns.length}</strong>건
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <i className="bi bi-hand-index" aria-hidden="true" />
              카드를 클릭해 상세 코드 비교 보기
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <i className="bi bi-hourglass-split" aria-hidden="true" />
                백엔드에서 패턴 데이터를 불러오는 중...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-10 text-center">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-rose-800">
                <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                데이터를 불러오지 못했습니다.
              </p>
              <p className="mt-1 text-xs text-rose-700">{error}</p>
              <p className="mt-2 text-xs text-slate-600">
                백엔드 서버(`http://localhost:8000`) 실행 상태와 CORS 설정을 확인하세요.
              </p>
            </div>
          ) : filteredPatterns.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <i className="bi bi-search" aria-hidden="true" />
                조건에 맞는 취약 패턴이 없습니다.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                검색어를 줄이거나 언어/유형 필터를 전체로 돌려보세요.
              </p>
            </div>
          ) : (
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredPatterns.map((item) => (
                <Link
                  key={item.slug}
                  href={`/patterns/${item.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-400 hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <span className={`rounded px-2 py-0.5 ${SEVERITY_BADGE_CLASS[item.severity] ?? "bg-slate-100 text-slate-700"}`}>
                          {SEVERITY_LABELS[item.severity] ?? item.severity}
                        </span>
                        {item.category && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">
                          {item.category}
                        </span>
                        )
                        }
                      </div>
                      <span className="font-mono text-slate-500">
                        {item.cveId} · {item.cweId}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-rose-700 transition">
                      {item.title}
                    </h2>

                    <div className="space-y-1 text-xs text-slate-700">
                      <p>
                        <span className="font-semibold text-rose-700">취약 원인: </span>
                        {item.summaryCause}
                      </p>
                      <p>
                        <span className="font-semibold text-emerald-700">방어 핵심: </span>
                        {item.summaryDefense}
                      </p>
                    </div>

                    {/* 취약 코드 발췌 스니펫 */}
                    <div className="overflow-x-auto rounded-lg border border-rose-200 bg-slate-950 px-3 py-2 font-mono text-xs text-rose-200">
                      {getMatchedSnippet(item, query)}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <i className="bi bi-calendar3" aria-hidden="true" />
                      업데이트: {formatKstDate(item.updatedAtUtc, "full")}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 group-hover:translate-x-0.5 transition">
                      비교 보기
                      <i className="bi bi-arrow-right" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
