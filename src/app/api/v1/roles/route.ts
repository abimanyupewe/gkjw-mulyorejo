import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { createRole, listRoles } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { roleCreateSchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (_request, requestId) => {
  const session = await requireSession();
  const roles = await listRoles(session);

  return successResponse(roles, { requestId });
});

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(request, roleCreateSchema);
  const role = await createRole(session, input, requestId);

  return successResponse(role, { status: 201, requestId });
});
