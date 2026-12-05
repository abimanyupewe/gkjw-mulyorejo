import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import { getRateLimit, rateLimitHeaders, recordRateLimitFailure } from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { NOTIFICATION_RATE_LIMITS } from "./constants";
import type { NotificationListQuery } from "./schemas";
import { toNotificationItem } from "./serializers";

async function enforceRateLimit(
  actor: AuthSession,
  scope: string,
  limit: number,
): Promise<void> {
  const key = `notifications:${scope}:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, limit);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan notifikasi. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, 60);
}

function visibleWhere(
  actor: AuthSession,
  eventType?: string,
): Prisma.NotificationRecipientWhereInput {
  return {
    userId: actor.user.id,
    notification: {
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      deliveryLogs: {
        some: {
          channel: "IN_APP",
          status: "SENT",
          recipient: { userId: actor.user.id },
        },
      },
      ...(eventType ? { eventType } : {}),
    },
  };
}

export async function listNotifications(
  actor: AuthSession,
  query: NotificationListQuery,
) {
  requirePermission(actor, "notifications.read");
  await enforceRateLimit(actor, "read", NOTIFICATION_RATE_LIMITS.read);

  const pagination = getPagination(query);
  const where: Prisma.NotificationRecipientWhereInput = {
    ...visibleWhere(actor, query.eventType),
    ...(query.unreadOnly ? { readAt: null } : {}),
  };

  const [total, unreadCount, rows] = await prisma.$transaction([
    prisma.notificationRecipient.count({ where }),
    prisma.notificationRecipient.count({
      where: { ...visibleWhere(actor, query.eventType), readAt: null },
    }),
    prisma.notificationRecipient.findMany({
      where,
      include: { notification: true },
      orderBy: { notification: { createdAt: query.order } },
      skip: pagination.skip,
      take: pagination.take,
    }),
  ]);

  return {
    data: rows.map(toNotificationItem),
    meta: {
      ...paginationMeta(pagination.page, pagination.limit, total),
      unreadCount,
    },
  };
}

export async function getUnreadNotificationCount(actor: AuthSession) {
  requirePermission(actor, "notifications.read");
  await enforceRateLimit(actor, "read", NOTIFICATION_RATE_LIMITS.read);

  const count = await prisma.notificationRecipient.count({
    where: { ...visibleWhere(actor), readAt: null },
  });

  return { count };
}

export async function markNotificationRead(actor: AuthSession, id: string) {
  requirePermission(actor, "notifications.read");
  await enforceRateLimit(actor, "mark-read", NOTIFICATION_RATE_LIMITS.markRead);

  const recipient = await prisma.notificationRecipient.findFirst({
    where: {
      notificationId: id,
      ...visibleWhere(actor),
    },
    select: { id: true, readAt: true },
  });

  if (!recipient) {
    throw new ApiError(
      404,
      "NOTIFICATION_NOT_FOUND",
      "Notifikasi tidak ditemukan.",
    );
  }

  if (recipient.readAt) {
    return {
      id,
      isRead: true,
      readAt: recipient.readAt.toISOString(),
    };
  }

  const readAt = new Date();
  await prisma.notificationRecipient.update({
    where: { id: recipient.id },
    data: { readAt },
  });

  return { id, isRead: true, readAt: readAt.toISOString() };
}

export async function markAllNotificationsRead(
  actor: AuthSession,
  requestId: string,
) {
  requirePermission(actor, "notifications.read");
  await enforceRateLimit(actor, "mark-read", NOTIFICATION_RATE_LIMITS.markRead);

  const result = await prisma.notificationRecipient.updateMany({
    where: { ...visibleWhere(actor), readAt: null },
    data: { readAt: new Date() },
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.join(",") || null,
    },
    action: "NOTIFICATION_READ_ALL",
    module: "notifications",
    entityType: "notification_recipient",
    entityId: actor.user.id,
    description: "Menandai semua notifikasi sebagai dibaca",
    metadata: { updated: result.count },
  });

  return { updated: result.count };
}
