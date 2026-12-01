import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assertTrustedOrigin, setCsrfCookie } from "@/modules/auth/csrf";
import { activateSchema } from "@/modules/auth/schemas";
import { activateAccount } from "@/modules/auth/service";
import { setSessionCookie } from "@/modules/auth/session";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);

  const input = await parseJson(request, activateSchema);
  const result = await activateAccount(input, request);
  await setCsrfCookie();
  await setSessionCookie(result.token);

  return successResponse(
    {
      user: result.user,
      expiresAt: result.expiresAt.toISOString(),
    },
    { requestId },
  );
});
