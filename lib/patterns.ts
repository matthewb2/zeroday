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

export interface VulnerabilityLab {
  prerequisites: string;
  workspaceFiles: LabFile[];
  steps: LabStep[];
  patchVerification: string;
}

export interface VulnerabilityPattern {
  slug: string;
  title: string;
  cveId: string;
  cweId: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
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

export async function createPattern(
  payload: Omit<VulnerabilityPattern, "updatedAtUtc"> & { updatedAtUtc?: string }
): Promise<VulnerabilityPattern> {
  const response = await fetch(`${API_BASE_URL}/api/v1/patterns`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || `API 요청 실패: ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as VulnerabilityPattern;
}
