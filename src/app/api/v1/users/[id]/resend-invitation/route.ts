import { withApiContext } from "@/lib/api/handler";
import { successResponse } from "@/lib/api/responses";
import { resendInvitation } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const POST = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const result = await resendInvitation(session, id, requestId);

  return successResponse(result, { requestId });
});
