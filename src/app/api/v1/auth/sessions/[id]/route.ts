import { withApiContext } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/responses";
import {
  assertCsrf,
  assertTrustedOrigin,
  clearCsrfCookie,
} from "@/modules/auth/csrf";
import { revokeOwnSession } from "@/modules/auth/service";
import {
  clearSessionCookie,
  requireSession,
} from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const DELETE = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const result = await revokeOwnSession(session, id);

  if (result.current) {
    await clearSessionCookie();
    await clearCsrfCookie();
  }

  return successResponse(result, { requestId });
});
