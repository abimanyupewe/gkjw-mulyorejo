import { withApiContext } from "@/lib/api/handler";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { requireSession } from "@/modules/auth/session";
import { getAdministrationDocumentDownload } from "@/modules/administration/service";

type Context = {
  params: Promise<{ id: string; documentId: string }>;
};

export const GET = withApiContext<Context>(
  async (_request, context, requestId) => {
    const session = await requireSession();
    const { id, documentId } = await context.params;
    const link = await getAdministrationDocumentDownload(
      session,
      id,
      documentId,
    );

    return successResponse(link, { requestId });
  },
);

export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PATCH = withApiContext<Context>(
  async (_request, _context, requestId) =>
    methodNotAllowedResponse(requestId, "GET"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const DELETE = withApiContext<Context>(
  async (_request, _context, requestId) =>
    methodNotAllowedResponse(requestId, "GET"),
);
