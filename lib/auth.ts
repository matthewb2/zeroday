export interface AuthUser {
  _id: number;
  email: string;
  name: string;
  type: string;
  loginType?: string;
  phone?: string;
  address?: string;
  createdAt?: string;
  updatedAt?: string;
  notifications?: number;
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  ok: number;
  item: AuthUser & { token: AuthToken };
}

export interface AuthState {
  user: AuthUser;
  token: AuthToken;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

const STORAGE_KEY = "zerodaynet_auth";

export function getStoredAuth(): AuthState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthState;
    if (!parsed?.token?.accessToken || !parsed?.user?._id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function storeAuth(auth: AuthState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
  type: "user" | "seller";
  phone?: string;
  address?: string;
}

export async function signup(request: SignupRequest): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/users/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.ok) {
    const message =
      data?.message ||
      (response.status === 409
        ? "이미 등록된 리소스입니다."
        : "회원가입에 실패했습니다.");
    throw new Error(message);
  }
}

export async function login(email: string, password: string): Promise<AuthState> {
  const response = await fetch(`${API_BASE_URL}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.ok) {
    const message =
      data?.message ||
      (response.status === 403
        ? "아이디와 패스워드를 확인하시기 바랍니다."
        : "로그인에 실패했습니다.");
    throw new Error(message);
  }

  const item = data.item as AuthUser & { token: AuthToken };
  const { token, ...user } = item;
  const auth: AuthState = { user, token };
  storeAuth(auth);
  return auth;
}
