import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assignRoles } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { assignRolesSchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const PUT = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const input = await parseJson(request, assignRolesSchema);
  const result = await assignRoles(session, id, input, requestId);

  return successResponse(result, { requestId });
});
