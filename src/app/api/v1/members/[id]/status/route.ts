import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { memberStatusChangeSchema } from "@/modules/members/schemas";
import { changeMemberStatus } from "@/modules/members/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const POST = withApiContext<Context>(async (request, context, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const { id } = await context.params;
  const input = await parseJson(request, memberStatusChangeSchema);
  const member = await changeMemberStatus(session, id, input, requestId);

  return successResponse(member, { requestId });
});

export const GET = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const PATCH = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const DELETE = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
