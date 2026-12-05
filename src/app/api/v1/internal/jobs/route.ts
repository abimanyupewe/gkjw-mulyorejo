import { timingSafeEqual } from "node:crypto";
import { ApiError } from "@/lib/api/errors";
import { withApi } from "@/lib/api/handler";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { env } from "@/lib/env";
import { isScheduledJob, runScheduledJob } from "@/lib/jobs";

function assertSchedulerToken(request: Request): void {
  if (!env.CRON_SECRET) {
    throw new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Scheduler belum dikonfigurasi.",
    );
  }

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const expected = Buffer.from(env.CRON_SECRET);
  const actual = Buffer.from(token);

  if (
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  ) {
    throw new ApiError(401, "UNAUTHENTICATED", "Token scheduler tidak valid.");
  }
}

function resolveJob(request: Request) {
  const value =
    new URL(request.url).searchParams.get("job")?.trim() || "daily";

  if (!isScheduledJob(value)) {
    throw new ApiError(422, "VALIDATION_ERROR", "Job scheduler tidak dikenal.");
  }

  return value;
}

async function handle(request: Request, requestId: string) {
  assertSchedulerToken(request);
  const result = await runScheduledJob(resolveJob(request));

  return successResponse(result, { requestId });
}

export const GET = withApi(handle);
export const POST = withApi(handle);

export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
