import { formatDateOnly } from "@/modules/members/normalize";

type MinistryStatus = "ACTIVE" | "INACTIVE";
type MemberStatus = "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";

type MemberSummary = {
  id: string;
  memberNumber: string;
  fullName: string;
  status: MemberStatus;
};

type PositionSummary = {
  id: string;
  code: string;
  name: string;
};

export type MinistryCategoryLike = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    ministries: number;
  };
};

export type MinistryListLike = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  status: MinistryStatus;
  isPublic: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  category: {
    id: string;
    code: string;
    name: string;
  };
  periods: Array<{
    id: string;
    name: string;
  }>;
  _count: {
    memberships: number;
  };
};

export type MinistryPeriodLike = {
  id: string;
  ministryId: string;
  name: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    memberships: number;
  };
};

export type MinistryPositionLike = {
  id: string;
  ministryId: string;
  code: string;
  name: string;
  maxHolders: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    assignments: number;
  };
};

export type MinistryMembershipLike = {
  id: string;
  ministryId: string;
  memberId: string;
  periodId: string;
  joinedAt: Date;
  leftAt: Date | null;
  reason: string | null;
  notes: string | null;
  member: MemberSummary;
  period: {
    id: string;
    name: string;
  };
  assignments: Array<{
    id: string;
    isActive: boolean;
    position: PositionSummary;
  }>;
};

export type MinistryAssignmentLike = {
  id: string;
  ministryId: string;
  membershipId: string;
  positionId: string;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
  reason: string | null;
  createdAt: Date;
  updatedAt: Date;
  membership: {
    id: string;
    member: MemberSummary;
  };
  position: PositionSummary;
};

export function toMinistryCategory(category: MinistryCategoryLike) {
  return {
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
    ministryCount: category._count.ministries,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function toMinistryList(ministry: MinistryListLike) {
  const activePeriod = ministry.periods[0] ?? null;

  return {
    id: ministry.id,
    code: ministry.code,
    name: ministry.name,
    description: ministry.description,
    category: {
      id: ministry.category.id,
      code: ministry.category.code,
      name: ministry.category.name,
    },
    activeMemberCount: ministry._count.memberships,
    activePeriod: activePeriod
      ? { id: activePeriod.id, name: activePeriod.name }
      : null,
    status: ministry.status,
    isPublic: ministry.isPublic,
    sortOrder: ministry.sortOrder,
    createdAt: ministry.createdAt.toISOString(),
    updatedAt: ministry.updatedAt.toISOString(),
  };
}

export function toMinistryPeriod(period: MinistryPeriodLike) {
  return {
    id: period.id,
    ministryId: period.ministryId,
    name: period.name,
    startDate: formatDateOnly(period.startDate),
    endDate: formatDateOnly(period.endDate),
    isActive: period.isActive,
    memberCount: period._count?.memberships,
    createdAt: period.createdAt.toISOString(),
    updatedAt: period.updatedAt.toISOString(),
  };
}

export function toMinistryPosition(position: MinistryPositionLike) {
  return {
    id: position.id,
    ministryId: position.ministryId,
    code: position.code,
    name: position.name,
    maxHolders: position.maxHolders,
    activeHolderCount: position._count.assignments,
    sortOrder: position.sortOrder,
    isActive: position.isActive,
    createdAt: position.createdAt.toISOString(),
    updatedAt: position.updatedAt.toISOString(),
  };
}

export function toMinistryMembership(membership: MinistryMembershipLike) {
  const activeAssignment =
    membership.assignments.find((assignment) => assignment.isActive) ?? null;

  return {
    id: membership.id,
    membershipId: membership.id,
    ministryId: membership.ministryId,
    memberId: membership.memberId,
    periodId: membership.periodId,
    joinedAt: formatDateOnly(membership.joinedAt),
    leftAt: membership.leftAt ? formatDateOnly(membership.leftAt) : null,
    reason: membership.reason,
    notes: membership.notes,
    member: {
      id: membership.member.id,
      fullName: membership.member.fullName,
      memberNumber: membership.member.memberNumber,
      status: membership.member.status,
    },
    period: membership.period,
    position: activeAssignment
      ? {
          id: activeAssignment.position.id,
          code: activeAssignment.position.code,
          name: activeAssignment.position.name,
        }
      : null,
  };
}

export function toMinistryAssignment(assignment: MinistryAssignmentLike) {
  return {
    id: assignment.id,
    ministryId: assignment.ministryId,
    membershipId: assignment.membershipId,
    position: {
      id: assignment.position.id,
      code: assignment.position.code,
      name: assignment.position.name,
    },
    member: {
      id: assignment.membership.member.id,
      fullName: assignment.membership.member.fullName,
      memberNumber: assignment.membership.member.memberNumber,
    },
    startDate: formatDateOnly(assignment.startDate),
    endDate: assignment.endDate ? formatDateOnly(assignment.endDate) : null,
    isActive: assignment.isActive,
    reason: assignment.reason,
    createdAt: assignment.createdAt.toISOString(),
    updatedAt: assignment.updatedAt.toISOString(),
  };
}

export function toPublicMinistry(row: {
  id: string;
  code: string;
  name: string;
  description: string | null;
  categoryName: string;
  activeMemberCount: number | bigint;
  leaders: Array<{ position: string; fullName: string }>;
}) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    category: row.categoryName,
    activeMemberCount: Number(row.activeMemberCount),
    leaders: row.leaders,
  };
}
