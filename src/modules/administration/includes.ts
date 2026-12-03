import type { Prisma } from "@/generated/prisma/client";

export const userSummarySelect = {
  select: { id: true, fullName: true },
} as const;

export const administrationTypeListInclude = {
  requirements: {
    orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
  },
  _count: {
    select: { administrations: true, requirements: true },
  },
} satisfies Prisma.AdministrationTypeInclude;

export const administrationListInclude = {
  type: {
    select: { id: true, code: true, name: true, requiresNumber: true },
  },
  createdByUser: userSummarySelect,
  submissions: {
    where: { isMandatory: true, isCompleted: false },
    select: {
      id: true,
      isMandatory: true,
      isCompleted: true,
      requiresDocument: true,
      documentId: true,
    },
  },
} satisfies Prisma.AdministrationInclude;

export const administrationDetailInclude = {
  type: {
    select: { id: true, code: true, name: true, requiresNumber: true },
  },
  subjectMember: {
    select: {
      id: true,
      fullName: true,
      memberNumber: true,
      status: true,
    },
  },
  participants: {
    orderBy: { createdAt: "asc" },
    include: {
      member: {
        select: {
          id: true,
          fullName: true,
          memberNumber: true,
          status: true,
        },
      },
    },
  },
  submissions: {
    orderBy: { id: "asc" },
    include: {
      requirement: {
        select: { id: true, sortOrder: true },
      },
      document: {
        select: {
          id: true,
          documentNumber: true,
          driveUrl: true,
          uploadedAt: true,
          archivedAt: true,
        },
      },
    },
  },
  documents: {
    where: { archivedAt: null },
    orderBy: { uploadedAt: "desc" },
  },
  createdByUser: userSummarySelect,
  updatedByUser: userSummarySelect,
  verifiedByUser: userSummarySelect,
  approvedByUser: userSummarySelect,
  issuedByUser: userSummarySelect,
  deathConfirmation: {
    select: {
      id: true,
      deathDate: true,
      confirmedByName: true,
      confirmedByRelation: true,
      confirmedAt: true,
      statusAppliedAt: true,
    },
  },
} satisfies Prisma.AdministrationInclude;

export const administrationHistoryInclude = {
  actor: userSummarySelect,
} satisfies Prisma.AdministrationHistoryInclude;

export type AdministrationTypeListRecord =
  Prisma.AdministrationTypeGetPayload<{
    include: typeof administrationTypeListInclude;
  }>;
export type AdministrationListRecord = Prisma.AdministrationGetPayload<{
  include: typeof administrationListInclude;
}>;
export type AdministrationDetailRecord = Prisma.AdministrationGetPayload<{
  include: typeof administrationDetailInclude;
}>;
export type AdministrationHistoryRecord =
  Prisma.AdministrationHistoryGetPayload<{
    include: typeof administrationHistoryInclude;
  }>;
