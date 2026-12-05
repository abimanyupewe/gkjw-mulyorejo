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
import type {
  NotificationRuleListQuery,
  NotificationRuleUpdateInput,
} from "./schemas";
import { toRule } from "./serializers";

async function enforceRateLimit(actor: AuthSession): Promise<void> {
  const key = `notifications:rule-mutate:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, NOTIFICATION_RATE_LIMITS.mutate);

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

function assertStaleData(
  expectedUpdatedAt: string | undefined,
  actual: Date,
): void {
  if (
    expectedUpdatedAt !== undefined &&
    Math.abs(new Date(expectedUpdatedAt).getTime() - actual.getTime()) > 1_000
  ) {
    throw new ApiError(
      409,
      "NOTIFICATION_STALE_DATA",
      "Data sudah diubah pengguna lain. Muat ulang halaman.",
    );
  }
}

async function validateRoles(roleCodes: string[]): Promise<void> {
  const codes = [...new Set(roleCodes)];

  if (codes.length === 0) {
    return;
  }

  const count = await prisma.role.count({ where: { code: { in: codes } } });

  if (count !== codes.length) {
    throw new ApiError(
      422,
      "NOTIFICATION_ROLE_INVALID",
      "Role penerima tidak valid.",
    );
  }
}

async function validateUsers(userIds: string[]): Promise<void> {
  const ids = [...new Set(userIds)];

  if (ids.length === 0) {
    return;
  }

  const count = await prisma.user.count({ where: { id: { in: ids } } });

  if (count !== ids.length) {
    throw new ApiError(
      422,
      "NOTIFICATION_USER_INVALID",
      "Pengguna penerima tidak valid.",
    );
  }
}

export async function listNotificationRules(
  actor: AuthSession,
  query: NotificationRuleListQuery,
) {
  requirePermission(actor, "notifications.rules.manage");

  const pagination = getPagination(query);
  const where: Prisma.NotificationRuleWhereInput = {
    ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.notificationRule.count({ where }),
    prisma.notificationRule.findMany({
      where,
      orderBy: { eventType: "asc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
  ]);

  return {
    data: rows.map(toRule),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function updateNotificationRule(
  actor: AuthSession,
  id: string,
  input: NotificationRuleUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "notifications.rules.manage");
  await enforceRateLimit(actor);

  const existing = await prisma.notificationRule.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(
      404,
      "NOTIFICATION_RULE_NOT_FOUND",
      "Rule notifikasi tidak ditemukan.",
    );
  }

  if (existing.isMandatory) {
    throw new ApiError(
      409,
      "NOTIFICATION_RULE_MANDATORY",
      "Rule wajib tidak dapat diubah.",
    );
  }

  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);

  const recipientType = input.recipientType ?? existing.recipientType;

  if (recipientType === "ROLE") {
    await validateRoles(input.roleCodes ?? existing.roleCodes);
  }

  if (recipientType === "USERS") {
    await validateUsers(input.userIds ?? existing.userIds);
  }

  if (recipientType === "ROLE" && (input.roleCodes ?? existing.roleCodes).length === 0) {
    throw new ApiError(422, "VALIDATION_ERROR", "Pilih minimal satu role.");
  }

  if (recipientType === "USERS" && (input.userIds ?? existing.userIds).length === 0) {
    throw new ApiError(422, "VALIDATION_ERROR", "Pilih minimal satu pengguna.");
  }

  const updated = await prisma.notificationRule.update({
    where: { id },
    data: {
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.channels !== undefined ? { channels: input.channels } : {}),
      ...(input.recipientType !== undefined
        ? { recipientType: input.recipientType }
        : {}),
      ...(input.roleCodes !== undefined ? { roleCodes: input.roleCodes } : {}),
      ...(input.userIds !== undefined ? { userIds: input.userIds } : {}),
      ...(input.conditions !== undefined
        ? { conditions: input.conditions as Prisma.InputJsonValue }
        : {}),
      updatedById: actor.user.id,
    },
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.join(",") || null,
    },
    action: "NOTIFICATION_RULE_UPDATED",
    module: "notifications",
    entityType: "notification_rule",
    entityId: id,
    description: "Mengubah rule notifikasi",
    metadata: {
      ruleId: id,
      eventType: updated.eventType,
      channels: updated.channels,
    },
  });

  return toRule(updated);
}
