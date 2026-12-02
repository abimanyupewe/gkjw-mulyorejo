import { ApiError } from "@/lib/api/errors";
import { withApi } from "@/lib/api/handler";
import { getClientIp, getUserAgent, parseQuery } from "@/lib/api/request";
import { methodNotAllowedResponse } from "@/lib/api/responses";
import { auditExportQuerySchema } from "@/modules/audit-log/schemas";
import {
  exportAuditLogs,
  recordAuditBestEffort,
} from "@/modules/audit-log/service";
import { requireSession } from "@/modules/auth/session";

export const GET = withApi(async (request, requestId) => {
  const session = await requireSession();
  const format = new URL(request.url).searchParams.get("format");

  if (format && !["csv", "xlsx", "CSV", "XLSX"].includes(format)) {
    throw new ApiError(
      422,
      "AUDIT_FORMAT_INVALID",
      "Format export harus CSV atau XLSX.",
    );
  }

  const query = parseQuery(request, auditExportQuerySchema);

  try {
    const result = await exportAuditLogs(session, query, request);
    const headers = new Headers({
      "content-type": result.contentType,
      "content-disposition": `attachment; filename="${result.filename}"`,
      "cache-control": "no-store",
      "x-request-id": requestId,
    });

    return new Response(new Uint8Array(result.buffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    await recordAuditBestEffort({
      requestId,
      actor: {
        userId: session.user.id,
        label: session.user.fullName,
        role: session.user.roles.length > 0 ? session.user.roles.join(",") : null,
      },
      action: "AUDIT_LOG_EXPORT_FAILED",
      module: "audit_log",
      outcome: "FAILURE",
      description: "Export audit gagal",
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
      metadata: { format: query.format },
    });

    throw error;
  }
});

export const POST = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
export const PATCH = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
export const PUT = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
export const DELETE = withApi(async (_request, requestId) =>
  methodNotAllowedResponse(requestId),
);
