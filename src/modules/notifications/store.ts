import { prisma } from "@/lib/prisma";
import type {
  NotificationChannel,
  NotificationEventType,
  NotificationPriority,
} from "./constants";
import type { NotificationRecipientSnapshot } from "./recipients";

export type PreferenceSnapshot = {
  inAppEnabled: boolean;
  emailEnabled: boolean;
};

export async function loadPreferenceMap(
  userIds: string[],
  eventType: NotificationEventType,
): Promise<Map<string, PreferenceSnapshot>> {
  if (userIds.length === 0) {
    return new Map();
  }

  const rows = await prisma.notificationPreference.findMany({
    where: { userId: { in: userIds }, eventType },
    select: { userId: true, inAppEnabled: true, emailEnabled: true },
  });

  return new Map(
    rows.map((row) => [
      row.userId,
      { inAppEnabled: row.inAppEnabled, emailEnabled: row.emailEnabled },
    ]),
  );
}

type PersistNotificationInput = {
  eventType: NotificationEventType;
  module: string;
  entityType?: string | null;
  entityId?: string | null;
  title: string;
  body: string;
  linkUrl?: string | null;
  priority: NotificationPriority;
  isMandatory: boolean;
  dedupeKey?: string | null;
  templateId?: string | null;
  createdById?: string | null;
  expiresAt?: Date | null;
  channels: NotificationChannel[];
  recipients: NotificationRecipientSnapshot[];
  preferences: Map<string, PreferenceSnapshot>;
};

function deliveryLogsFor(
  recipient: NotificationRecipientSnapshot,
  channels: NotificationChannel[],
  isMandatory: boolean,
  preference: PreferenceSnapshot | undefined,
  now: Date,
) {
  const logs: Array<{
    channel: NotificationChannel;
    status: string;
    errorCode?: string | null;
    attempts: number;
    sentAt?: Date | null;
  }> = [];

  for (const channel of new Set(channels)) {
    if (channel === "IN_APP") {
      const enabled = isMandatory || (preference?.inAppEnabled ?? true);

      logs.push(
        enabled
          ? { channel, status: "SENT", attempts: 1, sentAt: now }
          : {
              channel,
              status: "SKIPPED",
              errorCode: "PREFERENCE_OFF",
              attempts: 0,
            },
      );
      continue;
    }

    if (!recipient.email) {
      logs.push({
        channel,
        status: "SKIPPED",
        errorCode: "NO_EMAIL",
        attempts: 0,
      });
      continue;
    }

    const enabled = isMandatory || (preference?.emailEnabled ?? true);

    logs.push(
      enabled
        ? { channel, status: "PENDING", attempts: 0 }
        : {
            channel,
            status: "SKIPPED",
            errorCode: "PREFERENCE_OFF",
            attempts: 0,
          },
    );
  }

  return logs;
}

export async function createNotificationRows(
  input: PersistNotificationInput,
): Promise<{ id: string; recipientCount: number; channels: NotificationChannel[] }> {
  const now = new Date();
  const channels = [...new Set(input.channels)];

  const created = await prisma.$transaction(async (tx) => {
    const notification = await tx.notification.create({
      data: {
        eventType: input.eventType,
        module: input.module,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        title: input.title.slice(0, 150),
        body: input.body.slice(0, 2_000),
        linkUrl: input.linkUrl ?? null,
        priority: input.priority,
        isMandatory: input.isMandatory,
        dedupeKey: input.dedupeKey ?? null,
        templateId: input.templateId ?? null,
        createdById: input.createdById ?? null,
        expiresAt: input.expiresAt ?? null,
        recipients: {
          create: input.recipients.map((recipient) => ({
            userId: recipient.id,
            userLabel: recipient.label,
            userEmail: recipient.email,
          })),
        },
      },
      select: {
        id: true,
        recipients: { select: { id: true, userId: true } },
      },
    });

    const recipientIdByUser = new Map(
      notification.recipients.flatMap((recipient) =>
        recipient.userId ? [[recipient.userId, recipient.id] as const] : [],
      ),
    );
    const logs = input.recipients.flatMap((recipient) => {
      const recipientId = recipientIdByUser.get(recipient.id);

      if (!recipientId) {
        return [];
      }

      return deliveryLogsFor(
        recipient,
        channels,
        input.isMandatory,
        input.preferences.get(recipient.id),
        now,
      ).map((log) => ({
        notificationId: notification.id,
        recipientId,
        ...log,
      }));
    });

    if (logs.length > 0) {
      await tx.notificationDeliveryLog.createMany({ data: logs });
    }

    return notification;
  });

  return {
    id: created.id,
    recipientCount: input.recipients.length,
    channels,
  };
}
