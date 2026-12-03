import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { administrationHistoricalCreateSchema } from "@/modules/administration/schemas";
import { createHistoricalAdministration } from "@/modules/administration/service";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(
    request,
    administrationHistoricalCreateSchema,
  );
  const administration = await createHistoricalAdministration(
    session,
    input,
    requestId,
  );

  return successResponse(administration, { status: 201, requestId });
});

export const GET = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
