import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assertTrustedOrigin } from "@/modules/auth/csrf";
import { forgotPasswordSchema } from "@/modules/auth/schemas";
import { requestPasswordReset } from "@/modules/auth/service";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);

  const input = await parseJson(request, forgotPasswordSchema);
  const result = await requestPasswordReset(input, request, requestId);

  return successResponse(result, { requestId });
});
