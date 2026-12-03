import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { administrationUpdateSchema } from "@/modules/administration/schemas";
import {
  getAdministration,
  updateAdministration,
} from "@/modules/administration/service";

type Context = {
  params: Promise<{ id: string }>;
};

export const GET = withApiContext<Context>(async (_request, context, requestId) => {
  const session = await requireSession();
  const { id } = await context.params;
  const administration = await getAdministration(session, id);

  return successResponse(administration, { requestId });
});

export const PATCH = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id } = await context.params;
    const input = await parseJson(request, administrationUpdateSchema);
    const administration = await updateAdministration(
      session,
      id,
      input,
      requestId,
    );

    return successResponse(administration, { requestId });
  },
);

export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, PATCH"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET, PATCH"),
);
export const DELETE = withApiContext<Context>(
  async (_request, _context, requestId) =>
    methodNotAllowedResponse(requestId, "GET, PATCH"),
);
