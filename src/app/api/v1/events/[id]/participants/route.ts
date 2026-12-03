import { withApiContext } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import {
  eventParticipantCreateSchema,
  eventParticipantListQuerySchema,
} from "@/modules/events/schemas";
import {
  addEventParticipant,
  listEventParticipants,
} from "@/modules/events/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(
  async (request, context, requestId) => {
    const session = await requireSession();
    const { id } = await context.params;
    const query = parseQuery(request, eventParticipantListQuerySchema);
    const result = await listEventParticipants(session, id, query);

    return successResponse(result.data, { requestId, meta: result.meta });
  },
);

export const POST = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseJson(request, eventParticipantCreateSchema);
    const participant = await addEventParticipant(
      session,
      id,
      input,
      requestId,
    );

    return successResponse(participant, { status: 201, requestId });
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
