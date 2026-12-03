import { withApi } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import {
  administrationTypeCreateSchema,
  administrationTypeListQuerySchema,
} from "@/modules/administration/schemas";
import {
  createAdministrationType,
  listAdministrationTypes,
} from "@/modules/administration/service";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, administrationTypeListQuerySchema);
  const types = await listAdministrationTypes(session, query);

  return successResponse(types, { requestId });
});

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(request, administrationTypeCreateSchema);
  const type = await createAdministrationType(session, input, requestId);

  return successResponse(type, { status: 201, requestId });
});

export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET, POST"),
);
