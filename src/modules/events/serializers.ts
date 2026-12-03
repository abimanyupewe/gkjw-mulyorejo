import { formatDateOnly } from "@/modules/members/normalize";

export type EventCategory =
  | "IBADAH"
  | "PELAYANAN"
  | "PENDIDIKAN"
  | "SOSIAL"
  | "LAINNYA";
export type EventStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "COMPLETED"
  | "CANCELLED";
export type EventParticipantStatus =
  | "REGISTERED"
  | "CONFIRMED"
  | "CANCELLED"
  | "ATTENDED"
  | "NO_SHOW";
export type RegistrationEffectiveStatus =
  | "SCHEDULED"
  | "OPEN"
  | "FULL"
  | "CLOSED";

export function formatTimeOnly(value: Date): string {
  return value.toISOString().slice(11, 16);
}

export function timeOnlyToUtc(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

export type ParticipantSummary = {
  total: number;
  active: number;
  registered: number;
  confirmed: number;
  cancelled: number;
  attended: number;
  noShow: number;
};

export type EventScheduleLike = {
  id: string;
  eventId: string;
  title: string | null;
  scheduleDate: Date;
  startTime: Date;
  endTime: Date;
  location: string;
  notes: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export type EventRegistrationLike = {
  id: string;
  eventId: string;
  opensAt: Date;
  closesAt: Date;
  quota: number | null;
  isOpen: boolean;
  openedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type EventParticipantLike = {
  id: string;
  eventId: string;
  memberId: string | null;
  displayName: string;
  externalEmail: string | null;
  externalPhone: string | null;
  externalOrigin: string | null;
  status: EventParticipantStatus;
  registeredAt: Date;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  notes: string | null;
  createdAt?: Date;
  updatedAt: Date;
  member: {
    id: string;
    fullName: string;
    memberNumber: string;
    status: string;
  } | null;
};

export type EventListLike = {
  id: string;
  title: string;
  slug: string;
  category: EventCategory;
  status: EventStatus;
  firstScheduleDate: Date | null;
  lastScheduleDate: Date | null;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
  schedules: Array<{ id: string }>;
  registration: EventRegistrationLike | null;
};

export type EventDetailLike = {
  id: string;
  title: string;
  slug: string;
  category: EventCategory;
  description: string | null;
  coverImageUrl: string | null;
  isPublic: boolean;
  status: EventStatus;
  cancelReason: string | null;
  firstScheduleDate: Date | null;
  lastScheduleDate: Date | null;
  publishedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  schedules: EventScheduleLike[];
  registration: EventRegistrationLike | null;
  createdByUser: {
    id: string;
    fullName: string;
  } | null;
  updatedByUser: {
    id: string;
    fullName: string;
  } | null;
};

export function toEventSchedule(schedule: EventScheduleLike) {
  return {
    id: schedule.id,
    eventId: schedule.eventId,
    title: schedule.title,
    scheduleDate: formatDateOnly(schedule.scheduleDate),
    startTime: formatTimeOnly(schedule.startTime),
    endTime: formatTimeOnly(schedule.endTime),
    location: schedule.location,
    notes: schedule.notes,
    sortOrder: schedule.sortOrder,
    createdAt: schedule.createdAt.toISOString(),
    updatedAt: schedule.updatedAt.toISOString(),
  };
}

export function toEventParticipant(
  participant: EventParticipantLike,
  options: { includeConfidential?: boolean } = {},
) {
  return {
    id: participant.id,
    eventId: participant.eventId,
    member: participant.member
      ? {
          id: participant.member.id,
          fullName: participant.member.fullName,
          memberNumber: participant.member.memberNumber,
          status: participant.member.status,
        }
      : null,
    displayName: participant.displayName,
    externalEmail: options.includeConfidential
      ? participant.externalEmail
      : null,
    externalPhone: options.includeConfidential
      ? participant.externalPhone
      : null,
    externalOrigin: participant.externalOrigin,
    source: participant.memberId ? "MEMBER" : "EXTERNAL",
    status: participant.status,
    registeredAt: participant.registeredAt.toISOString(),
    confirmedAt: participant.confirmedAt
      ? participant.confirmedAt.toISOString()
      : null,
    cancelledAt: participant.cancelledAt
      ? participant.cancelledAt.toISOString()
      : null,
    cancelReason: options.includeConfidential
      ? participant.cancelReason
      : null,
    notes: participant.notes,
    updatedAt: participant.updatedAt.toISOString(),
  };
}

export function toEventRegistration(
  registration: EventRegistrationLike,
  options: {
    activeParticipantCount: number;
    effectiveStatus: RegistrationEffectiveStatus;
  },
) {
  const remainingQuota =
    registration.quota === null
      ? null
      : Math.max(0, registration.quota - options.activeParticipantCount);

  return {
    id: registration.id,
    eventId: registration.eventId,
    opensAt: registration.opensAt.toISOString(),
    closesAt: registration.closesAt.toISOString(),
    quota: registration.quota,
    isOpen: registration.isOpen,
    openedAt: registration.openedAt
      ? registration.openedAt.toISOString()
      : null,
    closedAt: registration.closedAt
      ? registration.closedAt.toISOString()
      : null,
    effectiveStatus: options.effectiveStatus,
    activeParticipantCount: options.activeParticipantCount,
    remainingQuota,
    createdAt: registration.createdAt.toISOString(),
    updatedAt: registration.updatedAt.toISOString(),
  };
}

export function toEventList(
  event: EventListLike,
  options: {
    activeParticipantCount: number;
    effectiveStatus: RegistrationEffectiveStatus;
  },
) {
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    category: event.category,
    status: event.status,
    firstScheduleDate: event.firstScheduleDate
      ? formatDateOnly(event.firstScheduleDate)
      : null,
    lastScheduleDate: event.lastScheduleDate
      ? formatDateOnly(event.lastScheduleDate)
      : null,
    scheduleCount: event.schedules.length,
    activeParticipantCount: options.activeParticipantCount,
    registrationStatus: options.effectiveStatus,
    quota: event.registration?.quota ?? null,
    isPublic: event.isPublic,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export function toEventDetail(
  event: EventDetailLike,
  options: {
    activeParticipantCount: number;
    effectiveStatus: RegistrationEffectiveStatus;
    participantSummary: ParticipantSummary;
  },
) {
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    category: event.category,
    description: event.description,
    coverImageUrl: event.coverImageUrl,
    isPublic: event.isPublic,
    status: event.status,
    cancelReason: event.cancelReason,
    firstScheduleDate: event.firstScheduleDate
      ? formatDateOnly(event.firstScheduleDate)
      : null,
    lastScheduleDate: event.lastScheduleDate
      ? formatDateOnly(event.lastScheduleDate)
      : null,
    publishedAt: event.publishedAt
      ? event.publishedAt.toISOString()
      : null,
    completedAt: event.completedAt
      ? event.completedAt.toISOString()
      : null,
    schedules: event.schedules.map(toEventSchedule),
    registration: event.registration
      ? toEventRegistration(event.registration, options)
      : null,
    participantSummary: options.participantSummary,
    createdBy: event.createdByUser
      ? {
          id: event.createdByUser.id,
          fullName: event.createdByUser.fullName,
        }
      : null,
    updatedBy: event.updatedByUser
      ? {
          id: event.updatedByUser.id,
          fullName: event.updatedByUser.fullName,
        }
      : null,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

function summaryFromDescription(description: string | null): string | null {
  if (!description) {
    return null;
  }

  const normalized = description.replace(/\s+/g, " ").trim();

  if (normalized.length <= 180) {
    return normalized;
  }

  const sliced = normalized.slice(0, 180);
  const lastSpace = sliced.lastIndexOf(" ");

  return `${sliced.slice(0, lastSpace > 80 ? lastSpace : 180).trimEnd()}…`;
}

export function toPublicEventList(
  event: EventListLike,
  options: {
    activeParticipantCount: number;
    effectiveStatus: RegistrationEffectiveStatus;
  },
) {
  const remainingQuota =
    event.registration?.quota === null || event.registration?.quota === undefined
      ? null
      : Math.max(
          0,
          event.registration.quota - options.activeParticipantCount,
        );

  return {
    slug: event.slug,
    title: event.title,
    category: event.category,
    summary: summaryFromDescription(
      (event as EventListLike & { description?: string | null }).description ??
        null,
    ),
    coverImageUrl:
      (event as EventListLike & { coverImageUrl?: string | null })
        .coverImageUrl ?? null,
    firstScheduleDate: event.firstScheduleDate
      ? formatDateOnly(event.firstScheduleDate)
      : null,
    lastScheduleDate: event.lastScheduleDate
      ? formatDateOnly(event.lastScheduleDate)
      : null,
    registrationStatus: options.effectiveStatus,
    remainingQuota,
  };
}

export function toPublicEventDetail(
  event: EventDetailLike,
  options: {
    activeParticipantCount: number;
    effectiveStatus: RegistrationEffectiveStatus;
    contact: { name: string; phone: string | null };
  },
) {
  return {
    slug: event.slug,
    title: event.title,
    category: event.category,
    description: event.description,
    coverImageUrl: event.coverImageUrl,
    schedules: event.schedules.map((schedule) => ({
      title: schedule.title,
      scheduleDate: formatDateOnly(schedule.scheduleDate),
      startTime: formatTimeOnly(schedule.startTime),
      endTime: formatTimeOnly(schedule.endTime),
      location: schedule.location,
    })),
    registration: event.registration
      ? {
          status: options.effectiveStatus,
          opensAt: event.registration.opensAt.toISOString(),
          closesAt: event.registration.closesAt.toISOString(),
          quota: event.registration.quota,
          activeParticipantCount: options.activeParticipantCount,
          remainingQuota:
            event.registration.quota === null
              ? null
              : Math.max(
                  0,
                  event.registration.quota - options.activeParticipantCount,
                ),
        }
      : null,
    contact: options.contact,
  };
}
