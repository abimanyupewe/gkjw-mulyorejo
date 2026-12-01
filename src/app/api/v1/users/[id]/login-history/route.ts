import { withApiContext } from "@/lib/api/handler";
import { parseQuery } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { listUserLoginHistory } from "@/modules/access/service";
import { loginHistoryQuerySchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const query = parseQuery(request, loginHistoryQuerySchema);
  const result = await listUserLoginHistory(session, id, query);

  return successResponse(result.data, {
    requestId,
    meta: result.meta,
  });
});
