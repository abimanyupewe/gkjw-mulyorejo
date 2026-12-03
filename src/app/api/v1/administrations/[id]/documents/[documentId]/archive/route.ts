import { withApiContext } from "@/lib/api/handler";
import { parseOptionalJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { administrationWorkflowNotesSchema } from "@/modules/administration/schemas";
import { archiveAdministrationDocument } from "@/modules/administration/service";

type Context = {
  params: Promise<{ id: string; documentId: string }>;
};

export const POST = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id, documentId } = await context.params;
    const input = await parseOptionalJson(
      request,
      administrationWorkflowNotesSchema,
    );
    const document = await archiveAdministrationDocument(
      session,
      id,
      documentId,
      input,
      requestId,
    );

    return successResponse(document, { requestId });
  },
);

export const GET = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const PATCH = withApiContext<Context>(
  async (_request, _context, requestId) =>
    methodNotAllowedResponse(requestId, "POST"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "POST"),
);
export const DELETE = withApiContext<Context>(
  async (_request, _context, requestId) =>
    methodNotAllowedResponse(requestId, "POST"),
);
