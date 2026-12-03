import { withApi } from "@/lib/api/handler";
import { getClientIp, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { worshipPublicQuerySchema } from "@/modules/worship/schemas";
import { getPublicWorshipSchedules } from "@/modules/worship/service";

export const GET = withApi(async (request, requestId) => {
  const query = parseQuery(request, worshipPublicQuerySchema);
  const schedules = await getPublicWorshipSchedules(
    query,
    getClientIp(request),
  );

  return successResponse(schedules, { requestId });
});

export const POST = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
