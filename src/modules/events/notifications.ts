import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { dispatchNotificationBestEffort } from "@/modules/notifications/dispatch";
import { externalRecipientSnapshot } from "@/modules/notifications/recipients";
import type { NotificationEventType } from "@/modules/notifications/constants";

type ParticipantEventNotificationType = Extract<
  NotificationEventType,
  | "EVENT_PARTICIPANT_SCHEDULE_CHANGED"
  | "EVENT_PARTICIPANT_CANCELLED"
  | "EVENT_REGISTRATION_CONFIRMED"
  | "EVENT_PARTICIPANT_CONFIRMED"
>;

export type EventNotificationTarget = {
  id: string;
  title: string;
  slug: string;
};

const BATCH_SIZE = 10;

function chunks<T>(values: T[], size: number): T[][] {
  const result: T[][] = [];

  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size));
  }

  return result;
}

/**
 * Mengirim email transaksional ke peserta event. Setiap peserta mendapat
 * notifikasi sendiri agar nama penerima dapat dipersonalisasi dan delivery log
 * dapat dicatat per alamat email.
 */
export async function notifyEventParticipants(input: {
  event: EventNotificationTarget;
  eventType: ParticipantEventNotificationType;
  action: string;
  dedupeKeyPrefix: string;
  dedupeKeySuffix?: string;
  participantIds?: string[];
  where?: Prisma.EventParticipantWhereInput;
}): Promise<{ total: number; queued: number; skippedNoEmail: number }> {
  let participants: Array<{
    id: string;
    displayName: string;
    externalEmail: string | null;
  }>;

  try {
    participants = await prisma.eventParticipant.findMany({
      where: {
        eventId: input.event.id,
        ...(input.participantIds ? { id: { in: input.participantIds } } : {}),
        ...(input.where ?? {}),
      },
      select: {
        id: true,
        displayName: true,
        externalEmail: true,
      },
      orderBy: { registeredAt: "asc" },
    });
  } catch (error) {
    console.error("Event participant notification query failed", {
      eventId: input.event.id,
      eventType: input.eventType,
      error,
    });

    return { total: 0, queued: 0, skippedNoEmail: 0 };
  }

  if (participants.length === 0) {
    return { total: 0, queued: 0, skippedNoEmail: 0 };
  }

  const link = `/kegiatan/${input.event.slug}`;
  const dedupeSuffix = input.dedupeKeySuffix
    ? `:${input.dedupeKeySuffix}`
    : "";
  let queued = 0;
  let skippedNoEmail = 0;

  for (const batch of chunks(participants, BATCH_SIZE)) {
    const results = await Promise.allSettled(
      batch.map((participant) => {
        if (!participant.externalEmail) {
          skippedNoEmail += 1;
        }

        return dispatchNotificationBestEffort({
          eventType: input.eventType,
          module: "events",
          entityType: "event",
          entityId: input.event.id,
          bypassRule: true,
          channels: ["EMAIL"],
          dedupeKey: `${input.dedupeKeyPrefix}:${input.event.id}:${participant.id}${dedupeSuffix}`,
          linkUrl: link,
          variables: {
            entityName: input.event.title,
            recipientName: participant.displayName,
            action: input.action,
            occurredAt: new Date().toISOString(),
            link,
          },
          recipientSnapshots: [
            externalRecipientSnapshot({
              id: participant.id,
              label: participant.displayName,
              email: participant.externalEmail,
            }),
          ],
        });
      }),
    );

    for (const result of results) {
      if (
        result.status === "fulfilled" &&
        result.value &&
        result.value.notificationId
      ) {
        queued += result.value.recipientCount;
      }
    }
  }

  return { total: participants.length, queued, skippedNoEmail };
}
