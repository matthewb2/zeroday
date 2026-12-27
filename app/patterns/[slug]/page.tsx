"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CodeLine, VulnerabilityPattern, deletePattern, fetchPatternBySlug, SEVERITY_BADGE_CLASS, SEVERITY_LABELS } from "@/lib/patterns";
import { formatKstDate } from "@/lib/dateFormat";
import { LocalTutorialSection } from "@/components/LocalTutorialSection";
import { useAuth } from "@/components/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { PatternComments } from "@/components/PatternComments";

type ViewMode = "split" | "vuln" | "patched";

function CodePanel({
  title,
  badgeText,
  tone,
  lines,
  selectedNote,
  onSelectLine,
}: {
  title: string;
  badgeText: string;
  tone: "vuln" | "patch";
  lines: CodeLine[];
  selectedNote: { side: "vuln" | "patch"; line: CodeLine } | null;
  onSelectLine: (side: "vuln" | "patch", line: CodeLine) => void;
}) {
  const isVuln = tone === "vuln";
  return (
    <div
      className={`rounded-xl border p-4 space-y-3 max-sm:rounded-none max-sm:border-x-0 max-sm:px-0 ${
        isVuln ? "border-rose-200 bg-white" : "border-emerald-200 bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          className={`text-sm font-bold ${
            isVuln ? "text-rose-700" : "text-emerald-700"
          }`}
        >
          {title}
        </h2>
        <span
          className={`rounded px-2 py-0.5 text-xs font-semibold ${
            isVuln
              ? "bg-rose-100 text-rose-800"
              : "bg-emerald-100 text-emerald-800"
          }`}
        >
          {badgeText}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100 max-sm:rounded-none">
        {lines.map((item) => {
          const isHighlighted =
            (isVuln && item.highlight === "vuln") ||
            (!isVuln && item.highlight === "patch");
          const isSelected =
            selectedNote?.side === tone && selectedNote?.line.line === item.line;

          return (
            <button
              key={item.line}
              type="button"
              onClick={() => onSelectLine(tone, item)}
              className={`flex w-full items-start gap-3 rounded px-2 py-1 text-left transition max-sm:rounded-none ${
                isHighlighted
                  ? isVuln
                    ? "bg-rose-950/80 hover:bg-rose-900/80"
                    : "bg-emerald-950/80 hover:bg-emerald-900/80"
                  : "hover:bg-slate-900"
              } ${isSelected ? "ring-1 ring-amber-400" : ""}`}
            >
              <span className="w-5 shrink-0 select-none text-slate-500">
                {item.line}
              </span>
              <span className="whitespace-pre-wrap break-all">{item.code}</span>
            </button>
          );
        })}
      </div>

      {selectedNote && selectedNote.side === tone && (
        <div
          className={`rounded-lg border p-3 text-xs leading-relaxed ${
            isVuln
              ? "border-rose-200 bg-rose-50 text-rose-950"
              : "border-emerald-200 bg-emerald-50 text-emerald-950"
          }`}
        >
          <p className="font-bold">{selectedNote.line.line}번 줄 해설</p>
          <p className="mt-1">
            {selectedNote.line.note ??
              (isVuln
                ? "이 줄의 입력 흐름과 변수 처리 방식을 점검하세요."
                : "입력값을 안전하게 분리·검증하여 취약점을 차단합니다.")}
          </p>
        </div>
      )}
    </div>
  );
}

export default function PatternDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const router = useRouter();
  const { user } = useAuth();

  const [pattern, setPattern] = useState<VulnerabilityPattern | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [selectedNote, setSelectedNote] = useState<{
    side: "vuln" | "patch";
    line: CodeLine;
  } | null>(null);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setError("패턴 slug가 없습니다.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPattern(null);
    setSelectedNote(null);

    fetchPatternBySlug(slug)
      .then((data) => {
        if (cancelled) return;
        setPattern(data);
        const firstVuln = data.vulnerableLines.find((l) => l.highlight === "vuln");
        if (firstVuln) {
          setSelectedNote({ side: "vuln", line: firstVuln });
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : "패턴 데이터를 불러오지 못했습니다.";
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleSelectLine = (side: "vuln" | "patch", line: CodeLine) => {
    setSelectedNote({ side, line });
  };

  const canManage =
    !!user &&
    !!pattern &&
    (user.type === "admin" || (pattern.authorId != null && user._id === pattern.authorId));

  const handleDelete = async () => {
    if (!pattern || !canManage) return;
    if (!window.confirm("이 게시글을 삭제하시겠습니까?")) return;
    setDeleting(true);
    try {
      await deletePattern(pattern.slug);
      router.push("/");
    } catch (e) {
      const message = e instanceof Error ? e.message : "삭제에 실패했습니다.";
      setError(message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <>
        <SiteHeader />
        <main className="min-h-screen bg-slate-50 p-8 text-sm text-slate-700">
          백엔드에서 패턴 상세 데이터를 불러오는 중...
        </main>
      </>
    );
  }

  if (error || !pattern) {
    return (
      <>
        <SiteHeader />
        <main className="min-h-screen bg-slate-50 p-8 text-sm text-slate-700 space-y-3">
          <p>{error ?? "표시할 패턴 데이터가 없습니다."}</p>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-slate-50 text-slate-900 max-sm:bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 max-sm:py-4 max-sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div />
            <div className="flex items-center gap-2">
            {canManage && (
              <>
                <Link
                  href={`/patterns/${slug}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <i className="bi bi-pencil-square" aria-hidden="true" />
                  수정하기
                </Link>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                >
                  <i className="bi bi-trash" aria-hidden="true" />
                  {deleting ? "삭제 중..." : "삭제하기"}
                </button>
              </>
            )}
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  viewMode === "split"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                나란히 비교
              </button>
              <button
                type="button"
                onClick={() => setViewMode("vuln")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  viewMode === "vuln"
                    ? "bg-rose-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                취약 코드만
              </button>
              <button
                type="button"
                onClick={() => setViewMode("patched")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  viewMode === "patched"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                방어 코드만
              </button>
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3 max-sm:rounded-none max-sm:border-0 max-sm:shadow-none max-sm:px-0 max-sm:py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span className={`rounded px-2.5 py-0.5 ${SEVERITY_BADGE_CLASS[pattern.severity] ?? "bg-slate-100 text-slate-700"}`}>
                {SEVERITY_LABELS[pattern.severity] ?? pattern.severity}
              </span>
              <span className="rounded bg-slate-100 px-2.5 py-0.5 text-slate-800">
                {pattern.language}
              </span>
              <span className="rounded bg-amber-100 px-2.5 py-0.5 text-amber-800">
                {pattern.category}
              </span>
              <span className="rounded bg-slate-900 px-2.5 py-0.5 font-mono text-white">
                {pattern.cveId} / {pattern.cweId}
              </span>
            </div>
            <span className="text-slate-500">
              갱신일: {formatKstDate(pattern.updatedAtUtc, "full")}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {pattern.title}
          </h1>

          <div className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:py-2">
              <p className="text-xs font-bold text-amber-700">1. 취약 원인</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {pattern.summaryCause}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:py-2">
              <p className="text-xs font-bold text-rose-700">2. 발생 결과</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {pattern.summaryEffect}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:py-2">
              <p className="text-xs font-bold text-emerald-700">3. 방어 방법</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {pattern.summaryDefense}
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:py-2">
            <p className="text-xs font-bold text-rose-800">위험 입력 예시</p>
            <p className="mt-1.5 rounded-lg bg-white px-3 py-2 font-mono text-xs text-rose-900 border border-rose-200">
              {pattern.attackExample}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:py-2">
            <p className="text-xs font-bold text-emerald-800">방어 적용 원리</p>
            <p className="mt-1.5 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-emerald-950 border border-emerald-200">
              {pattern.defensePoint}
            </p>
          </div>
        </section>

        <section
          className={`grid gap-5 ${
            viewMode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {(viewMode === "split" || viewMode === "vuln") && (
            <CodePanel
              title="취약한 코드 (VULNERABLE)"
              badgeText="위험 줄 클릭"
              tone="vuln"
              lines={pattern.vulnerableLines}
              selectedNote={selectedNote}
              onSelectLine={handleSelectLine}
            />
          )}

          {(viewMode === "split" || viewMode === "patched") && (
            <CodePanel
              title="방어 적용 코드 (PATCHED)"
              badgeText="안전 줄 클릭"
              tone="patch"
              lines={pattern.patchedLines}
              selectedNote={selectedNote}
              onSelectLine={handleSelectLine}
            />
          )}
        </section>

        {pattern.lab && <LocalTutorialSection lab={pattern.lab} />}

        <PatternComments slug={pattern.slug} />
      </div>
    </main>
    </>
  );
}
