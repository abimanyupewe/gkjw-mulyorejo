import { withApi } from "@/lib/api/handler";
import { parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { auditAccessQuerySchema } from "@/modules/audit-log/schemas";
import { listAuditAccesses } from "@/modules/audit-log/service";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, auditAccessQuerySchema);
  const result = await listAuditAccesses(session, query);

  return successResponse(result.data, {
    requestId,
    meta: result.meta,
  });
});

export const POST = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
