import { NextResponse } from "next/server";
import { ApiError, isApiError } from "./errors";

type SuccessOptions = {
  status?: number;
  requestId?: string;
  meta?: Record<string, unknown>;
  headers?: HeadersInit;
};

type SuccessBody<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

export function getRequestId(request: Request): string {
  return request.headers.get("x-request-id") ?? `req_${globalThis.crypto.randomUUID()}`;
}

export function successResponse<T>(data: T, options: SuccessOptions = {}): NextResponse {
  const requestId = options.requestId ?? `req_${globalThis.crypto.randomUUID()}`;
  const body: SuccessBody<T> = { data };

  if (options.meta) {
    body.meta = options.meta;
  }

  const headers = new Headers(options.headers);
  headers.set("x-request-id", requestId);

  return NextResponse.json(body, {
    status: options.status ?? 200,
    headers,
  });
}

export function errorResponse(error: ApiError, requestId: string): NextResponse {
  const body = {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details }),
      requestId,
    },
  };

  return NextResponse.json(body, {
    status: error.status,
    headers: {
      "x-request-id": requestId,
    },
  });
}

export function handleApiError(error: unknown, requestId: string): NextResponse {
  if (isApiError(error)) {
    return errorResponse(error, requestId);
  }

  console.error("Unhandled API error", { requestId, error });

  return errorResponse(
    new ApiError(500, "INTERNAL_ERROR", "Terjadi kesalahan internal."),
    requestId,
  );
}
