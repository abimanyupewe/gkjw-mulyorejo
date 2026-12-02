import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assertTrustedOrigin } from "@/modules/auth/csrf";
import { resetPasswordSchema } from "@/modules/auth/schemas";
import { resetPassword } from "@/modules/auth/service";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);

  const input = await parseJson(request, resetPasswordSchema);
  const result = await resetPassword(input, request, requestId);

  return successResponse(result, { requestId });
});
