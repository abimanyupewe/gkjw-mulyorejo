import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { eventUpdateSchema } from "@/modules/events/schemas";
import { getEvent, updateEvent } from "@/modules/events/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (_request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const event = await getEvent(session, id);

  return successResponse(event, { requestId });
});

export const PATCH = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseJson(request, eventUpdateSchema);
    const event = await updateEvent(session, id, input, requestId);

    return successResponse(event, { requestId });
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
