import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api/errors";

export const CSRF_COOKIE = "gkjw_csrf";
export const CSRF_HEADER = "x-csrf-token";

const CSRF_MAX_AGE_SECONDS = 8 * 60 * 60;

function secureCookie(): boolean {
  return env.NODE_ENV === "production";
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function generateCsrfToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function setCsrfCookie(token: string = generateCsrfToken()): Promise<string> {
  const cookieStore = await cookies();

  cookieStore.set(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: secureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: CSRF_MAX_AGE_SECONDS,
  });

  return token;
}

export async function clearCsrfCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(CSRF_COOKIE);
}

export function assertTrustedOrigin(request: Request): void {
  const origin = request.headers.get("origin");

  if (!origin) {
    return;
  }

  const expectedOrigin = new URL(env.NEXT_PUBLIC_APP_URL).origin;

  if (origin !== expectedOrigin) {
    throw new ApiError(403, "FORBIDDEN", "Origin permintaan tidak diizinkan.");
  }
}

export async function assertCsrf(request: Request): Promise<void> {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get(CSRF_HEADER);

  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    throw new ApiError(403, "FORBIDDEN", "Token CSRF tidak valid.");
  }
}
