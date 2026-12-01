import { getRequestId, successResponse } from "@/lib/api/responses";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  return successResponse(
    {
      status: "ok",
      service: "gkjw-mulyorejo",
      timestamp: new Date().toISOString(),
    },
    { requestId },
  );
}
