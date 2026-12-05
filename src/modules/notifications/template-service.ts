import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import { getRateLimit, rateLimitHeaders, recordRateLimitFailure } from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import { sendEmail } from "@/lib/email";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import {
  CHURCH_NAME,
  NOTIFICATION_RATE_LIMITS,
  TEMPLATE_VARIABLES,
  isMandatoryEvent,
  isNotificationEventType,
} from "./constants";
import type {
  NotificationTemplateCreateInput,
  NotificationTemplateListQuery,
  NotificationTemplatePreviewInput,
  NotificationTemplateTestInput,
  NotificationTemplateUpdateInput,
} from "./schemas";
import {
  toTemplateDetail,
  toTemplateRevision,
  toTemplateSummary,
} from "./serializers";
import { assertTemplateVariables, renderTemplate } from "./templates";

const SAMPLE_VARIABLES = {
  actorName: "Budi Santoso",
  entityType: "worship_schedule",
  entityName: "Ibadah Minggu",
  action: "Periksa detail jadwal",
  occurredAt: "28 November 2026 pukul 08.00",
  link: "https://gkjwmulyorejo.or.id/cms/worship",
  churchName: CHURCH_NAME,
  recipientName: "Siti Aminah",
};

function isUniqueConstraint(error: unknown): boolean {
  return (error as { code?: unknown }).code === "P2002";
}

async function enforceRateLimit(
  actor: AuthSession,
  scope: string,
  limit: number,
  windowSeconds: number,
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

  await recordRateLimitFailure(key, windowSeconds);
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

function templateMandatory(code: string): boolean {
  return isNotificationEventType(code) && isMandatoryEvent(code);
}

function assertEmailSubject(
  channel: string,
  subject: string | null | undefined,
): void {
  if (channel === "EMAIL" && (!subject || subject.length < 3)) {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "Subjek template wajib diisi (3–150 karakter).",
    );
  }
}

async function findTemplateOrThrow(id: string) {
  const template = await prisma.notificationTemplate.findUnique({
    where: { id },
    include: {
      revisions: {
        orderBy: { revisionNumber: "desc" },
        take: 1,
        select: { revisionNumber: true },
      },
    },
  });

  if (!template) {
    throw new ApiError(
      404,
      "NOTIFICATION_TEMPLATE_NOT_FOUND",
      "Template notifikasi tidak ditemukan.",
    );
  }

  return template;
}

export async function listNotificationTemplates(
  actor: AuthSession,
  query: NotificationTemplateListQuery,
) {
  requirePermission(actor, "notifications.template.manage");

  const pagination = getPagination(query);
  const where: Prisma.NotificationTemplateWhereInput = {
    ...(query.channel ? { channel: query.channel } : {}),
    ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: "insensitive" } },
            { name: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.notificationTemplate.count({ where }),
    prisma.notificationTemplate.findMany({
      where,
      orderBy: [{ code: "asc" }, { channel: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
    }),
  ]);

  return {
    data: rows.map(toTemplateSummary),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function createNotificationTemplate(
  actor: AuthSession,
  input: NotificationTemplateCreateInput,
  requestId: string,
) {
  requirePermission(actor, "notifications.template.manage");
  await enforceRateLimit(actor, "template-mutate", NOTIFICATION_RATE_LIMITS.mutate, 60);

  assertTemplateVariables(input.subject, input.body);
  assertEmailSubject(input.channel, input.subject);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const template = await tx.notificationTemplate.create({
        data: {
          code: input.code,
          channel: input.channel,
          name: input.name,
          subject: input.subject ?? null,
          body: input.body,
          isActive: input.isActive,
          isMandatory: templateMandatory(input.code),
          createdById: actor.user.id,
          updatedById: actor.user.id,
          revisions: {
            create: {
              revisionNumber: 1,
              subject: input.subject ?? null,
              body: input.body,
              changedById: actor.user.id,
            },
          },
        },
        include: {
          revisions: {
            orderBy: { revisionNumber: "desc" },
            take: 1,
            select: { revisionNumber: true },
          },
        },
      });

      return template;
    });

    await recordAuditBestEffort({
      requestId,
      actor: {
        userId: actor.user.id,
        label: actor.user.fullName,
        role: actor.user.roles.join(",") || null,
      },
      action: "NOTIFICATION_TEMPLATE_CREATED",
      module: "notifications",
      entityType: "notification_template",
      entityId: created.id,
      description: "Membuat template notifikasi",
      metadata: {
        templateId: created.id,
        templateCode: created.code,
        channel: created.channel,
        revisionNumber: 1,
      },
    });

    return {
      ...toTemplateDetail(created),
      revisionNumber: 1,
    };
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "NOTIFICATION_TEMPLATE_DUPLICATE",
        "Kode template sudah dipakai pada kanal ini.",
      );
    }

    throw error;
  }
}

export async function updateNotificationTemplate(
  actor: AuthSession,
  id: string,
  input: NotificationTemplateUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "notifications.template.manage");
  await enforceRateLimit(actor, "template-mutate", NOTIFICATION_RATE_LIMITS.mutate, 60);

  const existing = await findTemplateOrThrow(id);
  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);

  if (existing.isMandatory && input.isActive === false) {
    throw new ApiError(
      409,
      "NOTIFICATION_TEMPLATE_MANDATORY",
      "Template notifikasi wajib tidak dapat dinonaktifkan.",
    );
  }

  const nextSubject =
    input.subject !== undefined ? input.subject : existing.subject;
  const nextBody = input.body !== undefined ? input.body : existing.body;

  assertTemplateVariables(nextSubject, nextBody);
  assertEmailSubject(existing.channel, nextSubject);

  const nextRevision = (existing.revisions[0]?.revisionNumber ?? 0) + 1;

  const updated = await prisma.$transaction(async (tx) => {
    const template = await tx.notificationTemplate.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.subject !== undefined ? { subject: input.subject } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        updatedById: actor.user.id,
      },
      include: {
        revisions: {
          orderBy: { revisionNumber: "desc" },
          take: 1,
          select: { revisionNumber: true },
        },
      },
    });

    await tx.notificationTemplateRevision.create({
      data: {
        templateId: id,
        revisionNumber: nextRevision,
        subject: template.subject,
        body: template.body,
        changedById: actor.user.id,
      },
    });

    return template;
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.join(",") || null,
    },
    action: "NOTIFICATION_TEMPLATE_UPDATED",
    module: "notifications",
    entityType: "notification_template",
    entityId: id,
    description: "Mengubah template notifikasi",
    metadata: {
      templateId: id,
      templateCode: updated.code,
      channel: updated.channel,
      revisionNumber: nextRevision,
    },
  });

  return {
    ...toTemplateDetail(updated),
    revisionNumber: nextRevision,
  };
}

export async function previewNotificationTemplate(
  actor: AuthSession,
  id: string,
  input: NotificationTemplatePreviewInput,
) {
  requirePermission(actor, "notifications.template.manage");
  const template = await findTemplateOrThrow(id);
  const allowed = new Set<string>(TEMPLATE_VARIABLES);
  const unknown = Object.keys(input.variables).filter(
    (variable) => !allowed.has(variable),
  );

  if (unknown.length > 0) {
    throw new ApiError(
      422,
      "NOTIFICATION_TEMPLATE_VARIABLE",
      "Variabel template tidak dikenal.",
      unknown.map((variable) => ({
        field: "variables",
        code: "UNKNOWN_VARIABLE",
        message: `Variabel {{${variable}}} tidak dikenal.`,
      })),
    );
  }

  return renderTemplate({
    subject: template.subject,
    body: template.body,
    variables: {
      ...SAMPLE_VARIABLES,
      eventType: template.code,
      ...input.variables,
    },
  });
}

export async function testNotificationTemplate(
  actor: AuthSession,
  id: string,
  input: NotificationTemplateTestInput,
  requestId: string,
) {
  requirePermission(actor, "notifications.template.manage");
  await enforceRateLimit(actor, "template-test", NOTIFICATION_RATE_LIMITS.testEmail, 3_600);

  const template = await findTemplateOrThrow(id);
  const rendered = renderTemplate({
    subject: template.subject,
    body: template.body,
    variables: {
      ...SAMPLE_VARIABLES,
      eventType: template.code,
      recipientName: actor.user.fullName,
    },
  });
  const result = await sendEmail({
    to: input.email ?? actor.user.email,
    subject: rendered.subject ?? template.name,
    text: rendered.body,
    html: rendered.bodyHtml,
  });

  if (!result.ok) {
    throw new ApiError(
      502,
      "NOTIFICATION_EMAIL_FAILED",
      "Email notifikasi gagal dikirim.",
    );
  }

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.join(",") || null,
    },
    action: "NOTIFICATION_TEMPLATE_TESTED",
    module: "notifications",
    entityType: "notification_template",
    entityId: id,
    description: "Mengirim email uji template notifikasi",
    metadata: {
      templateId: id,
      templateCode: template.code,
      channel: template.channel,
    },
  });

  return { status: "QUEUED" as const };
}

export async function listTemplateRevisions(actor: AuthSession, id: string) {
  requirePermission(actor, "notifications.template.manage");
  await findTemplateOrThrow(id);

  const rows = await prisma.notificationTemplateRevision.findMany({
    where: { templateId: id },
    orderBy: { revisionNumber: "desc" },
    include: { changedBy: { select: { fullName: true } } },
  });

  return rows.map(toTemplateRevision);
}

export async function restoreTemplateRevision(
  actor: AuthSession,
  id: string,
  revisionId: string,
  requestId: string,
) {
  requirePermission(actor, "notifications.template.manage");
  await enforceRateLimit(actor, "template-mutate", NOTIFICATION_RATE_LIMITS.mutate, 60);

  const template = await findTemplateOrThrow(id);
  const revision = await prisma.notificationTemplateRevision.findFirst({
    where: { id: revisionId, templateId: id },
  });

  if (!revision) {
    throw new ApiError(
      404,
      "NOTIFICATION_TEMPLATE_NOT_FOUND",
      "Revisi template notifikasi tidak ditemukan.",
    );
  }

  assertTemplateVariables(revision.subject, revision.body);
  assertEmailSubject(template.channel, revision.subject);

  const nextRevision = (template.revisions[0]?.revisionNumber ?? 0) + 1;

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.notificationTemplate.update({
      where: { id },
      data: {
        subject: revision.subject,
        body: revision.body,
        updatedById: actor.user.id,
      },
      include: {
        revisions: {
          orderBy: { revisionNumber: "desc" },
          take: 1,
          select: { revisionNumber: true },
        },
      },
    });

    await tx.notificationTemplateRevision.create({
      data: {
        templateId: id,
        revisionNumber: nextRevision,
        subject: revision.subject,
        body: revision.body,
        changedById: actor.user.id,
      },
    });

    return saved;
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.join(",") || null,
    },
    action: "NOTIFICATION_TEMPLATE_UPDATED",
    module: "notifications",
    entityType: "notification_template",
    entityId: id,
    description: "Memulihkan revisi template notifikasi",
    metadata: {
      templateId: id,
      templateCode: template.code,
      channel: template.channel,
      revisionNumber: nextRevision,
    },
  });

  return {
    ...toTemplateDetail(updated),
    revisionNumber: nextRevision,
  };
}
