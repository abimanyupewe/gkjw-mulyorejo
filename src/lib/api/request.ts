import { isIP } from "node:net";
import type { z } from "zod";
import { ApiError } from "./errors";
import { validationErrorFromZod } from "./validation";

export async function parseJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new ApiError(422, "VALIDATION_ERROR", "Body JSON tidak valid.");
  }

  const result = schema.safeParse(body);

  if (!result.success) {
    throw validationErrorFromZod(result.error);
  }

  return result.data;
}

export async function parseOptionalJson<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
  const text = await request.text();

  if (!text.trim()) {
    const empty = schema.safeParse({});

    if (!empty.success) {
      throw validationErrorFromZod(empty.error);
    }

    return empty.data;
  }

  let body: unknown;

  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(422, "VALIDATION_ERROR", "Body JSON tidak valid.");
  }

  const result = schema.safeParse(body);

  if (!result.success) {
    throw validationErrorFromZod(result.error);
  }

  return result.data;
}

export function parseQuery<T>(request: Request, schema: z.ZodType<T>): T {
  const url = new URL(request.url);
  const query = Object.fromEntries(url.searchParams.entries());
  const result = schema.safeParse(query);

  if (!result.success) {
    throw validationErrorFromZod(result.error);
  }

  return result.data;
}

export function getClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate = forwarded
    ? forwarded.split(",")[0]?.trim()
    : request.headers.get("x-real-ip")?.trim();

  return candidate && isIP(candidate) ? candidate : null;
}

export function getUserAgent(request: Request): string | null {
  const userAgent = request.headers.get("user-agent")?.trim();

  return userAgent ? userAgent.slice(0, 255) : null;
}
