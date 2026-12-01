import { withApi } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/responses";
import { listPermissions } from "@/modules/access/service";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (_request, requestId) => {
  const session = await requireSession();
  const permissions = await listPermissions(session);

  return successResponse(permissions, { requestId });
});
