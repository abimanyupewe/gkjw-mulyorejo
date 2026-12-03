import { withApi } from "@/lib/api/handler";
import { parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse } from "@/lib/api/responses";
import { requireSession } from "@/modules/auth/session";
import { worshipReportExportQuerySchema } from "@/modules/worship/schemas";
import { exportWorshipReport } from "@/modules/worship/service";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const query = parseQuery(request, worshipReportExportQuerySchema);
  const result = await exportWorshipReport(session, query, requestId);

  return new Response(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "content-type": result.contentType,
      "content-disposition": `attachment; filename="${result.filename}"`,
      "cache-control": "no-store",
      "x-request-id": requestId,
    },
  });
});

export const POST = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId, "GET"),
);
