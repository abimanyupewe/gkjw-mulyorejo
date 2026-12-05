import { prisma } from "@/lib/prisma";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import {
  dateOnlyToUtc,
  todayWibDate,
} from "@/modules/members/normalize";
import { invalidatePublicCache } from "./service";
import { latestEventEnd } from "./schedule-time";

export type AutoCompleteResult = {
  scanned: number;
  completed: number;
  eventIds: string[];
};

/**
 * Menandai event PUBLISHED yang seluruh jadwalnya sudah lewat sebagai
 * COMPLETED. Idempoten: update hanya dilakukan bila status masih PUBLISHED.
 */
export async function autoCompletePastEvents(input?: {
  now?: Date;
  limit?: number;
}): Promise<AutoCompleteResult> {
  const now = input?.now ?? new Date();
  const limit = Math.min(Math.max(input?.limit ?? 200, 1), 500);
  const today = dateOnlyToUtc(todayWibDate(now));

  const candidates = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      lastScheduleDate: { lte: today },
    },
    select: {
      id: true,
      title: true,
      schedules: {
        select: { scheduleDate: true, endTime: true },
      },
    },
    orderBy: { lastScheduleDate: "asc" },
    take: limit,
  });

  const completedIds: string[] = [];

  for (const event of candidates) {
    const latestEnd = latestEventEnd(event.schedules);

    if (!latestEnd || latestEnd > now) {
      continue;
    }

    const updated = await prisma.event.updateMany({
      where: { id: event.id, status: "PUBLISHED" },
      data: {
        status: "COMPLETED",
        completedAt: now,
        updatedAt: now,
      },
    });

    if (updated.count !== 1) {
      continue;
    }

    completedIds.push(event.id);

    await recordAuditBestEffort({
      actor: "SYSTEM",
      action: "EVENT_COMPLETED",
      module: "events",
      entityType: "event",
      entityId: event.id,
      description: "Menandai event selesai secara otomatis",
      metadata: {
        eventId: event.id,
        statusFrom: "PUBLISHED",
        statusTo: "COMPLETED",
        automatic: true,
        latestScheduleEnd: latestEnd.toISOString(),
      },
    });
  }

  if (completedIds.length > 0) {
    invalidatePublicCache();
  }

  return {
    scanned: candidates.length,
    completed: completedIds.length,
    eventIds: completedIds,
  };
}
