import { ApiError } from "@/lib/api/errors";
import { errorResponse, getRequestId, successResponse } from "@/lib/api/responses";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    console.error("Database health check failed", { requestId, error });

    return errorResponse(
      new ApiError(503, "SERVICE_UNAVAILABLE", "Database tidak tersedia."),
      requestId,
    );
  }

  return successResponse(
    {
      status: "ok",
      database: "ok",
      timestamp: new Date().toISOString(),
    },
    { requestId },
  );
}
