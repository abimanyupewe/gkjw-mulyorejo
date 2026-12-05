import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getRateLimit, rateLimitHeaders, recordRateLimitFailure } from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import type { AuthSession } from "@/modules/auth/types";
import {
  NOTIFICATION_RATE_LIMITS,
  PARTICIPANT_EVENT_TYPES,
  PREFERENCE_EVENT_TYPES,
  isMandatoryEvent,
  isNotificationEventType,
} from "./constants";
import type { NotificationPreferencesUpdateInput } from "./schemas";

async function enforceRateLimit(actor: AuthSession): Promise<void> {
  const key = `notifications:preferences:${hashValue(actor.user.id)}`;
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

export async function listNotificationPreferences(actor: AuthSession) {
  const saved = await prisma.notificationPreference.findMany({
    where: { userId: actor.user.id },
  });
  const savedByEvent = new Map(saved.map((row) => [row.eventType, row]));

  return PREFERENCE_EVENT_TYPES.map((eventType) => {
    const mandatory = isMandatoryEvent(eventType);
    const row = savedByEvent.get(eventType);

    return {
      eventType,
      inAppEnabled: mandatory ? true : (row?.inAppEnabled ?? true),
      emailEnabled: mandatory ? true : (row?.emailEnabled ?? true),
      mandatory,
    };
  });
}

export async function updateNotificationPreferences(
  actor: AuthSession,
  input: NotificationPreferencesUpdateInput,
) {
  await enforceRateLimit(actor);

  for (const preference of input.preferences) {
    if (!isNotificationEventType(preference.eventType)) {
      throw new ApiError(
        422,
        "VALIDATION_ERROR",
        "Event notifikasi tidak valid.",
        [
          {
            field: "preferences.eventType",
            code: "INVALID_EVENT",
            message: `Event ${preference.eventType} tidak dikenal.`,
          },
        ],
      );
    }

    if (
      isMandatoryEvent(preference.eventType) ||
      PARTICIPANT_EVENT_TYPES.has(preference.eventType)
    ) {
      throw new ApiError(
        422,
        "NOTIFICATION_PREFERENCE_MANDATORY",
        "Preferensi tidak berlaku untuk notifikasi ini.",
      );
    }

    if (preference.eventType === "MANUAL") {
      throw new ApiError(
        422,
        "VALIDATION_ERROR",
        "Event notifikasi tidak valid.",
      );
    }
  }

  await prisma.$transaction(
    input.preferences.map((preference) =>
      prisma.notificationPreference.upsert({
        where: {
          userId_eventType: {
            userId: actor.user.id,
            eventType: preference.eventType,
          },
        },
        create: {
          userId: actor.user.id,
          eventType: preference.eventType,
          inAppEnabled: preference.inAppEnabled,
          emailEnabled: preference.emailEnabled,
        },
        update: {
          inAppEnabled: preference.inAppEnabled,
          emailEnabled: preference.emailEnabled,
        },
      }),
    ),
  );

  return listNotificationPreferences(actor);
}
