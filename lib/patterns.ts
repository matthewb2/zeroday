export interface CodeLine {
  line: number;
  code: string;
  highlight?: "vuln" | "patch";
  note?: string;
}

export interface LabFile {
  filename: string;
  content: string;
}

export interface LabStep {
  stepNumber: number;
  title: string;
  commandOrAction: string;
  expectedOutput: string;
  checkPoint: string;
}

export interface LabScreenshot {
  name: string;
  path: string;
}

export interface VulnerabilityLab {
  prerequisites: string;
  workspaceFiles: LabFile[];
  steps: LabStep[];
  patchVerification: string;
  screenshots?: LabScreenshot[];
}

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export const SEVERITY_LABELS: Record<Severity, string> = {
  CRITICAL: "심각",
  HIGH: "높음",
  MEDIUM: "중간",
  LOW: "낮음",
};

export const SEVERITY_BADGE_CLASS: Record<Severity, string> = {
  CRITICAL: "bg-rose-100 text-rose-700",
  HIGH: "bg-orange-100 text-orange-700",
  MEDIUM: "bg-yellow-100 text-yellow-800",
  LOW: "bg-green-100 text-green-700",
};

export interface VulnerabilityPattern {
  slug: string;
  title: string;
  cveId: string;
  cweId: string;
  severity: Severity;
  language: string;
  category: string;
  protocol?: string;
  targetPort?: number;
  attackVector?: string;
  tags: string[];
  updatedAtUtc: string;
  summaryCause: string;
  summaryEffect: string;
  summaryDefense: string;
  attackExample: string;
  defensePoint: string;
  vulnerableLines: CodeLine[];
  patchedLines: CodeLine[];
  lab?: VulnerabilityLab;
  authorId?: number | null;
  authorName?: string | null;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function parseJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`API 요청 실패: ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as T;
}

export async function fetchPatterns(): Promise<VulnerabilityPattern[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns`, {
    cache: "no-store",
  });
  return parseJsonResponse<VulnerabilityPattern[]>(response);
}

export async function fetchPatternBySlug(slug: string): Promise<VulnerabilityPattern> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  return parseJsonResponse<VulnerabilityPattern>(response);
}

export type FieldErrors = Record<string, { msg?: string; value?: unknown; type?: string; location?: string }>;

export class ApiError extends Error {
  fieldErrors?: FieldErrors;
  constructor(message: string, fieldErrors?: FieldErrors) {
    super(message);
    this.name = "ApiError";
    this.fieldErrors = fieldErrors;
  }
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem("zerodaynet_auth");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const token = parsed?.token?.accessToken;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function throwApiError(response: Response): Promise<never> {
  const data = await response.json().catch(() => null);
  throw new ApiError(
    data?.message || `API 요청 실패: ${response.status} ${response.statusText}`,
    data?.errors
  );
}

export async function createPattern(
  payload: Omit<VulnerabilityPattern, "updatedAtUtc"> & { updatedAtUtc?: string }
): Promise<VulnerabilityPattern> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) await throwApiError(response);
  return (await response.json()) as VulnerabilityPattern;
}

export async function updatePattern(
  slug: string,
  payload: Omit<VulnerabilityPattern, "updatedAtUtc"> & { updatedAtUtc?: string }
): Promise<VulnerabilityPattern> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!response.ok) await throwApiError(response);
  return (await response.json()) as VulnerabilityPattern;
}

export async function deletePattern(slug: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) await throwApiError(response);
}

export async function uploadFiles(files: File[]): Promise<LabScreenshot[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append("attach", file));

  const response = await fetch(`${API_BASE_URL}/files/`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    throw new Error(data?.message || `파일 업로드 실패: ${response.status} ${response.statusText}`);
  }

  return (data.item ?? []) as LabScreenshot[];
}

export interface PatternComment {
  id: number;
  content: string;
  authorId?: number | null;
  authorName?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export async function fetchComments(slug: string): Promise<PatternComment[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}/comments`, {
    cache: "no-store",
  });
  return parseJsonResponse<PatternComment[]>(response);
}

export async function createComment(slug: string, content: string): Promise<PatternComment> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) await throwApiError(response);
  return (await response.json()) as PatternComment;
}

export async function updateComment(slug: string, commentId: number, content: string): Promise<PatternComment> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}/comments/${commentId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) await throwApiError(response);
  return (await response.json()) as PatternComment;
}

export async function deleteComment(slug: string, commentId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns/${encodeURIComponent(slug)}/comments/${commentId}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) await throwApiError(response);
}
