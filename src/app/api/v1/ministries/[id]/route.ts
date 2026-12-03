import { withApiContext } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import {
  ministryDetailQuerySchema,
  ministryUpdateSchema,
} from "@/modules/ministries/schemas";
import { getMinistry, updateMinistry } from "@/modules/ministries/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const query = parseQuery(request, ministryDetailQuerySchema);
  const ministry = await getMinistry(session, id, query);

  return successResponse(ministry, { requestId });
});

export const PATCH = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseJson(request, ministryUpdateSchema);
    const ministry = await updateMinistry(session, id, input, requestId);

    return successResponse(ministry, { requestId });
  },
);

export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, PATCH"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, PATCH"),
);
export const DELETE = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, PATCH"),
);
