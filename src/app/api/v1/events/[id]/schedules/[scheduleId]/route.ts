import { withApiContext } from "@/lib/api/handler";
import { parseJson } from "@/lib/api/request";
import { methodNotAllowedResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import { eventScheduleUpdateSchema } from "@/modules/events/schemas";
import {
  deleteEventSchedule,
  updateEventSchedule,
} from "@/modules/events/service";

type Context = {
  params: Promise<{ id: string; scheduleId: string }>;
};

export const PATCH = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id, scheduleId } = await context.params;
    const input = await parseJson(request, eventScheduleUpdateSchema);
    const schedule = await updateEventSchedule(
      session,
      id,
      scheduleId,
      input,
      requestId,
    );

    return successResponse(schedule, { requestId });
  },
);

export const DELETE = withApiContext<Context>(
  async (request, context, requestId) => {
    assertTrustedOrigin(request);
    await assertCsrf(request);

    const session = await requireSession();
    const { id, scheduleId } = await context.params;
    const result = await deleteEventSchedule(
      session,
      id,
      scheduleId,
      requestId,
    );

    return successResponse(result, { requestId });
  },
);

export const GET = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH, DELETE"),
);
export const POST = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH, DELETE"),
);
export const PUT = withApiContext<Context>(async (_request, _context, requestId) =>
  methodNotAllowedResponse(requestId, "PATCH, DELETE"),
);
