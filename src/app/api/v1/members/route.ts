import { withApi } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { createMember, listMembers } from "@/modules/members/service";
import { memberCreateSchema, memberListQuerySchema } from "@/modules/members/schemas";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, memberListQuerySchema);
  const result = await listMembers(session, query);

  return successResponse(result.data, {
    requestId,
    meta: result.meta,
  });
});

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(request, memberCreateSchema);
  const member = await createMember(session, input, requestId);

  return successResponse(member, { status: 201, requestId });
});

export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
