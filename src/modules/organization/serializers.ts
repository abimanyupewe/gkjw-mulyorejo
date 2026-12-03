import { formatDateOnly } from "@/modules/members/normalize";

type PositionLevel = "MAJELIS" | "PENGURUS" | "PELAYANAN" | "LAINNYA";
type PastorType = "PENDETA_JEMAAT" | "PENDETA_PEMBANTU" | "PENDETA_TAMU";
type MemberStatus = "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";

export type OrganizationPositionLike = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  level: PositionLevel;
  maxHolders: number;
  isActive: boolean;
  isPublic: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    assignments: number;
  };
};

export type OrganizationPeriodLike = {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  isPublished: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    assignments: number;
  };
};

export type OrganizationAssignmentLike = {
  id: string;
  periodId: string;
  positionId: string;
  memberId: string;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
  decreeNumber: string | null;
  notes: string | null;
  endedReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  period: {
    id: string;
    name: string;
    startDate: Date;
    endDate: Date;
  };
  position: {
    id: string;
    code: string;
    name: string;
    level: PositionLevel;
    maxHolders: number;
  };
  member: {
    id: string;
    memberNumber: string;
    fullName: string;
    status: MemberStatus;
  };
};

export type PastorAssignmentLike = {
  id: string;
  pastorName: string;
  pastorMemberId: string | null;
  type: PastorType;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
  decreeNumber: string | null;
  notes: string | null;
  endedReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  member: {
    id: string;
    memberNumber: string;
    fullName: string;
    status: MemberStatus;
  } | null;
};

export function toOrganizationPosition(position: OrganizationPositionLike) {
  return {
    id: position.id,
    code: position.code,
    name: position.name,
    description: position.description,
    level: position.level,
    maxHolders: position.maxHolders,
    activeHolderCount: position._count.assignments,
    isActive: position.isActive,
    isPublic: position.isPublic,
    sortOrder: position.sortOrder,
    createdAt: position.createdAt.toISOString(),
    updatedAt: position.updatedAt.toISOString(),
  };
}

export function toOrganizationPeriod(period: OrganizationPeriodLike) {
  return {
    id: period.id,
    name: period.name,
    startDate: formatDateOnly(period.startDate),
    endDate: formatDateOnly(period.endDate),
    isActive: period.isActive,
    isPublished: period.isPublished,
    assignmentCount: period._count.assignments,
    publishedAt: period.publishedAt?.toISOString() ?? null,
    createdAt: period.createdAt.toISOString(),
    updatedAt: period.updatedAt.toISOString(),
  };
}

export function toOrganizationAssignment(assignment: OrganizationAssignmentLike) {
  return {
    id: assignment.id,
    periodId: assignment.periodId,
    period: {
      id: assignment.period.id,
      name: assignment.period.name,
      startDate: formatDateOnly(assignment.period.startDate),
      endDate: formatDateOnly(assignment.period.endDate),
    },
    position: {
      id: assignment.position.id,
      code: assignment.position.code,
      name: assignment.position.name,
    },
    member: {
      id: assignment.member.id,
      fullName: assignment.member.fullName,
      memberNumber: assignment.member.memberNumber,
      status: assignment.member.status,
    },
    startDate: formatDateOnly(assignment.startDate),
    endDate: assignment.endDate ? formatDateOnly(assignment.endDate) : null,
    isActive: assignment.isActive,
    decreeNumber: assignment.decreeNumber,
    notes: assignment.notes,
    endedReason: assignment.endedReason,
    createdAt: assignment.createdAt.toISOString(),
    updatedAt: assignment.updatedAt.toISOString(),
  };
}

export function toPastorAssignment(pastor: PastorAssignmentLike) {
  return {
    id: pastor.id,
    pastorName: pastor.pastorName,
    type: pastor.type,
    startDate: formatDateOnly(pastor.startDate),
    endDate: pastor.endDate ? formatDateOnly(pastor.endDate) : null,
    isActive: pastor.isActive,
    decreeNumber: pastor.decreeNumber,
    notes: pastor.notes,
    endedReason: pastor.endedReason,
    member: pastor.member
      ? {
          id: pastor.member.id,
          memberNumber: pastor.member.memberNumber,
          fullName: pastor.member.fullName,
          status: pastor.member.status,
        }
      : null,
    createdAt: pastor.createdAt.toISOString(),
    updatedAt: pastor.updatedAt.toISOString(),
  };
}
