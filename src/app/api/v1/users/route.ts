import { withApi } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { createUser, listUsers } from "@/modules/access/service";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { userCreateSchema, userListQuerySchema } from "@/modules/auth/schemas";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, userListQuerySchema);
  const result = await listUsers(session, query);

  return successResponse(result.data, {
    requestId,
    meta: result.meta,
  });
});

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(request, userCreateSchema);
  const user = await createUser(session, input, requestId);

  return successResponse(user, { status: 201, requestId });
});
