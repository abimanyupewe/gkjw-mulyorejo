import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { ministryPositionCreateSchema } from "@/modules/ministries/schemas";
import { createPosition, listPositions } from "@/modules/ministries/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (_request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const positions = await listPositions(session, id);

  return successResponse(positions, { requestId });
});

export const POST = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseJson(request, ministryPositionCreateSchema);
    const position = await createPosition(session, id, input, requestId);

    return successResponse(position, { status: 201, requestId });
  },
);

export const PATCH = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const DELETE = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
