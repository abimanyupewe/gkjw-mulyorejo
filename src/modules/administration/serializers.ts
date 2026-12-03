import { formatDateOnly } from "@/modules/members/normalize";
import type {
  AdministrationDetailRecord,
  AdministrationHistoryRecord,
  AdministrationListRecord,
  AdministrationTypeListRecord,
} from "./includes";

type UserSummary = { id: string; fullName: string } | null;

function userSummary(value: UserSummary) {
  return value ? { id: value.id, name: value.fullName } : null;
}

type RequirementLike = {
  id: string;
  typeId: string;
  code: string;
  name: string;
  description: string | null;
  isMandatory: boolean;
  requiresDocument: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export function toAdministrationRequirement(requirement: RequirementLike) {
  return {
    id: requirement.id,
    typeId: requirement.typeId,
    code: requirement.code,
    name: requirement.name,
    description: requirement.description,
    isMandatory: requirement.isMandatory,
    requiresDocument: requirement.requiresDocument,
    isActive: requirement.isActive,
    sortOrder: requirement.sortOrder,
    createdAt: requirement.createdAt.toISOString(),
    updatedAt: requirement.updatedAt.toISOString(),
  };
}

export function toAdministrationType(
  type: AdministrationTypeListRecord,
  activeAdministrationCount: number,
) {
  return {
    id: type.id,
    code: type.code,
    name: type.name,
    description: type.description,
    requiresNumber: type.requiresNumber,
    isActive: type.isActive,
    sortOrder: type.sortOrder,
    requirementCount: type._count.requirements,
    activeAdministrationCount,
    administrationCount: type._count.administrations,
    requirements: type.requirements.map(toAdministrationRequirement),
    createdAt: type.createdAt.toISOString(),
    updatedAt: type.updatedAt.toISOString(),
  };
}

type ParticipantLike = {
  id: string;
  administrationId: string;
  memberId: string | null;
  name: string;
  role: string;
  notes: string | null;
  createdAt: Date;
  member: {
    id: string;
    fullName: string;
    memberNumber: string;
    status: string;
  } | null;
};

export function toAdministrationParticipant(participant: ParticipantLike) {
  return {
    id: participant.id,
    memberId: participant.memberId,
    member: participant.member
      ? {
          id: participant.member.id,
          name: participant.member.fullName,
          memberNumber: participant.member.memberNumber,
          status: participant.member.status,
        }
      : null,
    name: participant.name,
    role: participant.role,
    notes: participant.notes,
    createdAt: participant.createdAt.toISOString(),
  };
}

type SubmissionDocumentLike = {
  id: string;
  documentNumber: string | null;
  driveUrl: string;
  uploadedAt: Date;
  archivedAt: Date | null;
};

type SubmissionLike = {
  id: string;
  administrationId: string;
  requirementId: string | null;
  requirementCode: string;
  requirementName: string;
  isMandatory: boolean;
  requiresDocument: boolean;
  isCompleted: boolean;
  documentId: string | null;
  notes: string | null;
  completedAt: Date | null;
  completedBy: string | null;
  document: SubmissionDocumentLike | null;
  requirement?: { id: string; sortOrder: number } | null;
};

export function toAdministrationSubmission(submission: SubmissionLike) {
  return {
    submissionId: submission.id,
    requirementId: submission.requirementId,
    code: submission.requirementCode,
    name: submission.requirementName,
    isMandatory: submission.isMandatory,
    requiresDocument: submission.requiresDocument,
    isCompleted: submission.isCompleted,
    documentId: submission.documentId,
    document: submission.document
      ? {
          id: submission.document.id,
          documentNumber: submission.document.documentNumber,
          driveUrl: submission.document.driveUrl,
          uploadedAt: submission.document.uploadedAt.toISOString(),
          archivedAt: submission.document.archivedAt?.toISOString() ?? null,
        }
      : null,
    notes: submission.notes,
    completedAt: submission.completedAt?.toISOString() ?? null,
    completedBy: submission.completedBy,
  };
}

type DocumentLike = {
  id: string;
  administrationId: string;
  requirementId: string | null;
  documentNumber: string | null;
  driveUrl: string;
  uploadedBy: string;
  uploadedAt: Date;
  archivedAt: Date | null;
  notes: string | null;
};

export function toAdministrationDocument(document: DocumentLike) {
  return {
    id: document.id,
    administrationId: document.administrationId,
    requirementId: document.requirementId,
    documentNumber: document.documentNumber,
    driveUrl: document.driveUrl,
    uploadedAt: document.uploadedAt.toISOString(),
    archivedAt: document.archivedAt?.toISOString() ?? null,
    notes: document.notes,
  };
}

export function toAdministrationList(record: AdministrationListRecord) {
  return {
    id: record.id,
    type: {
      id: record.type.id,
      code: record.type.code,
      name: record.type.name,
      requiresNumber: record.type.requiresNumber,
    },
    administrationNumber: record.administrationNumber,
    subject: {
      memberId: record.subjectMemberId,
      name: record.subjectName,
    },
    eventDate: formatDateOnly(record.eventDate),
    recordedDate: formatDateOnly(record.recordedDate),
    status: record.status,
    isHistorical: record.isHistorical,
    incompleteRequiredCount: record.submissions.length,
    createdBy: userSummary(record.createdByUser),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toAdministrationDetail(record: AdministrationDetailRecord) {
  return {
    id: record.id,
    type: {
      id: record.type.id,
      code: record.type.code,
      name: record.type.name,
      requiresNumber: record.type.requiresNumber,
    },
    administrationNumber: record.administrationNumber,
    subject: {
      memberId: record.subjectMemberId,
      name: record.subjectName,
      member: record.subjectMember
        ? {
            id: record.subjectMember.id,
            name: record.subjectMember.fullName,
            memberNumber: record.subjectMember.memberNumber,
            status: record.subjectMember.status,
          }
        : null,
    },
    eventDate: formatDateOnly(record.eventDate),
    recordedDate: formatDateOnly(record.recordedDate),
    status: record.status,
    isHistorical: record.isHistorical,
    notes: record.notes,
    rejectionReason: record.rejectionReason,
    submittedAt: record.submittedAt?.toISOString() ?? null,
    verifiedAt: record.verifiedAt?.toISOString() ?? null,
    verifiedBy: userSummary(record.verifiedByUser),
    approvedAt: record.approvedAt?.toISOString() ?? null,
    approvedBy: userSummary(record.approvedByUser),
    issuedAt: record.issuedAt?.toISOString() ?? null,
    issuedBy: userSummary(record.issuedByUser),
    archivedAt: record.archivedAt?.toISOString() ?? null,
    createdBy: userSummary(record.createdByUser),
    updatedBy: userSummary(record.updatedByUser),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    participants: record.participants.map(toAdministrationParticipant),
    requirements: record.submissions.map(toAdministrationSubmission),
    incompleteRequiredCount: record.submissions.filter(
      (submission) => submission.isMandatory && !submission.isCompleted,
    ).length,
    documents: record.documents.map(toAdministrationDocument),
    deathConfirmation: record.deathConfirmation
      ? {
          id: record.deathConfirmation.id,
          deathDate: formatDateOnly(record.deathConfirmation.deathDate),
          confirmedByName: record.deathConfirmation.confirmedByName,
          confirmedByRelation:
            record.deathConfirmation.confirmedByRelation,
          confirmedAt:
            record.deathConfirmation.confirmedAt.toISOString(),
          statusAppliedAt:
            record.deathConfirmation.statusAppliedAt.toISOString(),
        }
      : null,
  };
}

export function toAdministrationHistory(history: AdministrationHistoryRecord) {
  return {
    id: history.id,
    action: history.action,
    fromStatus: history.fromStatus,
    toStatus: history.toStatus,
    actor: userSummary(history.actor),
    notes: history.notes,
    createdAt: history.createdAt.toISOString(),
  };
}
