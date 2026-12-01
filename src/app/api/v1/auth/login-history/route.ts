import { withApi } from "@/lib/api/handler";
import { parseQuery } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { loginHistoryQuerySchema } from "@/modules/auth/schemas";
import { listLoginHistory } from "@/modules/auth/service";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, loginHistoryQuerySchema);
  const result = await listLoginHistory(session.user.id, query);

  return successResponse(result.data, {
    requestId,
    meta: result.meta,
  });
});
