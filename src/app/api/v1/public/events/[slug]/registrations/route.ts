import { withApiContext } from "@/lib/api/handler";
import { getClientIp, parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { eventPublicRegistrationSchema } from "@/modules/events/schemas";
import { registerPublicEventParticipant } from "@/modules/events/service";

type Context = {
  params: Promise<{ slug: string }>;
};

export const POST = withApiContext<Context>(
  async (request, context, requestId) => {
    const { slug } = await context.params;
    const input = await parseJson(request, eventPublicRegistrationSchema);
    const result = await registerPublicEventParticipant(
      slug,
      input,
      getClientIp(request),
      requestId,
    );

    return successResponse(result, { status: 201, requestId });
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
