import { withApi } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/responses";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (_request, requestId) => {
  const session = await requireSession();

  return successResponse(
    {
      user: session.user,
      session: {
        expiresAt: session.expiresAt.toISOString(),
        absoluteExpiresAt: session.absoluteExpiresAt.toISOString(),
      },
    },
    { requestId },
  );
});
