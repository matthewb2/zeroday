"use client";

import React, { useState } from "react";
import { VulnerabilityLab } from "@/lib/patterns";

export function LocalTutorialSection({ lab }: { lab: VulnerabilityLab }) {
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const currentFile = lab.workspaceFiles[activeFileIdx];

  const handleCopy = async () => {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <span className="inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
            로컬 PC 실습 튜토리얼
          </span>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            내 PC에서 직접 재현하고 방어 효과 확인하기
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
          준비물: {lab.prerequisites}
        </span>
      </div>

      {/* 실습 코드 파일 탭 & 복사 */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {lab.workspaceFiles.map((file, idx) => (
              <button
                key={file.filename}
                type="button"
                onClick={() => {
                  setActiveFileIdx(idx);
                  setCopied(false);
                }}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition ${
                  activeFileIdx === idx
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {file.filename}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            aria-label={copied ? "복사됨" : "코드 복사"}
            title={copied ? "복사됨" : "코드 복사"}
          >
            <i className={copied ? "bi bi-clipboard-check" : "bi bi-clipboard"} aria-hidden="true" />
            <span className="sr-only">{copied ? "복사됨" : "코드 복사"}</span>
          </button>
        </div>

        <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          <code>{currentFile?.content}</code>
        </pre>
      </div>

      {/* 단계별 진행 가이드 */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">단계별 실습 절차</h3>
        <ol className="space-y-3">
          {lab.steps.map((step) => (
            <li
              key={step.stepNumber}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">
                  {step.stepNumber}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {step.title}
                </span>
              </div>

              <p className="text-xs font-medium text-slate-800">
                실행 방법: <span className="font-mono text-slate-950">{step.commandOrAction}</span>
              </p>

              <div className="rounded-lg bg-slate-950 px-3 py-2 font-mono text-xs text-emerald-300">
                기대 출력: {step.expectedOutput}
              </div>

              <p className="text-xs text-slate-600">
                <strong className="text-slate-800">확인 포인트:</strong> {step.checkPoint}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* 스크린샷 */}
      {lab.screenshots && lab.screenshots.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">스크린샷</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {lab.screenshots.map((s, idx) => (
              <figure key={`${s.path}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <img
                  src={s.path}
                  alt={s.name}
                  className="max-h-80 w-full rounded-lg object-contain bg-white"
                  loading="lazy"
                />
                <figcaption className="truncate text-xs text-slate-600" title={s.name}>
                  {s.name}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {/* 최종 방어 검증 기준 */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
        <p className="font-bold text-emerald-800">방어 완료 검증 기준</p>
        <p className="mt-1 leading-relaxed">{lab.patchVerification}</p>
      </div>
    </section>
  );
}