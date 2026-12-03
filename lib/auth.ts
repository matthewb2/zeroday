export interface AuthUser {
  _id: number;
  email: string;
  name: string;
  type: string;
  loginType?: string;
  phone?: string;
  address?: string;
  image?: string;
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

export interface GoogleCredentialClaims {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
  iss?: string;
  azp?: string;
  aud?: string;
  at_hash?: string;
  iat?: number;
  exp?: number;
  [key: string]: unknown;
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

export function decodeGoogleCredential(credential: string): GoogleCredentialClaims {
  const parts = credential.split(".");
  if (parts.length < 2) {
    throw new Error("유효하지 않은 Google 인증 응답입니다.");
  }
  const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const json = decodeURIComponent(
    Array.from(atob(padded))
      .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
      .join("")
  );
  const claims = JSON.parse(json) as GoogleCredentialClaims;
  if (!claims.sub) {
    throw new Error("Google 계정 식별자를 확인할 수 없습니다.");
  }
  return claims;
}

function mapOAuthLoginResponse(data: any): AuthState {
  const token: AuthToken = data?.token;
  if (!token?.accessToken || !data?._id) {
    throw new Error("로그인 응답 형식이 올바르지 않습니다.");
  }
  const user: AuthUser = {
    _id: data._id,
    email: data.email ?? "",
    name: data.name ?? "",
    type: data.type ?? "user",
    loginType: data.loginType,
    image: data.image,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    notifications: data.notifications,
  };
  return { user, token };
}

async function loginWithProviderAccountId(providerAccountId: string): Promise<AuthState> {
  const response = await fetch(`${API_BASE_URL}/users/login/with`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ providerAccountId }),
  });

  const data = await response.json().catch(() => null);

  if (response.status === 404) {
    const err = new Error(data?.message || "지정한 회원을 찾을 수 없습니다.");
    (err as Error & { status?: number }).status = 404;
    throw err;
  }

  if (!response.ok) {
    throw new Error(data?.message || "Google 로그인에 실패했습니다.");
  }

  const auth = mapOAuthLoginResponse(data);
  storeAuth(auth);
  return auth;
}

async function signupOAuth(claims: GoogleCredentialClaims): Promise<void> {
  const extra = { ...claims, providerAccountId: claims.sub };
  const response = await fetch(`${API_BASE_URL}/users/signup/oauth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "user",
      loginType: "google",
      email: claims.email,
      name: claims.name,
      image: claims.picture,
      extra,
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    if (response.status === 409) {
      // Already registered - can proceed to login
      return;
    }
    throw new Error(data?.message || "Google 회원가입에 실패했습니다.");
  }
}

export async function loginWithGoogle(credential: string): Promise<AuthState> {
  const claims = decodeGoogleCredential(credential);
  const providerAccountId = claims.sub;

  try {
    return await loginWithProviderAccountId(providerAccountId);
  } catch (err) {
    const status = (err as Error & { status?: number }).status;
    if (status !== 404) throw err;
  }

  await signupOAuth(claims);
  return await loginWithProviderAccountId(providerAccountId);
}

async function postAuth(path: string, body: unknown): Promise<any> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    throw new Error(data?.message || "요청 처리에 실패했습니다.");
  }
  return data;
}

export async function sendPasswordResetCode(email: string): Promise<void> {
  await postAuth("/auth/email/send", { email, type: "reset_password" });
}

export async function verifyPasswordResetCode(email: string, code: string): Promise<{ resetToken?: string }> {
  const data = await postAuth("/auth/email/verify", { email, code, type: "reset_password" });
  return { resetToken: data.resetToken };
}

export async function resetPassword(email: string, resetToken: string, newPassword: string): Promise<void> {
  await postAuth("/auth/password/reset", { email, resetToken, newPassword });
}
