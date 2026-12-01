import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { getUser, updateUser } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { userUpdateSchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (_request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const user = await getUser(session, id);

  return successResponse(user, { requestId });
});

export const PATCH = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const input = await parseJson(request, userUpdateSchema);
  const user = await updateUser(session, id, input);

  return successResponse(user, { requestId });
});
