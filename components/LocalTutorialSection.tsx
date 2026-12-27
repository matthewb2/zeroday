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
    <section className="space-y-5 sm:space-y-6 sm:rounded-2xl sm:border sm:border-slate-200 sm:bg-white sm:p-6 sm:shadow-xs">
      <div className="border-b border-slate-200 pb-3 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:border-slate-100 sm:pb-4">
        <div>
          <p className="text-xs font-semibold text-slate-500 sm:inline-block sm:rounded-full sm:bg-slate-900 sm:px-2.5 sm:py-0.5 sm:text-white">로컬 PC 실습 튜토리얼</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 sm:mt-2 sm:text-xl">
            내 PC에서 직접 재현하고 방어 결과 확인하기
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-600 sm:mt-0 sm:rounded-lg sm:bg-slate-100 sm:px-3 sm:py-1.5 sm:font-medium">
          준비물: {lab.prerequisites}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-3 sm:gap-2">
            {lab.workspaceFiles.map((file, idx) => (
              <button
                key={file.filename}
                type="button"
                onClick={() => {
                  setActiveFileIdx(idx);
                  setCopied(false);
                }}
                className={`font-mono text-xs font-semibold transition ${
                  activeFileIdx === idx
                    ? "border-b-2 border-slate-900 pb-1 text-slate-900 sm:rounded-lg sm:border-b-0 sm:bg-slate-900 sm:px-3 sm:py-1.5 sm:text-white"
                    : "border-b-2 border-transparent pb-1 text-slate-500 hover:text-slate-800 sm:rounded-lg sm:border-b-0 sm:bg-slate-100 sm:px-3 sm:py-1.5 sm:text-slate-700 sm:hover:bg-slate-200"
                }`}
              >
                {file.filename}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 sm:rounded-lg sm:border sm:border-slate-300 sm:bg-white sm:px-3 sm:py-1.5 sm:hover:bg-slate-50"
            aria-label={copied ? "복사됨" : "코드 복사"}
            title={copied ? "복사됨" : "코드 복사"}
          >
            <i className={copied ? "bi bi-clipboard-check" : "bi bi-clipboard"} aria-hidden="true" />
            <span className="sm:inline">{copied ? "복사됨" : "코드 복사"}</span>
          </button>
        </div>

        <pre className="overflow-x-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 sm:rounded-xl">
          <code>{currentFile?.content}</code>
        </pre>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">단계별 실습 절차</h3>
        <ol className="space-y-4 sm:space-y-3">
          {lab.steps.map((step) => (
            <li
              key={step.stepNumber}
              className="space-y-1.5 border-l-2 border-slate-200 pl-4 sm:space-y-2 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-slate-50 sm:p-4 sm:pl-4"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-700 sm:flex sm:h-6 sm:w-6 sm:items-center sm:justify-center sm:rounded-full sm:bg-rose-600 sm:text-white">
                  <span className="sm:hidden">{step.stepNumber}.</span>
                  <span className="hidden sm:inline">{step.stepNumber}</span>
                </span>
                <span className="text-sm font-bold text-slate-900">{step.title}</span>
              </div>

              <p className="text-xs text-slate-800">
                <span className="font-semibold">실행 방법:</span>{" "}
                <span className="font-mono text-slate-950">{step.commandOrAction}</span>
              </p>

              <div className="bg-slate-950 px-3 py-2 font-mono text-xs text-emerald-300 sm:rounded-lg">
                기대 출력: {step.expectedOutput}
              </div>

              <p className="text-xs text-slate-600">
                <strong className="text-slate-800">확인 포인트:</strong> {step.checkPoint}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {lab.screenshots && lab.screenshots.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">스크린샷</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
            {lab.screenshots.map((s, idx) => (
              <figure
                key={`${s.path}-${idx}`}
                className="space-y-1.5 sm:space-y-2 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-slate-50 sm:p-3"
              >
                <img
                  src={s.path}
                  alt={s.name}
                  className="max-h-80 w-full border border-slate-200 bg-white object-contain sm:rounded-lg sm:border-0"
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

      <div className="border-l-4 border-emerald-500 pl-4 text-xs text-emerald-950 sm:rounded-xl sm:border sm:border-emerald-200 sm:border-l-4 sm:bg-emerald-50/70 sm:p-4 sm:pl-4">
        <p className="font-bold text-emerald-800">방어 완료 검증 기준</p>
        <p className="mt-1 leading-relaxed">{lab.patchVerification}</p>
      </div>
    </section>
  );
}
