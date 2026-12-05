import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getRateLimit, rateLimitHeaders, recordRateLimitFailure } from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import {
  MAX_MANUAL_DUPLICATE_WINDOW_MS,
  MAX_MANUAL_RECIPIENTS_WITHOUT_CONFIRM,
  NOTIFICATION_RATE_LIMITS,
} from "./constants";
import { resolveNotificationRecipients } from "./recipients";
import type { ManualNotificationSendInput } from "./schemas";
import { createNotificationRows, loadPreferenceMap } from "./store";

export async function sendManualNotification(
  actor: AuthSession,
  input: ManualNotificationSendInput,
  requestId: string,
) {
  requirePermission(actor, "notifications.send");

  const key = `notifications:manual:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, NOTIFICATION_RATE_LIMITS.manual);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak notifikasi manual. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  const recipients = await resolveNotificationRecipients({
    recipientType: input.recipientType,
    roleCodes: input.roleCodes,
    userIds: input.userIds,
    strict: true,
  });

  if (
    recipients.length > MAX_MANUAL_RECIPIENTS_WITHOUT_CONFIRM &&
    input.confirmText !== "KIRIM"
  ) {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "Penerima lebih dari 100. Isi confirmText dengan KIRIM untuk melanjutkan.",
    );
  }

  const duplicate = await prisma.notification.findFirst({
    where: {
      eventType: "MANUAL",
      createdById: actor.user.id,
      title: input.title,
      body: input.body,
      createdAt: {
        gte: new Date(Date.now() - MAX_MANUAL_DUPLICATE_WINDOW_MS),
      },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new ApiError(
      409,
      "NOTIFICATION_DUPLICATE",
      "Notifikasi serupa baru saja dikirim.",
    );
  }

  await recordRateLimitFailure(key, 3_600);

  const preferences = await loadPreferenceMap(
    recipients.map((recipient) => recipient.id),
    "MANUAL",
  );

  const created = await createNotificationRows({
    eventType: "MANUAL",
    module: "notifications",
    title: input.title,
    body: input.body,
    linkUrl: input.linkUrl ?? null,
    priority: "NORMAL",
    isMandatory: false,
    createdById: actor.user.id,
    channels: input.channels,
    recipients,
    preferences,
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.join(",") || null,
    },
    action: "NOTIFICATION_MANUAL_SENT",
    module: "notifications",
    entityType: "notification",
    entityId: created.id,
    description: "Mengirim notifikasi manual",
    metadata: {
      notificationId: created.id,
      recipientCount: recipients.length,
      channels: created.channels,
    },
  });

  const notification = await prisma.notification.findUniqueOrThrow({
    where: { id: created.id },
    select: { createdAt: true },
  });

  return {
    id: created.id,
    title: input.title,
    recipientCount: recipients.length,
    channels: created.channels,
    createdAt: notification.createdAt.toISOString(),
  };
}
