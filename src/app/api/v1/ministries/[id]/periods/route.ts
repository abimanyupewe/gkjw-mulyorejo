import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { ministryPeriodCreateSchema } from "@/modules/ministries/schemas";
import { createPeriod, listPeriods } from "@/modules/ministries/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (_request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const periods = await listPeriods(session, id);

  return successResponse(periods, { requestId });
});

export const POST = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseJson(request, ministryPeriodCreateSchema);
    const period = await createPeriod(session, id, input, requestId);

    return successResponse(period, { status: 201, requestId });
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
