import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { deactivateUser } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { deactivateUserSchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const POST = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const input = await parseJson(request, deactivateUserSchema);
  const user = await deactivateUser(session, id, input);

  return successResponse(user, { requestId });
});
