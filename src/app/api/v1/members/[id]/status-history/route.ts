import { withApiContext } from "@/lib/api/handler";
import { parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { requireSession } from "@/modules/auth/session";
import { memberStatusHistoryQuerySchema } from "@/modules/members/schemas";
import { listStatusHistory } from "@/modules/members/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const query = parseQuery(request, memberStatusHistoryQuerySchema);
  const result = await listStatusHistory(session, id, query);

  return successResponse(result.data, {
    requestId,
    meta: result.meta,
  });
});

export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PATCH = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const DELETE = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
