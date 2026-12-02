import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { deleteRole, updateRole } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { roleUpdateSchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

type Context = {
  params: Promise<{ id: string }>;
};

export const PATCH = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const input = await parseJson(request, roleUpdateSchema);
  const role = await updateRole(session, id, input, requestId);

  return successResponse(role, { requestId });
});

export const DELETE = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const result = await deleteRole(session, id, requestId);

  return successResponse(result, { requestId });
});
