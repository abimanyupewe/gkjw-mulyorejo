import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import {
  CHURCH_NAME,
  EMAIL_MAX_ATTEMPTS,
  EMAIL_RETRY_BACKOFF_MINUTES,
  EVENT_TEMPLATE_CODE,
  MAX_RECIPIENTS,
  isMandatoryEvent,
  isNotificationChannel,
  type NotificationChannel,
  type NotificationEventType,
  type NotificationPriority,
  type NotificationRecipientType,
} from "./constants";
import {
  notificationRecipientKey,
  resolveNotificationRecipients,
  type NotificationRecipientSnapshot,
} from "./recipients";
import { loadPreferenceMap, createNotificationRows } from "./store";
import { renderHtml, renderTemplate, type TemplateVariables } from "./templates";

const WIB_DATETIME = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  dateStyle: "long",
  timeStyle: "short",
});

export type DispatchNotificationInput = {
  eventType: NotificationEventType;
  module: string;
  entityType?: string | null;
  entityId?: string | null;
  title?: string | null;
  body?: string | null;
  linkUrl?: string | null;
  priority?: NotificationPriority;
  createdById?: string | null;
  recipientUserIds?: string[];
  recipientSnapshots?: NotificationRecipientSnapshot[];
  recipientType?: NotificationRecipientType;
  roleCodes?: string[];
  userIds?: string[];
  channels?: NotificationChannel[];
  bypassRule?: boolean;
  includeMandatoryRecipients?: boolean;
  dedupeKey?: string | null;
  expiresAt?: Date | null;
  variables?: TemplateVariables;
};

export type DispatchNotificationResult = {
  notificationId: string | null;
  recipientCount: number;
  channels: string[];
  deduped: boolean;
  skipped: boolean;
};

function isUniqueConstraint(error: unknown): boolean {
  return (error as { code?: unknown }).code === "P2002";
}

function buildVariables(input: DispatchNotificationInput): TemplateVariables {
  const now = new Date();
  const fallbackEntityName =
    input.variables?.entityName ??
    (input.entityType ? input.entityType.replaceAll("_", " ") : "Sistem");

  return {
    actorName: input.variables?.actorName ?? "Sistem",
    eventType: input.eventType,
    entityType: input.entityType ?? input.variables?.entityType ?? "",
    entityName: fallbackEntityName,
    action: input.variables?.action ?? "Periksa detail",
    occurredAt: input.variables?.occurredAt ?? WIB_DATETIME.format(now),
    link: input.linkUrl ?? input.variables?.link ?? "",
    churchName: CHURCH_NAME,
    recipientName: input.variables?.recipientName ?? "",
  };
}

function fallbackContent(eventType: NotificationEventType, variables: TemplateVariables) {
  const title = eventType
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
    .slice(0, 150);

  return {
    title,
    body: `Notifikasi ${title} untuk ${variables.entityName ?? "sistem"} pada ${variables.occurredAt ?? "saat ini"}.`.slice(
      0,
      2_000,
    ),
  };
}

async function renderContent(
  input: DispatchNotificationInput,
  channels: NotificationChannel[],
  variables: TemplateVariables,
): Promise<{
  title: string;
  body: string;
  templateId: string | null;
}> {
  const code = EVENT_TEMPLATE_CODE[input.eventType];
  const preferredChannel: NotificationChannel = channels.includes("IN_APP")
    ? "IN_APP"
    : "EMAIL";

  const template = await prisma.notificationTemplate.findUnique({
    where: { code_channel: { code, channel: preferredChannel } },
  });

  if (template && template.isActive) {
    const rendered = renderTemplate({
      subject: template.subject,
      body: template.body,
      variables,
    });
    const title =
      preferredChannel === "EMAIL"
        ? (rendered.subject ?? input.title ?? template.name)
        : (input.title ?? template.name);
    const body = input.body ?? rendered.body;

    return {
      title: title.slice(0, 150),
      body: body.slice(0, 2_000),
      templateId: template.id,
    };
  }

  if (input.title && input.body) {
    return {
      title: input.title.slice(0, 150),
      body: input.body.slice(0, 2_000),
      templateId: null,
    };
  }

  const fallback = fallbackContent(input.eventType, variables);

  return {
    title: (input.title ?? fallback.title).slice(0, 150),
    body: (input.body ?? fallback.body).slice(0, 2_000),
    templateId: null,
  };
}

export async function dispatchNotification(
  input: DispatchNotificationInput,
): Promise<DispatchNotificationResult> {
  const rule = input.bypassRule
    ? null
    : await prisma.notificationRule.findUnique({
        where: { eventType: input.eventType },
      });

  if (!input.bypassRule && (!rule || !rule.isActive)) {
    return {
      notificationId: null,
      recipientCount: 0,
      channels: [],
      deduped: false,
      skipped: true,
    };
  }

  const channels = (
    input.channels ??
    rule?.channels.filter((channel): channel is NotificationChannel =>
      isNotificationChannel(channel),
    ) ??
    []
  ).filter((channel, index, values) => values.indexOf(channel) === index);

  if (channels.length === 0) {
    return {
      notificationId: null,
      recipientCount: 0,
      channels: [],
      deduped: false,
      skipped: true,
    };
  }

  if (input.dedupeKey) {
    const existing = await prisma.notification.findUnique({
      where: { dedupeKey: input.dedupeKey },
      select: { id: true, _count: { select: { recipients: true } } },
    });

    if (existing) {
      await prisma.notification.update({
        where: { id: existing.id },
        data: { dedupeHits: { increment: 1 } },
      });

      return {
        notificationId: existing.id,
        recipientCount: existing._count.recipients,
        channels,
        deduped: true,
        skipped: false,
      };
    }
  }

  const recipientType =
    input.recipientType ??
    (rule?.recipientType as NotificationRecipientType | undefined) ??
    "ALL_CMS";
  const resolved = input.recipientSnapshots
    ? input.recipientSnapshots
    : await resolveNotificationRecipients({
        recipientType,
        roleCodes: input.roleCodes ?? rule?.roleCodes ?? [],
        userIds: input.userIds ?? rule?.userIds ?? [],
        explicitUserIds: input.recipientUserIds,
        includeMandatory: input.includeMandatoryRecipients,
        strict: false,
      });
  const mandatoryRecipients = input.includeMandatoryRecipients
    ? await resolveNotificationRecipients({
        recipientType: "MANDATORY",
        roleCodes: [],
        userIds: [],
        strict: false,
      })
    : [];
  const recipients = [
    ...new Map(
      [...resolved, ...mandatoryRecipients].map((recipient) => [
        notificationRecipientKey(recipient),
        recipient,
      ]),
    ).values(),
  ];

  if (recipients.length > MAX_RECIPIENTS) {
    throw new Error("Jumlah penerima notifikasi melebihi batas.");
  }

  const variables = buildVariables(input);
  const content = await renderContent(input, channels, variables);
  const preferences = await loadPreferenceMap(
    recipients.flatMap((recipient) =>
      recipient.userId === null
        ? []
        : [recipient.userId ?? recipient.id],
    ),
    input.eventType,
  );

  try {
    const created = await createNotificationRows({
      eventType: input.eventType,
      module: input.module,
      entityType: input.entityType,
      entityId: input.entityId,
      title: content.title,
      body: content.body,
      linkUrl:
        input.linkUrl ??
        (typeof variables.link === "string" && variables.link.length > 0
          ? variables.link
          : null),
      priority: isMandatoryEvent(input.eventType)
        ? "CRITICAL"
        : (input.priority ?? "NORMAL"),
      isMandatory: isMandatoryEvent(input.eventType),
      dedupeKey: input.dedupeKey,
      templateId: content.templateId,
      createdById: input.createdById,
      expiresAt: input.expiresAt,
      channels,
      recipients,
      preferences,
    });

    return {
      notificationId: created.id,
      recipientCount: created.recipientCount,
      channels,
      deduped: false,
      skipped: false,
    };
  } catch (error) {
    if (input.dedupeKey && isUniqueConstraint(error)) {
      const existing = await prisma.notification.findUniqueOrThrow({
        where: { dedupeKey: input.dedupeKey },
        select: { id: true, _count: { select: { recipients: true } } },
      });

      await prisma.notification.update({
        where: { id: existing.id },
        data: { dedupeHits: { increment: 1 } },
      });

      return {
        notificationId: existing.id,
        recipientCount: existing._count.recipients,
        channels,
        deduped: true,
        skipped: false,
      };
    }

    throw error;
  }
}

export async function dispatchNotificationBestEffort(
  input: DispatchNotificationInput,
): Promise<DispatchNotificationResult | null> {
  try {
    return await dispatchNotification(input);
  } catch (error) {
    console.error("Notification dispatch failed", {
      eventType: input.eventType,
      entityType: input.entityType,
      entityId: input.entityId,
      error,
    });
    return null;
  }
}

function isDue(log: {
  attempts: number;
  lastAttemptAt: Date | null;
}): boolean {
  if (log.attempts >= EMAIL_MAX_ATTEMPTS) {
    return false;
  }

  if (log.attempts === 0 || !log.lastAttemptAt) {
    return true;
  }

  const backoff = EMAIL_RETRY_BACKOFF_MINUTES[log.attempts - 1];

  if (!backoff) {
    return false;
  }

  return Date.now() >= log.lastAttemptAt.getTime() + backoff * 60_000;
}

export async function processNotificationEmailQueue(limit = 50): Promise<{
  processed: number;
  sent: number;
  failed: number;
  skipped: number;
}> {
  const candidates = await prisma.notificationDeliveryLog.findMany({
    where: {
      channel: "EMAIL",
      status: { in: ["PENDING", "FAILED"] },
      attempts: { lt: EMAIL_MAX_ATTEMPTS },
    },
    include: {
      recipient: { select: { userEmail: true, userLabel: true } },
      notification: { select: { title: true, body: true } },
    },
    orderBy: { createdAt: "asc" },
    take: Math.max(limit * 2, limit),
  });

  const due = candidates.filter(isDue).slice(0, Math.max(1, limit));
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const log of due) {
    const attempts = log.attempts + 1;
    const now = new Date();

    if (!log.recipient.userEmail) {
      await prisma.notificationDeliveryLog.update({
        where: { id: log.id },
        data: {
          status: "SKIPPED",
          attempts,
          lastAttemptAt: now,
          errorCode: "NO_EMAIL",
          errorMessage: "Penerima tidak memiliki email.",
        },
      });
      skipped += 1;
      continue;
    }

    const result = await sendEmail({
      to: log.recipient.userEmail,
      subject: log.notification.title,
      text: log.notification.body,
      html: renderHtml(log.notification.body, {}),
    });

    if (result.ok) {
      await prisma.notificationDeliveryLog.update({
        where: { id: log.id },
        data: {
          status: "SENT",
          attempts,
          lastAttemptAt: now,
          sentAt: now,
          providerMessageId: result.providerMessageId ?? null,
          errorCode: null,
          errorMessage: null,
        },
      });
      sent += 1;

      if (attempts > 1) {
        await recordAuditBestEffort({
          actor: "SYSTEM",
          action: "NOTIFICATION_EMAIL_RETRIED",
          module: "notifications",
          entityType: "notification_delivery_log",
          entityId: log.id,
          description: "Email notifikasi berhasil dikirim ulang",
          metadata: {
            deliveryLogId: log.id,
            notificationId: log.notificationId,
            attempts,
          },
        });
      }

      continue;
    }

    const willRetry = attempts < EMAIL_MAX_ATTEMPTS;

    await prisma.notificationDeliveryLog.update({
      where: { id: log.id },
      data: {
        status: willRetry ? "PENDING" : "FAILED",
        attempts,
        lastAttemptAt: now,
        errorCode: result.errorCode ?? "EMAIL_PROVIDER_ERROR",
        errorMessage: result.error?.slice(0, 500) ?? "Email gagal dikirim.",
      },
    });
    failed += 1;

    if (attempts > 1) {
      await recordAuditBestEffort({
        actor: "SYSTEM",
        action: "NOTIFICATION_EMAIL_RETRIED",
        module: "notifications",
        entityType: "notification_delivery_log",
        entityId: log.id,
        description: "Percobaan ulang email notifikasi",
        metadata: {
          deliveryLogId: log.id,
          notificationId: log.notificationId,
          attempts,
          errorCode: result.errorCode ?? "EMAIL_PROVIDER_ERROR",
        },
      });
    }

    await recordAuditBestEffort({
      actor: "SYSTEM",
      action: "NOTIFICATION_EMAIL_FAILED",
      module: "notifications",
      entityType: "notification_delivery_log",
      entityId: log.id,
      description: willRetry
        ? "Email notifikasi gagal dan akan dicoba ulang"
        : "Email notifikasi gagal permanen",
      metadata: {
        deliveryLogId: log.id,
        notificationId: log.notificationId,
        attempts,
        errorCode: result.errorCode ?? "EMAIL_PROVIDER_ERROR",
      },
    });
  }

  return { processed: due.length, sent, failed, skipped };
}
