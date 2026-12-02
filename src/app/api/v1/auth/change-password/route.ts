import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { changePasswordSchema } from "@/modules/auth/schemas";
import { changePassword } from "@/modules/auth/service";
import { requireSession } from "@/modules/auth/session";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  const input = await parseJson(request, changePasswordSchema);
  const result = await changePassword(session, input, request, requestId);

  return successResponse(result, { requestId });
});
