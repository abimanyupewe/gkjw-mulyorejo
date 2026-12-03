import { withApi } from "@/lib/api/handler";
import { getClientIp, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { eventPublicListQuerySchema } from "@/modules/events/schemas";
import { getPublicEvents } from "@/modules/events/service";

export const GET = withApi(async (request, requestId) => {
  const query = parseQuery(request, eventPublicListQuerySchema);
  const result = await getPublicEvents(query, getClientIp(request));

  return successResponse(result.data, { requestId, meta: result.meta });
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
