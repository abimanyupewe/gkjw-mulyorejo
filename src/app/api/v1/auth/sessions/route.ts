import { withApi } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/responses";
import { listSessions } from "@/modules/auth/service";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (_request, requestId) => {
  const session = await requireSession();
  const sessions = await listSessions(session);

  return successResponse(sessions, { requestId });
});
