"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ApiError,
  CodeLine,
  LabFile,
  LabStep,
  LabScreenshot,
  VulnerabilityPattern,
  fetchPatternBySlug,
  updatePattern,
  uploadFiles,
} from "@/lib/patterns";
import { useAuth } from "@/components/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";

type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

const emptyCodeLine = (line: number): CodeLine => ({ line, code: "", highlight: undefined, note: "" });
const emptyLabFile = (): LabFile => ({ filename: "", content: "" });
const emptyLabStep = (stepNumber: number): LabStep => ({
  stepNumber,
  title: "",
  commandOrAction: "",
  expectedOutput: "",
  checkPoint: "",
});

function patternToForm(p: VulnerabilityPattern) {
  return {
    slug: p.slug ?? "",
    title: p.title ?? "",
    cveId: p.cveId ?? "",
    cweId: p.cweId ?? "",
    severity: (p.severity ?? "HIGH") as Severity,
    language: p.language ?? "",
    category: p.category ?? "",
    protocol: p.protocol ?? "",
    targetPort: p.targetPort != null ? String(p.targetPort) : "",
    attackVector: p.attackVector ?? "",
    tags: (p.tags ?? []).join(", "),
    summaryCause: p.summaryCause ?? "",
    summaryEffect: p.summaryEffect ?? "",
    summaryDefense: p.summaryDefense ?? "",
    attackExample: p.attackExample ?? "",
    defensePoint: p.defensePoint ?? "",
  };
}

export default function EditPatternPage() {
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { user, ready } = useAuth();

  const [loadingPattern, setLoadingPattern] = useState(true);
  const [loading, setLoading] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    slug: "",
    title: "",
    cveId: "",
    cweId: "",
    severity: "HIGH" as Severity,
    language: "",
    category: "",
    protocol: "",
    targetPort: "",
    attackVector: "",
    tags: "",
    summaryCause: "",
    summaryEffect: "",
    summaryDefense: "",
    attackExample: "",
    defensePoint: "",
  });

  const [vulnerableLines, setVulnerableLines] = useState<CodeLine[]>([emptyCodeLine(1)]);
  const [patchedLines, setPatchedLines] = useState<CodeLine[]>([emptyCodeLine(1)]);
  const [includeLab, setIncludeLab] = useState(false);
  const [labPrerequisites, setLabPrerequisites] = useState("");
  const [labPatchVerification, setLabPatchVerification] = useState("");
  const [labFiles, setLabFiles] = useState<LabFile[]>([emptyLabFile()]);
  const [labSteps, setLabSteps] = useState<LabStep[]>([emptyLabStep(1)]);
  const [labScreenshots, setLabScreenshots] = useState<LabScreenshot[]>([]);
  const [uploadingScreenshots, setUploadingScreenshots] = useState(false);

  useEffect(() => {
    if (ready && !user) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  useEffect(() => {
    if (!slug || !ready) return;
    if (!user) return;
    let cancelled = false;
    setLoadingPattern(true);
    setError(null);
    fetchPatternBySlug(slug)
      .then((p) => {
        if (cancelled) return;
        const canManage = user.type === "admin" || (p.authorId != null && user._id === p.authorId);
        if (!canManage) {
          setError("작성자 또는 관리자만 수정할 수 있습니다.");
          setBlocked(true);
          setLoadingPattern(false);
          return;
        }
        setForm(patternToForm(p));
        setVulnerableLines(p.vulnerableLines?.length ? p.vulnerableLines : [emptyCodeLine(1)]);
        setPatchedLines(p.patchedLines?.length ? p.patchedLines : [emptyCodeLine(1)]);
        if (p.lab) {
          setIncludeLab(true);
          setLabPrerequisites(p.lab.prerequisites ?? "");
          setLabPatchVerification(p.lab.patchVerification ?? "");
          setLabFiles(p.lab.workspaceFiles?.length ? p.lab.workspaceFiles : [emptyLabFile()]);
          setLabSteps(p.lab.steps?.length ? p.lab.steps : [emptyLabStep(1)]);
          setLabScreenshots(p.lab.screenshots ?? []);
        } else {
          setIncludeLab(false);
          setLabScreenshots([]);
        }
        setLoadingPattern(false);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "패턴을 불러오지 못했습니다.");
          setLoadingPattern(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug, ready, user]);

  const setField = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const updateCodeLine = (kind: "vuln" | "patch", index: number, key: keyof CodeLine, value: string) => {
    const setter = kind === "vuln" ? setVulnerableLines : setPatchedLines;
    setter((prev) =>
      prev.map((line, i) =>
        i !== index
          ? line
          : {
              ...line,
              [key]:
                key === "line"
                  ? Number(value) || 0
                  : key === "highlight"
                    ? value === ""
                      ? undefined
                      : (value as CodeLine["highlight"])
                    : value,
            }
      )
    );
  };

  const addCodeLine = (kind: "vuln" | "patch") => {
    const setter = kind === "vuln" ? setVulnerableLines : setPatchedLines;
    setter((prev) => [...prev, emptyCodeLine(prev.length + 1)]);
  };
  const removeCodeLine = (kind: "vuln" | "patch", index: number) => {
    const setter = kind === "vuln" ? setVulnerableLines : setPatchedLines;
    setter((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
  };
  const updateLabFile = (index: number, key: keyof LabFile, value: string) => {
    setLabFiles((prev) => prev.map((f, i) => (i === index ? { ...f, [key]: value } : f)));
  };
  const updateLabStep = (index: number, key: keyof LabStep, value: string) => {
    setLabSteps((prev) =>
      prev.map((s, i) =>
        i === index ? { ...s, [key]: key === "stepNumber" ? Number(value) || 0 : value } : s
      )
    );
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setUploadingScreenshots(true);
    try {
      const uploaded = await uploadFiles(files);
      setLabScreenshots((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "스크린샷 업로드에 실패했습니다.");
    } finally {
      setUploadingScreenshots(false);
      e.target.value = "";
    }
  };

  const removeScreenshot = (index: number) => {
    setLabScreenshots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!slug) return;
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const tags = form.tags.split(",").map((t) => t.trim()).filter(Boolean);
      const payload = {
        slug: form.slug.trim(),
        title: form.title.trim(),
        cveId: form.cveId.trim(),
        cweId: form.cweId.trim(),
        severity: form.severity,
        language: form.language.trim(),
        category: form.category.trim(),
        protocol: form.protocol.trim() || undefined,
        targetPort: form.targetPort ? Number(form.targetPort) : undefined,
        attackVector: form.attackVector.trim() || undefined,
        tags,
        summaryCause: form.summaryCause.trim(),
        summaryEffect: form.summaryEffect.trim(),
        summaryDefense: form.summaryDefense.trim(),
        attackExample: form.attackExample.trim(),
        defensePoint: form.defensePoint.trim(),
        vulnerableLines: vulnerableLines.map((l) => ({
          line: Number(l.line),
          code: l.code,
          highlight: l.highlight || undefined,
          note: l.note?.trim() || undefined,
        })),
        patchedLines: patchedLines.map((l) => ({
          line: Number(l.line),
          code: l.code,
          highlight: l.highlight || undefined,
          note: l.note?.trim() || undefined,
        })),
        lab: includeLab
          ? {
              prerequisites: labPrerequisites.trim(),
              patchVerification: labPatchVerification.trim(),
              workspaceFiles: labFiles
                .filter((f) => f.filename.trim() || f.content.trim())
                .map((f) => ({ filename: f.filename.trim(), content: f.content })),
              steps: labSteps
                .filter((s) => s.title.trim() || s.commandOrAction.trim())
                .map((s) => ({
                  stepNumber: Number(s.stepNumber),
                  title: s.title.trim(),
                  commandOrAction: s.commandOrAction.trim(),
                  expectedOutput: s.expectedOutput.trim(),
                  checkPoint: s.checkPoint.trim(),
                })),
              screenshots: labScreenshots.map((s) => ({ name: s.name, path: s.path })),
            }
          : undefined,
      };
      const updated = await updatePattern(slug, payload);
      router.push(`/patterns/${updated.slug}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "수정에 실패했습니다.";
      if (err instanceof ApiError && err.fieldErrors) {
        const mapped: Record<string, string> = {};
        for (const [key, val] of Object.entries(err.fieldErrors)) mapped[key] = val?.msg || "잘못된 입력값입니다.";
        setFieldErrors(mapped);
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none";
  const labelClass = "block space-y-1.5";
  const labelTextClass = "text-xs font-semibold text-slate-700";

  if (loadingPattern) {
    return (
      <>
        <SiteHeader />
        <main className="min-h-screen bg-slate-50 p-8 text-sm text-slate-700">패턴을 불러오는 중...</main>
      </>
    );
  }

  if (blocked) {
    return (
      <>
        <SiteHeader />
        <main className="min-h-screen bg-slate-50 p-8 text-sm text-slate-700 space-y-3">
          <p>{error ?? "작성자 또는 관리자만 수정할 수 있습니다."}</p>
          <Link href={`/patterns/${slug}`} className="inline-flex text-sm font-semibold text-slate-900 underline">
            상세 페이지로 돌아가기
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link href={`/patterns/${slug}`} className="text-sm font-semibold text-slate-700 hover:text-slate-950">
              ← 상세로 돌아가기
            </Link>
          </div>

        <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">취약점 수정</p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">취약점 패턴 수정</h1>
          <p className="mt-1.5 text-sm text-slate-600">백엔드 <code className="font-mono">PUT /api/v1/patterns/{slug}</code>로 수정합니다.</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">기본 정보</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className={labelClass}><span className={labelTextClass}>Slug</span><input className={inputClass} value={form.slug} onChange={(e) => setField("slug", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>Title</span><input className={inputClass} value={form.title} onChange={(e) => setField("title", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>CVE ID</span><input className={inputClass} value={form.cveId} onChange={(e) => setField("cveId", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>CWE ID</span><input className={inputClass} value={form.cweId} onChange={(e) => setField("cweId", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>심각도</span>
                <select className={inputClass} value={form.severity} onChange={(e) => setField("severity", e.target.value)}>
                  <option value="CRITICAL">심각 (CRITICAL)</option>
                  <option value="HIGH">높음 (HIGH)</option>
                  <option value="MEDIUM">중간 (MEDIUM)</option>
                  <option value="LOW">낮음 (LOW)</option>
                </select>
              </label>
              <label className={labelClass}><span className={labelTextClass}>Language</span><input className={inputClass} value={form.language} onChange={(e) => setField("language", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>Category</span><input className={inputClass} value={form.category} onChange={(e) => setField("category", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>Tags (쉼표 구분)</span><input className={inputClass} value={form.tags} onChange={(e) => setField("tags", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>Protocol</span><input className={inputClass} value={form.protocol} onChange={(e) => setField("protocol", e.target.value)} /></label>
              <label className={labelClass}><span className={labelTextClass}>Target Port</span><input className={inputClass} type="number" value={form.targetPort} onChange={(e) => setField("targetPort", e.target.value)} /></label>
            </div>
            <label className={labelClass}><span className={labelTextClass}>Attack Vector</span><input className={inputClass} value={form.attackVector} onChange={(e) => setField("attackVector", e.target.value)} /></label>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">요약 / 방어</h2>
            <label className={labelClass}>
              <span className={labelTextClass}>Summary Cause *</span>
              <textarea className={`${inputClass} ${fieldErrors.summaryCause ? "border-rose-400 bg-rose-50" : ""}`} required rows={2} value={form.summaryCause} onChange={(e) => setField("summaryCause", e.target.value)} />
              {fieldErrors.summaryCause && <span className="text-xs text-rose-700">{fieldErrors.summaryCause}</span>}
            </label>
            <label className={labelClass}><span className={labelTextClass}>Summary Effect</span><textarea className={inputClass} rows={2} value={form.summaryEffect} onChange={(e) => setField("summaryEffect", e.target.value)} /></label>
            <label className={labelClass}><span className={labelTextClass}>Summary Defense</span><textarea className={inputClass} rows={2} value={form.summaryDefense} onChange={(e) => setField("summaryDefense", e.target.value)} /></label>
            <label className={labelClass}><span className={labelTextClass}>Attack Example</span><textarea className={inputClass} rows={2} value={form.attackExample} onChange={(e) => setField("attackExample", e.target.value)} /></label>
            <label className={labelClass}><span className={labelTextClass}>Defense Point</span><textarea className={inputClass} rows={2} value={form.defensePoint} onChange={(e) => setField("defensePoint", e.target.value)} /></label>
          </section>

          {(["vuln", "patch"] as const).map((kind) => {
            const lines = kind === "vuln" ? vulnerableLines : patchedLines;
            const title = kind === "vuln" ? "Vulnerable Lines" : "Patched Lines";
            return (
              <section key={kind} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">{title}</h2>
                  <button type="button" onClick={() => addCodeLine(kind)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"><i className="bi bi-plus-lg" aria-hidden="true" />줄 추가</button>
                </div>
                {lines.map((line, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">Line {idx + 1}</span>
                      {lines.length > 1 && <button type="button" onClick={() => removeCodeLine(kind, idx)} className="text-xs text-rose-600 hover:underline">삭제</button>}
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                      <label className={labelClass}><span className={labelTextClass}>line</span><input className={inputClass} type="number" value={line.line} onChange={(e) => updateCodeLine(kind, idx, "line", e.target.value)} /></label>
                      <label className={`${labelClass} md:col-span-3`}><span className={labelTextClass}>highlight</span>
                        <select className={inputClass} value={line.highlight ?? ""} onChange={(e) => updateCodeLine(kind, idx, "highlight", e.target.value)}>
                          <option value="">(none)</option><option value="vuln">vuln</option><option value="patch">patch</option>
                        </select>
                      </label>
                    </div>
                    <label className={labelClass}><span className={labelTextClass}>code</span><textarea className={`${inputClass} font-mono`} rows={2} value={line.code} onChange={(e) => updateCodeLine(kind, idx, "code", e.target.value)} /></label>
                    <label className={labelClass}><span className={labelTextClass}>note</span><input className={inputClass} value={line.note ?? ""} onChange={(e) => updateCodeLine(kind, idx, "note", e.target.value)} /></label>
                  </div>
                ))}
              </section>
            );
          })}

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Lab (선택)</h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={includeLab} onChange={(e) => setIncludeLab(e.target.checked)} />
                Lab 포함
              </label>
            </div>
            {includeLab && (
              <div className="space-y-4">
                <label className={labelClass}><span className={labelTextClass}>Prerequisites</span><textarea className={inputClass} rows={2} value={labPrerequisites} onChange={(e) => setLabPrerequisites(e.target.value)} /></label>
                <label className={labelClass}><span className={labelTextClass}>Patch Verification</span><textarea className={inputClass} rows={2} value={labPatchVerification} onChange={(e) => setLabPatchVerification(e.target.value)} /></label>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={labelTextClass}>Screenshots</span>
                    <label className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 ${uploadingScreenshots ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}>
                      <i className={`bi ${uploadingScreenshots ? "bi-hourglass-split" : "bi-image"}`} aria-hidden="true" />
                      {uploadingScreenshots ? "업로드 중..." : "이미지 첨부"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        disabled={uploadingScreenshots}
                        onChange={handleScreenshotUpload}
                      />
                    </label>
                  </div>
                  {labScreenshots.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {labScreenshots.map((s, idx) => (
                        <div key={`${s.path}-${idx}`} className="rounded-xl border border-slate-200 p-3 space-y-2">
                          <img src={s.path} alt={s.name} className="max-h-48 w-full rounded-lg object-contain bg-slate-50" />
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs text-slate-600" title={s.name}>{s.name}</span>
                            <button type="button" onClick={() => removeScreenshot(idx)} className="shrink-0 text-xs text-rose-600 hover:underline">삭제</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">첨부된 스크린샷이 없습니다.</p>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between"><span className={labelTextClass}>Workspace Files</span><button type="button" onClick={() => setLabFiles((p) => [...p, emptyLabFile()])} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"><i className="bi bi-plus-lg" aria-hidden="true" />파일 추가</button></div>
                  {labFiles.map((f, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-2">
                      <input className={inputClass} placeholder="filename" value={f.filename} onChange={(e) => updateLabFile(idx, "filename", e.target.value)} />
                      <textarea className={`${inputClass} font-mono`} rows={4} placeholder="content" value={f.content} onChange={(e) => updateLabFile(idx, "content", e.target.value)} />
                    </div>
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between"><span className={labelTextClass}>Steps</span><button type="button" onClick={() => setLabSteps((p) => [...p, emptyLabStep(p.length + 1)])} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"><i className="bi bi-plus-lg" aria-hidden="true" />스텝 추가</button></div>
                  {labSteps.map((s, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-2">
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                        <input className={inputClass} type="number" value={s.stepNumber} onChange={(e) => updateLabStep(idx, "stepNumber", e.target.value)} placeholder="step" />
                        <input className={`${inputClass} md:col-span-3`} value={s.title} onChange={(e) => updateLabStep(idx, "title", e.target.value)} placeholder="title" />
                      </div>
                      <input className={inputClass} value={s.commandOrAction} onChange={(e) => updateLabStep(idx, "commandOrAction", e.target.value)} placeholder="commandOrAction" />
                      <input className={inputClass} value={s.expectedOutput} onChange={(e) => updateLabStep(idx, "expectedOutput", e.target.value)} placeholder="expectedOutput" />
                      <input className={inputClass} value={s.checkPoint} onChange={(e) => updateLabStep(idx, "checkPoint", e.target.value)} placeholder="checkPoint" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 space-y-1">
              <p className="font-semibold">{error}</p>
              {Object.keys(fieldErrors).length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5">
                  {Object.entries(fieldErrors).map(([field, msg]) => (
                    <li key={field}><span className="font-mono">{field}</span>: {msg}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              onPointerDown={(e) => {
                if (e.pointerType !== "touch" || loading) return;
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? "저장 중..." : "수정 저장"}
            </button>
            <Link href={`/patterns/${slug}`} className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
              취소
            </Link>
          </div>
        </form>
      </div>
    </main>
    </>
  );
}
