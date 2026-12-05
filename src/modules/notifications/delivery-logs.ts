import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import type { NotificationDeliveryLogQuery } from "./schemas";
import { toDeliveryLog } from "./serializers";

function startOfWibDay(value: string): Date {
  return new Date(`${value}T00:00:00+07:00`);
}

function endOfWibDay(value: string): Date {
  return new Date(`${value}T23:59:59.999+07:00`);
}

export async function listNotificationDeliveryLogs(
  actor: AuthSession,
  query: NotificationDeliveryLogQuery,
) {
  requirePermission(actor, "notifications.template.manage");

  const pagination = getPagination(query);
  const createdAt =
    query.dateFrom || query.dateTo
      ? {
          ...(query.dateFrom ? { gte: startOfWibDay(query.dateFrom) } : {}),
          ...(query.dateTo ? { lte: endOfWibDay(query.dateTo) } : {}),
        }
      : undefined;

  const where: Prisma.NotificationDeliveryLogWhereInput = {
    ...(query.channel ? { channel: query.channel } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(query.eventType
      ? { notification: { eventType: query.eventType } }
      : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.notificationDeliveryLog.count({ where }),
    prisma.notificationDeliveryLog.findMany({
      where,
      include: {
        recipient: { select: { userLabel: true, userEmail: true } },
        notification: { select: { eventType: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
  ]);

  return {
    data: rows.map(toDeliveryLog),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}
