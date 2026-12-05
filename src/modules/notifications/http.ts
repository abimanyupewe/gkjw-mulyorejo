import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { withApi, withApiContext } from "@/lib/api/handler";
import { parseJson, parseOptionalJson, parseQuery } from "@/lib/api/request";
import { successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import type { AuthSession } from "@/modules/auth/types";
import {
  notificationDeliveryLogQuerySchema,
  notificationListQuerySchema,
  notificationPreferencesUpdateSchema,
  notificationRuleListQuerySchema,
  notificationRuleUpdateSchema,
  notificationTemplateCreateSchema,
  notificationTemplateListQuerySchema,
  notificationTemplatePreviewSchema,
  notificationTemplateTestSchema,
  notificationTemplateUpdateSchema,
  manualNotificationSendSchema,
} from "./schemas";
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications";
import {
  listNotificationPreferences,
  updateNotificationPreferences,
} from "./preferences";
import { sendManualNotification } from "./manual";
import {
  createNotificationTemplate,
  listNotificationTemplates,
  listTemplateRevisions,
  previewNotificationTemplate,
  restoreTemplateRevision,
  testNotificationTemplate,
  updateNotificationTemplate,
} from "./template-service";
import {
  listNotificationRules,
  updateNotificationRule,
} from "./rule-service";
import { listNotificationDeliveryLogs } from "./delivery-logs";

type Context = { params: Promise<{ path?: string[] }> };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function requireUuid(value: string | undefined): string {
  if (!value || !UUID_PATTERN.test(value)) {
    throw new ApiError(422, "VALIDATION_ERROR", "ID tidak valid.");
  }

  return value;
}

function notFound(): never {
  throw new ApiError(404, "NOT_FOUND", "Endpoint notifikasi tidak ditemukan.");
}

function methodNotAllowed(allow: string): never {
  throw new ApiError(405, "METHOD_NOT_ALLOWED", "Method tidak diizinkan.", undefined, {
    allow,
  });
}

async function guardMutation(request: Request): Promise<void> {
  assertTrustedOrigin(request);
  await assertCsrf(request);
}

async function dispatchNotifications(
  request: Request,
  session: AuthSession,
  path: string[],
  requestId: string,
): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  const [resource, action] = path;

  if (!resource) {
    if (method === "GET") {
      const query = parseQuery(request, notificationListQuerySchema);
      const result = await listNotifications(session, query);
      return successResponse(result.data, { requestId, meta: result.meta });
    }
    methodNotAllowed("GET");
  }

  if (resource === "unread-count") {
    if (method === "GET") {
      return successResponse(await getUnreadNotificationCount(session), {
        requestId,
      });
    }
    methodNotAllowed("GET");
  }

  if (resource === "read-all") {
    if (method === "POST") {
      await guardMutation(request);
      return successResponse(await markAllNotificationsRead(session, requestId), {
        requestId,
      });
    }
    methodNotAllowed("POST");
  }

  if (resource === "preferences") {
    if (method === "GET") {
      return successResponse(await listNotificationPreferences(session), {
        requestId,
      });
    }
    if (method === "PATCH") {
      await guardMutation(request);
      const input = await parseJson(request, notificationPreferencesUpdateSchema);
      return successResponse(
        await updateNotificationPreferences(session, input),
        { requestId },
      );
    }
    methodNotAllowed("GET, PATCH");
  }

  if (resource === "send") {
    if (method === "POST") {
      await guardMutation(request);
      const input = await parseJson(request, manualNotificationSendSchema);
      return successResponse(
        await sendManualNotification(session, input, requestId),
        { status: 201, requestId },
      );
    }
    methodNotAllowed("POST");
  }

  if (action === "read") {
    if (method === "PATCH") {
      await guardMutation(request);
      return successResponse(
        await markNotificationRead(session, requireUuid(resource)),
        { requestId },
      );
    }
    methodNotAllowed("PATCH");
  }

  notFound();
}

async function dispatchTemplates(
  request: Request,
  session: AuthSession,
  path: string[],
  requestId: string,
): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  const [id, action, revisionId] = path;

  if (!id) {
    if (method === "GET") {
      const query = parseQuery(request, notificationTemplateListQuerySchema);
      const result = await listNotificationTemplates(session, query);
      return successResponse(result.data, { requestId, meta: result.meta });
    }
    if (method === "POST") {
      await guardMutation(request);
      const input = await parseJson(request, notificationTemplateCreateSchema);
      return successResponse(
        await createNotificationTemplate(session, input, requestId),
        { status: 201, requestId },
      );
    }
    methodNotAllowed("GET, POST");
  }

  const templateId = requireUuid(id);

  if (action === "preview") {
    if (method === "POST") {
      await guardMutation(request);
      const input = await parseJson(request, notificationTemplatePreviewSchema);
      return successResponse(
        await previewNotificationTemplate(session, templateId, input),
        { requestId },
      );
    }
    methodNotAllowed("POST");
  }

  if (action === "test") {
    if (method === "POST") {
      await guardMutation(request);
      const input = await parseOptionalJson(
        request,
        notificationTemplateTestSchema,
      );
      return successResponse(
        await testNotificationTemplate(session, templateId, input, requestId),
        { status: 202, requestId },
      );
    }
    methodNotAllowed("POST");
  }

  if (action === "revisions" && revisionId) {
    if (method === "POST") {
      await guardMutation(request);
      return successResponse(
        await restoreTemplateRevision(
          session,
          templateId,
          requireUuid(revisionId),
          requestId,
        ),
        { requestId },
      );
    }
    methodNotAllowed("POST");
  }

  if (action === "revisions") {
    if (method === "GET") {
      return successResponse(
        await listTemplateRevisions(session, templateId),
        { requestId },
      );
    }
    methodNotAllowed("GET");
  }

  if (action !== undefined) {
    notFound();
  }

  if (method === "PATCH") {
    await guardMutation(request);
    const input = await parseJson(request, notificationTemplateUpdateSchema);
    return successResponse(
      await updateNotificationTemplate(session, templateId, input, requestId),
      { requestId },
    );
  }

  methodNotAllowed("PATCH");
}

async function dispatchRules(
  request: Request,
  session: AuthSession,
  path: string[],
  requestId: string,
): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  const [id] = path;

  if (!id) {
    if (method === "GET") {
      const query = parseQuery(request, notificationRuleListQuerySchema);
      const result = await listNotificationRules(session, query);
      return successResponse(result.data, { requestId, meta: result.meta });
    }
    methodNotAllowed("GET");
  }

  if (path.length > 1) {
    notFound();
  }

  if (method === "PATCH") {
    await guardMutation(request);
    const input = await parseJson(request, notificationRuleUpdateSchema);
    return successResponse(
      await updateNotificationRule(session, requireUuid(id), input, requestId),
      { requestId },
    );
  }

  methodNotAllowed("PATCH");
}

export const handleNotifications = withApiContext(
  async (request: Request, context: Context, requestId: string) => {
    const session = await requireSession();
    const { path = [] } = await context.params;
    return dispatchNotifications(request, session, path, requestId);
  },
);

export const handleNotificationTemplates = withApiContext(
  async (request: Request, context: Context, requestId: string) => {
    const session = await requireSession();
    const { path = [] } = await context.params;
    return dispatchTemplates(request, session, path, requestId);
  },
);

export const handleNotificationRules = withApiContext(
  async (request: Request, context: Context, requestId: string) => {
    const session = await requireSession();
    const { path = [] } = await context.params;
    return dispatchRules(request, session, path, requestId);
  },
);

export const handleNotificationDeliveryLogs = withApi(
  async (request: Request, requestId: string) => {
    const session = await requireSession();

    if (request.method.toUpperCase() !== "GET") {
      methodNotAllowed("GET");
    }

    const query = parseQuery(request, notificationDeliveryLogQuerySchema);
    const result = await listNotificationDeliveryLogs(session, query);
    return successResponse(result.data, { requestId, meta: result.meta });
  },
);
