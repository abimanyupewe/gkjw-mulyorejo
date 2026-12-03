import { withApiContext } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import {
  worshipOfficerDeleteQuerySchema,
  worshipOfficerUpdateSchema,
} from "@/modules/worship/schemas";
import {
  removeOfficer,
  updateOfficer,
} from "@/modules/worship/service";

type Context = {
  params: Promise<{ id: string; officerId: string }>;
};

export const PATCH = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id, officerId } = await context.params;
    const input = await parseJson(request, worshipOfficerUpdateSchema);
    const officer = await updateOfficer(
      session,
      id,
      officerId,
      input,
      requestId,
    );

    return successResponse(officer, { requestId });
  },
);

export const DELETE = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id, officerId } = await context.params;
    const query = parseQuery(request, worshipOfficerDeleteQuerySchema);
    const result = await removeOfficer(
      session,
      id,
      officerId,
      query,
      requestId,
    );

    return successResponse(result, { requestId });
  },
);

export const GET = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH, DELETE"),
);
export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH, DELETE"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH, DELETE"),
);
