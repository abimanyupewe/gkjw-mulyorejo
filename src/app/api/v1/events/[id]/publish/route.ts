import { withApiContext } from "@/lib/api/handler";
import { parseOptionalJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { eventPublishSchema } from "@/modules/events/schemas";
import { publishEvent } from "@/modules/events/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const POST = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseOptionalJson(request, eventPublishSchema);
    const event = await publishEvent(session, id, input, requestId);

    return successResponse(event, { requestId });
  },
);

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
