import { formatDateOnly } from "@/modules/members/normalize";

type MemberStatus = "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";
type ScheduleStatus = "DRAFT" | "PUBLISHED" | "COMPLETED" | "CANCELLED";
type OfficerRole =
  | "PENGKHOTBAH"
  | "LITURGI"
  | "DOA"
  | "PEMBACAAN_ALKITAB"
  | "PUJIAN"
  | "MULTIMEDIA"
  | "USHER"
  | "LAINNYA";

type MemberSummary = {
  id: string;
  memberNumber: string;
  fullName: string;
  status: MemberStatus;
};

type CategorySummary = {
  id: string;
  code: string;
  name: string;
};

export function formatTimeOnly(value: Date): string {
  return value.toISOString().slice(11, 16);
}

export function timeOnlyToUtc(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

export type WorshipCategoryLike = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  defaultDay: number | null;
  defaultTime: Date | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    schedules: number;
  };
};

export type WorshipScheduleListLike = {
  id: string;
  serviceDate: Date;
  startTime: Date;
  endTime: Date;
  location: string;
  theme: string;
  status: ScheduleStatus;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  category: CategorySummary;
  _count: {
    officers: number;
  };
  attendanceSummary: {
    id: string;
  } | null;
};

export type WorshipOfficerLike = {
  id: string;
  scheduleId: string;
  role: OfficerRole;
  memberId: string | null;
  externalName: string | null;
  externalOrigin: string | null;
  externalContact: string | null;
  note: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  member: MemberSummary | null;
};

export type WorshipScheduleDetailLike = {
  id: string;
  categoryId: string;
  serviceDate: Date;
  startTime: Date;
  endTime: Date;
  location: string;
  theme: string;
  notes: string | null;
  status: ScheduleStatus;
  cancelReason: string | null;
  publishedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  category: CategorySummary;
  officers: WorshipOfficerLike[];
  attendanceSummary: {
    id: string;
    memberCount: number;
    guestCount: number;
    totalCount: number;
    notes: string | null;
    recordedAt: Date;
    updatedAt: Date | null;
    lastChangeReason: string | null;
    recordedByUser: {
      id: string;
      fullName: string;
    };
  } | null;
  _count: {
    revisions: number;
  };
};

export type ScheduleRevisionLike = {
  id: string;
  scheduleId: string;
  revisionNumber: number;
  changedFields: string[];
  before: unknown;
  after: unknown;
  reason: string;
  createdAt: Date;
  actor: {
    id: string;
    fullName: string;
  };
};

export function toWorshipCategory(category: WorshipCategoryLike) {
  return {
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
    defaultDay: category.defaultDay,
    defaultTime: category.defaultTime
      ? formatTimeOnly(category.defaultTime)
      : null,
    scheduleCount: category._count.schedules,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function toWorshipScheduleList(schedule: WorshipScheduleListLike) {
  return {
    id: schedule.id,
    category: {
      id: schedule.category.id,
      code: schedule.category.code,
      name: schedule.category.name,
    },
    serviceDate: formatDateOnly(schedule.serviceDate),
    startTime: formatTimeOnly(schedule.startTime),
    endTime: formatTimeOnly(schedule.endTime),
    location: schedule.location,
    theme: schedule.theme,
    status: schedule.status,
    officerCount: schedule._count.officers,
    hasAttendance: schedule.attendanceSummary !== null,
    publishedAt: schedule.publishedAt
      ? schedule.publishedAt.toISOString()
      : null,
    createdAt: schedule.createdAt.toISOString(),
    updatedAt: schedule.updatedAt.toISOString(),
  };
}

export function toWorshipOfficer(
  officer: WorshipOfficerLike,
  options: { includeContact?: boolean } = {},
) {
  return {
    id: officer.id,
    scheduleId: officer.scheduleId,
    role: officer.role,
    member: officer.member
      ? {
          id: officer.member.id,
          fullName: officer.member.fullName,
          memberNumber: officer.member.memberNumber,
          status: officer.member.status,
        }
      : null,
    externalName: officer.externalName,
    externalOrigin: officer.externalOrigin,
    note: officer.note,
    sortOrder: officer.sortOrder,
    createdAt: officer.createdAt.toISOString(),
    updatedAt: officer.updatedAt.toISOString(),
    ...(options.includeContact && officer.memberId === null
      ? { externalContact: officer.externalContact }
      : {}),
  };
}

export function toWorshipAttendance(
  attendance: NonNullable<WorshipScheduleDetailLike["attendanceSummary"]>,
) {
  return {
    id: attendance.id,
    memberCount: attendance.memberCount,
    guestCount: attendance.guestCount,
    totalCount: attendance.totalCount,
    notes: attendance.notes,
    recordedAt: attendance.recordedAt.toISOString(),
    updatedAt: attendance.updatedAt ? attendance.updatedAt.toISOString() : null,
    lastChangeReason: attendance.lastChangeReason,
    recordedBy: {
      id: attendance.recordedByUser.id,
      fullName: attendance.recordedByUser.fullName,
    },
  };
}

export function toWorshipScheduleDetail(
  schedule: WorshipScheduleDetailLike,
  options: { includeContact?: boolean } = {},
) {
  return {
    id: schedule.id,
    category: {
      id: schedule.category.id,
      code: schedule.category.code,
      name: schedule.category.name,
    },
    serviceDate: formatDateOnly(schedule.serviceDate),
    startTime: formatTimeOnly(schedule.startTime),
    endTime: formatTimeOnly(schedule.endTime),
    location: schedule.location,
    theme: schedule.theme,
    notes: schedule.notes,
    status: schedule.status,
    cancelReason: schedule.cancelReason,
    publishedAt: schedule.publishedAt
      ? schedule.publishedAt.toISOString()
      : null,
    completedAt: schedule.completedAt
      ? schedule.completedAt.toISOString()
      : null,
    officers: schedule.officers.map((officer) =>
      toWorshipOfficer(officer, options),
    ),
    attendance: schedule.attendanceSummary
      ? toWorshipAttendance(schedule.attendanceSummary)
      : null,
    revisionCount: schedule._count.revisions,
    createdAt: schedule.createdAt.toISOString(),
    updatedAt: schedule.updatedAt.toISOString(),
  };
}

export function toScheduleRevision(revision: ScheduleRevisionLike) {
  return {
    id: revision.id,
    scheduleId: revision.scheduleId,
    revisionNumber: revision.revisionNumber,
    changedFields: revision.changedFields,
    before: revision.before,
    after: revision.after,
    reason: revision.reason,
    actor: {
      id: revision.actor.id,
      name: revision.actor.fullName,
    },
    createdAt: revision.createdAt.toISOString(),
  };
}

export function toWorshipPublicSchedule(schedule: {
  serviceDate: Date;
  startTime: Date;
  endTime: Date;
  category: { name: string };
  location: string;
  theme: string;
  officers: Array<{
    role: OfficerRole;
    member: { fullName: string } | null;
    externalName: string | null;
    externalOrigin: string | null;
  }>;
}) {
  return {
    serviceDate: formatDateOnly(schedule.serviceDate),
    startTime: formatTimeOnly(schedule.startTime),
    endTime: formatTimeOnly(schedule.endTime),
    category: schedule.category.name,
    location: schedule.location,
    theme: schedule.theme,
    officers: schedule.officers.map((officer) => ({
      role: officer.role,
      name: officer.member?.fullName ?? officer.externalName ?? "",
      origin: officer.member ? null : officer.externalOrigin,
    })),
  };
}
