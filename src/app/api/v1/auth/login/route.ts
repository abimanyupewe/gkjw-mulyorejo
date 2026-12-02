import { withApi } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assertTrustedOrigin, setCsrfCookie } from "@/modules/auth/csrf";
import { loginSchema } from "@/modules/auth/schemas";
import { login } from "@/modules/auth/service";
import { setSessionCookie } from "@/modules/auth/session";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);

  const input = await parseJson(request, loginSchema);
  const result = await login(input, request, requestId);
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
