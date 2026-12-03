import { withApi } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import {
  worshipScheduleCreateSchema,
  worshipScheduleListQuerySchema,
} from "@/modules/worship/schemas";
import {
  createSchedule,
  listSchedules,
} from "@/modules/worship/service";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, worshipScheduleListQuerySchema);
  const result = await listSchedules(session, query);

  return successResponse(result.data, { requestId, meta: result.meta });
});

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(request, worshipScheduleCreateSchema);
  const schedule = await createSchedule(session, input, requestId);

  return successResponse(schedule, { status: 201, requestId });
});

export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
