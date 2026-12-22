import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "linnk_session";
export const OAUTH_STATE_COOKIE_NAME = "linnk_oauth_state";
export const GOOGLE_PENDING_COOKIE_NAME = "linnk_google_pending";

const globalForAuth = globalThis as typeof globalThis & {
  __linnkEphemeralSecret?: string;
  __linnkSecretWarned?: boolean;
};

function getSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;

  if (process.env.NODE_ENV === "production") {
    if (!globalForAuth.__linnkEphemeralSecret) {
      globalForAuth.__linnkEphemeralSecret = crypto
        .randomBytes(32)
        .toString("hex");
    }
    if (!globalForAuth.__linnkSecretWarned) {
      globalForAuth.__linnkSecretWarned = true;
      console.warn(
        "[linnk.pro] AUTH_SECRET no está definido en producción. Usando clave efímera en memoria."
      );
    }
    return globalForAuth.__linnkEphemeralSecret;
  }

  return "linnk-pro-dev-secret-local-only";
}

function isSecureCookieEnv(): boolean {
  return (
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false)
  );
}

export function isGoogleAuthConfigured(): boolean {
  return true;
}

export function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (host) {
    const isLocal =
      host.startsWith("localhost") || host.startsWith("127.0.0.1");
    const proto = forwardedProto || (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  return new URL(request.url).origin;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signPayload<T extends { exp: number }>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyPayload<T extends { exp: number }>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

interface SessionPayload {
  userId: string;
  exp: number;
}

export function signSessionToken(userId: string): string {
  return signPayload<SessionPayload>({
    userId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 días
  });
}

export function verifySessionToken(token: string): SessionPayload | null {
  const payload = verifyPayload<SessionPayload>(token);
  if (!payload?.userId) return null;
  return payload;
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = signSessionToken(userId);
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export function isTrustedDashboardMutation(request: Request): boolean {
  const referer = request.headers.get("referer");
  if (!referer) return false;
  try {
    const pathname = new URL(referer).pathname;
    return (
      pathname === "/dashboard" ||
      pathname.startsWith("/dashboard/") ||
      pathname === "/chat" ||
      pathname.startsWith("/chat/") ||
      pathname === "/admin" ||
      pathname.startsWith("/admin/")
    );
  } catch {
    return false;
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  return payload?.userId ?? null;
}

export interface OAuthStatePayload {
  state: string;
  intent: "publish" | "login";
  redirectUri: string;
  exp: number;
}

export async function setOAuthStateCookie(
  data: Omit<OAuthStatePayload, "exp">
): Promise<void> {
  const token = signPayload<OAuthStatePayload>({
    ...data,
    exp: Date.now() + 1000 * 60 * 10,
  });
  const cookieStore = await cookies();
  cookieStore.set(OAUTH_STATE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    maxAge: 60 * 10,
  });
}

export async function getOAuthStatePayload(): Promise<OAuthStatePayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyPayload<OAuthStatePayload>(token);
}

export async function clearOAuthStateCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(OAUTH_STATE_COOKIE_NAME);
}

export interface GooglePendingPayload {
  email: string;
  name: string;
  picture: string;
  sub: string;
  exp: number;
}

export async function setGooglePendingCookie(
  data: Omit<GooglePendingPayload, "exp">
): Promise<void> {
  const token = signPayload<GooglePendingPayload>({
    ...data,
    exp: Date.now() + 1000 * 60 * 20,
  });
  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_PENDING_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    maxAge: 60 * 20,
  });
}

export async function getGooglePendingPayload(): Promise<GooglePendingPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(GOOGLE_PENDING_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyPayload<GooglePendingPayload>(token);
}

export async function clearGooglePendingCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(GOOGLE_PENDING_COOKIE_NAME);
}
