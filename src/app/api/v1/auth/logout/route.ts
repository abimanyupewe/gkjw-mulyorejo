import { withApi } from "@/lib/api/handler";
import { noContentResponse } from "@/lib/api/responses";
import {
  assertCsrf,
  assertTrustedOrigin,
  clearCsrfCookie,
} from "@/modules/auth/csrf";
import { logout } from "@/modules/auth/service";
import {
  clearSessionCookie,
  requireSession,
} from "@/modules/auth/session";

export const POST = withApi(async (request, requestId) => {
  assertTrustedOrigin(request);
  await assertCsrf(request);

  const session = await requireSession();
  await logout(session, request, requestId);
  await clearSessionCookie();
  await clearCsrfCookie();

  return noContentResponse(requestId);
});
