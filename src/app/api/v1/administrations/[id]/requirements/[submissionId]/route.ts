import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { administrationRequirementUpdateCompletionSchema } from "@/modules/administration/schemas";
import { updateAdministrationRequirementCompletion } from "@/modules/administration/service";

type Context = {
  params: Promise<{ id: string; submissionId: string }>;
};

export const PATCH = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id, submissionId } = await context.params;
    const input = await parseJson(
      request,
      administrationRequirementUpdateCompletionSchema,
    );
    const submission = await updateAdministrationRequirementCompletion(
      session,
      id,
      submissionId,
      input,
      requestId,
    );

    return successResponse(submission, { requestId });
  },
);

export const GET = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH"),
);
export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH"),
);
export const DELETE = withApiContext<Context>(
  async (_request, _context, requestId) =>
    methodNotAllowedResponse(requestId, "PATCH"),
);
