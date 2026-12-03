import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import {
  getRateLimit,
  rateLimitHeaders,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import type { AuditAction } from "@/modules/audit-log/actions";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { markMemberDeceased } from "@/modules/members/mark-deceased";
import {
  dateOnlyToUtc,
  formatDateOnly,
  isFutureDate,
  todayWibDate,
} from "@/modules/members/normalize";
import {
  administrationDetailInclude,
  administrationHistoryInclude,
  administrationListInclude,
  administrationTypeListInclude,
  type AdministrationDetailRecord,
  type AdministrationListRecord,
  type AdministrationTypeListRecord,
} from "./includes";
import {
  toAdministrationDetail,
  toAdministrationDocument,
  toAdministrationHistory,
  toAdministrationList,
  toAdministrationParticipant,
  toAdministrationRequirement,
  toAdministrationSubmission,
  toAdministrationType,
} from "./serializers";
import type {
  AdministrationCreateInput,
  AdministrationDocumentFormInput,
  AdministrationHistoricalCreateInput,
  AdministrationIssueInput,
  AdministrationListQuery,
  AdministrationParticipantCreateInput,
  AdministrationRejectInput,
  AdministrationReopenInput,
  AdministrationRequirementCompletionInput,
  AdministrationRequirementCreateInput,
  AdministrationRequirementUpdateInput,
  AdministrationTypeCreateInput,
  AdministrationTypeUpdateInput,
  AdministrationUpdateInput,
  AdministrationWorkflowNotesInput,
  DeathConfirmationCreateInput,
} from "./schemas";

type AdministrationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "VERIFIED"
  | "APPROVED"
  | "ISSUED"
  | "ARCHIVED"
  | "REJECTED";

type AdministrationAction =
  | "CREATED"
  | "UPDATED"
  | "SUBMITTED"
  | "VERIFIED"
  | "APPROVED"
  | "REJECTED"
  | "ISSUED"
  | "ARCHIVED"
  | "REOPENED"
  | "REQUIREMENT_COMPLETED"
  | "REQUIREMENT_REOPENED"
  | "PARTICIPANT_ADDED"
  | "PARTICIPANT_REMOVED"
  | "DOCUMENT_UPLOADED"
  | "DOCUMENT_ARCHIVED"
  | "HISTORICAL_IMPORTED"
  | "DEATH_CONFIRMED";

const ACTIVE_TYPE_STATUSES: AdministrationStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "VERIFIED",
  "APPROVED",
];

const MEMBER_REQUIRED_TYPE_CODES = new Set([
  "BAPTIS",
  "SIDI",
  "PERNIKAHAN",
  "KEMATIAN",
  "PINDAH_MASUK",
  "PINDAH_KELUAR",
]);

const MAX_ACTIVE_DOCUMENTS = 20;
const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

const WIB_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function actorContext(actor: AuthSession) {
  return {
    userId: actor.user.id,
    label: actor.user.fullName,
    role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
  };
}

async function enforceRateLimit(
  actor: AuthSession,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const key = `administration:${scope}:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, limit);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan administrasi. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, windowSeconds);
}

function isUniqueConstraint(error: unknown): boolean {
  return (error as { code?: unknown }).code === "P2002";
}

function assertStaleData(
  expectedUpdatedAt: string | undefined,
  actual: Date,
): void {
  if (
    expectedUpdatedAt !== undefined &&
    Math.abs(new Date(expectedUpdatedAt).getTime() - actual.getTime()) > 1_000
  ) {
    throw new ApiError(
      409,
      "STALE_DATA",
      "Data sudah diubah pengguna lain. Muat ulang halaman.",
    );
  }
}

function assertEventDate(eventDate: string): void {
  if (eventDate < "1900-01-01") {
    throw new ApiError(422, "ADM_EVENT_DATE_INVALID", "Tanggal kejadian tidak valid.");
  }

  if (isFutureDate(eventDate)) {
    throw new ApiError(
      422,
      "ADM_EVENT_DATE_FUTURE",
      "Tanggal kejadian tidak boleh melebihi hari ini.",
    );
  }
}

function assertRecordedDate(eventDate: string, recordedDate: string): void {
  if (recordedDate < "1900-01-01" || isFutureDate(recordedDate)) {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "Tanggal pencatatan tidak valid.",
      [
        {
          field: "recordedDate",
          code: "DATE_INVALID",
          message: "Tanggal pencatatan tidak valid.",
        },
      ],
    );
  }

  if (recordedDate < eventDate) {
    throw new ApiError(
      422,
      "ADM_RECORDED_BEFORE_EVENT",
      "Tanggal pencatatan tidak boleh sebelum tanggal kejadian.",
    );
  }
}

function requireReason(reason: string): string {
  const normalized = reason.trim();

  if (normalized.length < 10) {
    throw new ApiError(
      422,
      "ADM_REJECT_REASON_REQUIRED",
      "Alasan wajib diisi, 10–300 karakter.",
    );
  }

  return normalized;
}

function getName(value: string | null | undefined, field: string): string {
  const name = value?.trim();

  if (!name || name.length < 2) {
    throw new ApiError(422, "VALIDATION_ERROR", "Nama wajib diisi (2–100 karakter).", [
      {
        field,
        code: "REQUIRED",
        message: "Nama wajib diisi (2–100 karakter).",
      },
    ]);
  }

  return name;
}

async function findAdministration(id: string): Promise<AdministrationDetailRecord> {
  const record = await prisma.administration.findUnique({
    where: { id },
    include: administrationDetailInclude,
  });

  if (!record) {
    throw new ApiError(404, "ADM_RECORD_NOT_FOUND", "Administrasi tidak ditemukan.");
  }

  return record;
}

async function findAdministrationType(
  id: string,
): Promise<AdministrationTypeListRecord> {
  const type = await prisma.administrationType.findUnique({
    where: { id },
    include: administrationTypeListInclude,
  });

  if (!type) {
    throw new ApiError(404, "ADM_TYPE_NOT_FOUND", "Jenis administrasi tidak ditemukan.");
  }

  return type;
}

async function activeAdministrationCount(typeId: string): Promise<number> {
  return prisma.administration.count({
    where: { typeId, status: { in: ACTIVE_TYPE_STATUSES } },
  });
}

async function appendHistory(
  tx: Prisma.TransactionClient,
  input: {
    administrationId: string;
    action: AdministrationAction;
    fromStatus?: AdministrationStatus | null;
    toStatus?: AdministrationStatus | null;
    actorId: string;
    notes?: string | null;
  },
): Promise<void> {
  await tx.administrationHistory.create({
    data: {
      administrationId: input.administrationId,
      action: input.action,
      fromStatus: input.fromStatus ?? null,
      toStatus: input.toStatus ?? null,
      actorId: input.actorId,
      notes: input.notes?.slice(0, 500) ?? null,
    },
  });
}

async function audit(
  actor: AuthSession,
  requestId: string,
  action: AuditAction,
  input: {
    description: string;
    entityType?: string | null;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
    changes?: Array<{
      fieldName: string;
      oldValue?: unknown;
      newValue?: unknown;
      sensitive?: boolean;
    }>;
  },
): Promise<void> {
  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action,
    module: "administration",
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    description: input.description,
    metadata: input.metadata,
    changes: input.changes,
  });
}

async function resolveSubject(
  typeCode: string,
  input: {
    subjectMemberId?: string | null;
    subjectName?: string | null;
  },
  options: { allowInactiveMember?: boolean } = {},
): Promise<{ subjectMemberId: string | null; subjectName: string }> {
  const memberRequired = MEMBER_REQUIRED_TYPE_CODES.has(typeCode);
  const subjectMemberId = input.subjectMemberId ?? null;

  if (memberRequired && !subjectMemberId) {
    throw new ApiError(
      422,
      "ADM_SUBJECT_MEMBER_REQUIRED",
      "Jenis administrasi ini memerlukan anggota jemaat.",
    );
  }

  if (subjectMemberId) {
    const member = await prisma.member.findUnique({
      where: { id: subjectMemberId },
      select: { id: true, fullName: true, status: true },
    });

    if (!member) {
      throw new ApiError(404, "MBR_NOT_FOUND", "Anggota tidak ditemukan.");
    }

    if (!options.allowInactiveMember && member.status !== "ACTIVE") {
      throw new ApiError(422, "ADM_MEMBER_NOT_ACTIVE", "Anggota tidak aktif.");
    }

    return { subjectMemberId: member.id, subjectName: member.fullName };
  }

  return {
    subjectMemberId: null,
    subjectName: getName(input.subjectName, "subjectName"),
  };
}

function incompleteDetails(record: AdministrationDetailRecord): Array<{
  field: string;
  code: string;
  message: string;
}> {
  const details: Array<{ field: string; code: string; message: string }> = [];

  for (const submission of record.submissions) {
    if (!submission.isMandatory) {
      continue;
    }

    if (!submission.isCompleted) {
      details.push({
        field: "requirements",
        code: "NOT_COMPLETED",
        message: `${submission.requirementName} belum dicentang.`,
      });
    }

    if (submission.requiresDocument && !submission.documentId) {
      details.push({
        field: "requirements",
        code: "MISSING_DOCUMENT",
        message: `${submission.requirementName} belum dilengkapi.`,
      });
    }
  }

  return details;
}

function assertRequirementsComplete(record: AdministrationDetailRecord): void {
  const details = incompleteDetails(record);

  if (details.length > 0) {
    throw new ApiError(
      422,
      "ADM_REQUIREMENTS_INCOMPLETE",
      "Persyaratan wajib belum lengkap.",
      details,
    );
  }
}

function assertStatus(
  record: { status: AdministrationStatus },
  expected: AdministrationStatus | AdministrationStatus[],
): void {
  const allowed = Array.isArray(expected) ? expected : [expected];

  if (!allowed.includes(record.status)) {
    throw new ApiError(
      409,
      "ADM_INVALID_TRANSITION",
      "Perubahan status tidak diizinkan.",
    );
  }
}

function wibDate(value: Date): string {
  return WIB_DATE_FORMATTER.format(value);
}

function romanMonth(dateOnly: string): string {
  return ROMAN_MONTHS[Number(dateOnly.slice(5, 7)) - 1] ?? "I";
}

async function nextAdministrationNumber(
  tx: Prisma.TransactionClient,
  typeCode: string,
  dateOnly: string,
): Promise<string> {
  const rows = await tx.$queryRaw<Array<{ seq: bigint }>>`
    SELECT nextval('administration_number_seq') AS seq
  `;
  const seq = Number(rows[0]?.seq ?? 0);

  return `${String(seq).padStart(3, "0")}/${typeCode}/${romanMonth(dateOnly)}/${dateOnly.slice(0, 4)}`;
}

export async function listAdministrationTypes(
  actor: AuthSession,
  query: { isActive?: boolean } = {},
) {
  requirePermission(actor, "administration.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const types = await prisma.administrationType.findMany({
    where:
      query.isActive === undefined ? {} : { isActive: query.isActive },
    orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    include: administrationTypeListInclude,
  });

  const counts = await prisma.administration.groupBy({
    by: ["typeId"],
    where: {
      typeId: { in: types.map((type) => type.id) },
      status: { in: ACTIVE_TYPE_STATUSES },
    },
    _count: { _all: true },
  });
  const countByType = new Map(
    counts.map((count) => [count.typeId, count._count._all]),
  );

  return types.map((type) =>
    toAdministrationType(type, countByType.get(type.id) ?? 0),
  );
}

export async function createAdministrationType(
  actor: AuthSession,
  input: AdministrationTypeCreateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.type.manage");
  await enforceRateLimit(actor, "mutate", 60, 60);

  try {
    const type = await prisma.administrationType.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        requiresNumber: input.requiresNumber,
        sortOrder: input.sortOrder,
      },
      include: administrationTypeListInclude,
    });

    await audit(actor, requestId, "ADMINISTRATION_TYPE_CREATED", {
      description: "Membuat jenis administrasi",
      entityType: "administration_type",
      entityId: type.id,
      metadata: {
        administrationTypeId: type.id,
        administrationTypeCode: type.code,
        name: type.name,
        isActive: type.isActive,
      },
    });

    return toAdministrationType(type, 0);
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_TYPE_CODE_DUPLICATE",
        "Kode jenis sudah dipakai.",
      );
    }

    throw error;
  }
}

export async function updateAdministrationType(
  actor: AuthSession,
  id: string,
  input: AdministrationTypeUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.type.manage");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await findAdministrationType(id);
  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);

  if (input.code !== undefined && input.code !== existing.code) {
    const used = await prisma.administration.count({ where: { typeId: id } });

    if (used > 0) {
      throw new ApiError(
        422,
        "ADM_TYPE_CODE_IMMUTABLE",
        "Kode jenis tidak dapat diubah.",
      );
    }

    const duplicate = await prisma.administrationType.findUnique({
      where: { code: input.code },
      select: { id: true },
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "ADM_TYPE_CODE_DUPLICATE",
        "Kode jenis sudah dipakai.",
      );
    }
  }

  const changes: Array<{
    fieldName: string;
    oldValue?: unknown;
    newValue?: unknown;
  }> = [];
  const data: Prisma.AdministrationTypeUpdateInput = {};

  if (input.code !== undefined && input.code !== existing.code) {
    data.code = input.code;
    changes.push({ fieldName: "code", oldValue: existing.code, newValue: input.code });
  }
  if (input.name !== undefined && input.name !== existing.name) {
    data.name = input.name;
    changes.push({ fieldName: "name", oldValue: existing.name, newValue: input.name });
  }
  if (input.description !== undefined && input.description !== existing.description) {
    data.description = input.description;
    changes.push({
      fieldName: "description",
      oldValue: existing.description,
      newValue: input.description,
    });
  }
  if (
    input.requiresNumber !== undefined &&
    input.requiresNumber !== existing.requiresNumber
  ) {
    data.requiresNumber = input.requiresNumber;
    changes.push({
      fieldName: "requiresNumber",
      oldValue: existing.requiresNumber,
      newValue: input.requiresNumber,
    });
  }
  if (input.sortOrder !== undefined && input.sortOrder !== existing.sortOrder) {
    data.sortOrder = input.sortOrder;
    changes.push({
      fieldName: "sortOrder",
      oldValue: existing.sortOrder,
      newValue: input.sortOrder,
    });
  }

  try {
    const updated = await prisma.administrationType.update({
      where: { id },
      data,
      include: administrationTypeListInclude,
    });

    await audit(actor, requestId, "ADMINISTRATION_TYPE_UPDATED", {
      description: "Mengubah jenis administrasi",
      entityType: "administration_type",
      entityId: id,
      metadata: {
        administrationTypeId: id,
        administrationTypeCode: updated.code,
      },
      changes,
    });

    return toAdministrationType(
      updated,
      await activeAdministrationCount(id),
    );
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_TYPE_CODE_DUPLICATE",
        "Kode jenis sudah dipakai.",
      );
    }

    throw error;
  }
}

export async function deactivateAdministrationType(
  actor: AuthSession,
  id: string,
  requestId: string,
) {
  requirePermission(actor, "administration.type.manage");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await findAdministrationType(id);

  if (!existing.isActive) {
    return toAdministrationType(
      existing,
      await activeAdministrationCount(id),
    );
  }

  if ((await activeAdministrationCount(id)) > 0) {
    throw new ApiError(
      409,
      "ADM_TYPE_IN_USE",
      "Jenis masih dipakai administrasi aktif.",
    );
  }

  const updated = await prisma.administrationType.update({
    where: { id },
    data: { isActive: false },
    include: administrationTypeListInclude,
  });

  await audit(actor, requestId, "ADMINISTRATION_TYPE_DEACTIVATED", {
    description: "Menonaktifkan jenis administrasi",
    entityType: "administration_type",
    entityId: id,
    metadata: {
      administrationTypeId: id,
      administrationTypeCode: updated.code,
      isActive: false,
    },
    changes: [{ fieldName: "isActive", oldValue: true, newValue: false }],
  });

  return toAdministrationType(updated, 0);
}

export async function createAdministrationRequirement(
  actor: AuthSession,
  typeId: string,
  input: AdministrationRequirementCreateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.type.manage");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const type = await prisma.administrationType.findUnique({
    where: { id: typeId },
    select: { id: true, code: true },
  });

  if (!type) {
    throw new ApiError(404, "ADM_TYPE_NOT_FOUND", "Jenis administrasi tidak ditemukan.");
  }

  try {
    const requirement = await prisma.administrationRequirement.create({
      data: {
        typeId,
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        isMandatory: input.isMandatory,
        requiresDocument: input.requiresDocument,
        sortOrder: input.sortOrder,
      },
    });

    await audit(actor, requestId, "ADMINISTRATION_REQUIREMENT_CREATED", {
      description: "Menambah persyaratan administrasi",
      entityType: "administration_requirement",
      entityId: requirement.id,
      metadata: {
        administrationTypeId: typeId,
        administrationTypeCode: type.code,
        requirementId: requirement.id,
        requirementCode: requirement.code,
        name: requirement.name,
      },
    });

    return toAdministrationRequirement(requirement);
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_REQUIREMENT_CODE_DUPLICATE",
        "Kode persyaratan sudah dipakai pada jenis ini.",
      );
    }

    throw error;
  }
}

export async function updateAdministrationRequirement(
  actor: AuthSession,
  typeId: string,
  requirementId: string,
  input: AdministrationRequirementUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.type.manage");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await prisma.administrationRequirement.findFirst({
    where: { id: requirementId, typeId },
  });

  if (!existing) {
    throw new ApiError(404, "ADM_TYPE_NOT_FOUND", "Persyaratan tidak ditemukan.");
  }

  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);

  if (input.code !== undefined && input.code !== existing.code) {
    const duplicate = await prisma.administrationRequirement.findFirst({
      where: { typeId, code: input.code, id: { not: requirementId } },
      select: { id: true },
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "ADM_REQUIREMENT_CODE_DUPLICATE",
        "Kode persyaratan sudah dipakai pada jenis ini.",
      );
    }
  }

  const changes: Array<{
    fieldName: string;
    oldValue?: unknown;
    newValue?: unknown;
  }> = [];
  const data: Prisma.AdministrationRequirementUpdateInput = {};

  if (input.code !== undefined && input.code !== existing.code) {
    data.code = input.code;
    changes.push({ fieldName: "code", oldValue: existing.code, newValue: input.code });
  }
  if (input.name !== undefined && input.name !== existing.name) {
    data.name = input.name;
    changes.push({ fieldName: "name", oldValue: existing.name, newValue: input.name });
  }
  if (input.description !== undefined && input.description !== existing.description) {
    data.description = input.description;
    changes.push({
      fieldName: "description",
      oldValue: existing.description,
      newValue: input.description,
    });
  }
  if (input.isMandatory !== undefined && input.isMandatory !== existing.isMandatory) {
    data.isMandatory = input.isMandatory;
    changes.push({
      fieldName: "isMandatory",
      oldValue: existing.isMandatory,
      newValue: input.isMandatory,
    });
  }
  if (
    input.requiresDocument !== undefined &&
    input.requiresDocument !== existing.requiresDocument
  ) {
    data.requiresDocument = input.requiresDocument;
    changes.push({
      fieldName: "requiresDocument",
      oldValue: existing.requiresDocument,
      newValue: input.requiresDocument,
    });
  }
  if (input.isActive !== undefined && input.isActive !== existing.isActive) {
    data.isActive = input.isActive;
    changes.push({
      fieldName: "isActive",
      oldValue: existing.isActive,
      newValue: input.isActive,
    });
  }
  if (input.sortOrder !== undefined && input.sortOrder !== existing.sortOrder) {
    data.sortOrder = input.sortOrder;
    changes.push({
      fieldName: "sortOrder",
      oldValue: existing.sortOrder,
      newValue: input.sortOrder,
    });
  }

  try {
    const updated = await prisma.administrationRequirement.update({
      where: { id: requirementId },
      data,
    });

    await audit(actor, requestId, "ADMINISTRATION_REQUIREMENT_UPDATED", {
      description: "Mengubah persyaratan administrasi",
      entityType: "administration_requirement",
      entityId: requirementId,
      metadata: {
        administrationTypeId: typeId,
        requirementId,
        requirementCode: updated.code,
        isActive: updated.isActive,
      },
      changes,
    });

    return toAdministrationRequirement(updated);
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_REQUIREMENT_CODE_DUPLICATE",
        "Kode persyaratan sudah dipakai pada jenis ini.",
      );
    }

    throw error;
  }
}

export async function listAdministrations(
  actor: AuthSession,
  query: AdministrationListQuery,
) {
  requirePermission(actor, "administration.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const pagination = getPagination(query);
  const where: Prisma.AdministrationWhereInput = {};

  if (query.typeId) {
    where.typeId = query.typeId;
  }
  if (query.status) {
    where.status = query.status;
  }
  if (query.memberId) {
    where.subjectMemberId = query.memberId;
  }
  if (query.isHistorical !== undefined) {
    where.isHistorical = query.isHistorical;
  }
  if (query.from || query.to) {
    where.eventDate = {
      ...(query.from ? { gte: dateOnlyToUtc(query.from) } : {}),
      ...(query.to ? { lte: dateOnlyToUtc(query.to) } : {}),
    };
  }
  if (query.search) {
    where.OR = [
      { subjectName: { contains: query.search, mode: "insensitive" } },
      {
        administrationNumber: {
          contains: query.search,
          mode: "insensitive",
        },
      },
      { type: { name: { contains: query.search, mode: "insensitive" } } },
      { type: { code: { contains: query.search, mode: "insensitive" } } },
    ];
  }

  const orderBy: Prisma.AdministrationOrderByWithRelationInput[] = [
    { [query.sort]: query.order },
    { id: "asc" },
  ];

  const [records, total] = await prisma.$transaction([
    prisma.administration.findMany({
      where,
      orderBy,
      skip: pagination.skip,
      take: pagination.take,
      include: administrationListInclude,
    }),
    prisma.administration.count({ where }),
  ]);

  return {
    data: records.map((record: AdministrationListRecord) =>
      toAdministrationList(record),
    ),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getAdministration(actor: AuthSession, id: string) {
  requirePermission(actor, "administration.read");
  await enforceRateLimit(actor, "read", 300, 60);

  return toAdministrationDetail(await findAdministration(id));
}

export async function createAdministration(
  actor: AuthSession,
  input: AdministrationCreateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const type = await prisma.administrationType.findUnique({
    where: { id: input.typeId },
    include: {
      requirements: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      },
    },
  });

  if (!type) {
    throw new ApiError(404, "ADM_TYPE_NOT_FOUND", "Jenis administrasi tidak ditemukan.");
  }

  if (!type.isActive) {
    throw new ApiError(422, "ADM_TYPE_INACTIVE", "Jenis administrasi tidak aktif.");
  }

  const eventDate = input.eventDate;
  const recordedDate = input.recordedDate ?? todayWibDate();
  assertEventDate(eventDate);
  assertRecordedDate(eventDate, recordedDate);

  const subject = await resolveSubject(type.code, input);

  const created = await prisma.$transaction(async (tx) => {
    const administration = await tx.administration.create({
      data: {
        typeId: type.id,
        subjectMemberId: subject.subjectMemberId,
        subjectName: subject.subjectName,
        eventDate: dateOnlyToUtc(eventDate),
        recordedDate: dateOnlyToUtc(recordedDate),
        notes: input.notes ?? null,
        status: "DRAFT",
        createdBy: actor.user.id,
        updatedBy: actor.user.id,
        submissions: {
          create: type.requirements.map((requirement) => ({
            requirementId: requirement.id,
            requirementCode: requirement.code,
            requirementName: requirement.name,
            isMandatory: requirement.isMandatory,
            requiresDocument: requirement.requiresDocument,
          })),
        },
      },
      select: { id: true },
    });

    await appendHistory(tx, {
      administrationId: administration.id,
      action: "CREATED",
      toStatus: "DRAFT",
      actorId: actor.user.id,
    });

    return administration;
  });

  await audit(actor, requestId, "ADMINISTRATION_CREATED", {
    description: "Membuat administrasi",
    entityType: "administration",
    entityId: created.id,
    metadata: {
      administrationId: created.id,
      administrationTypeId: type.id,
      administrationTypeCode: type.code,
      memberId: subject.subjectMemberId,
      isHistorical: false,
      incompleteCount: type.requirements.filter(
        (requirement) => requirement.isMandatory,
      ).length,
    },
  });

  return toAdministrationDetail(await findAdministration(created.id));
}

export async function updateAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await findAdministration(id);

  if (existing.isHistorical) {
    throw new ApiError(
      409,
      "ADM_RECORD_LOCKED",
      "Administrasi tidak dapat diubah pada status ini.",
    );
  }

  if (existing.status !== "DRAFT") {
    throw new ApiError(
      409,
      "ADM_RECORD_LOCKED",
      "Administrasi tidak dapat diubah pada status ini.",
    );
  }

  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);

  if (input.typeId !== undefined) {
    throw new ApiError(
      422,
      "ADM_TYPE_IMMUTABLE",
      "Jenis administrasi tidak dapat diubah setelah dibuat.",
    );
  }

  const eventDate = input.eventDate ?? formatDateOnly(existing.eventDate);
  const recordedDate =
    input.recordedDate ?? formatDateOnly(existing.recordedDate);
  assertEventDate(eventDate);
  assertRecordedDate(eventDate, recordedDate);

  let subjectMemberId = existing.subjectMemberId;
  let subjectName = existing.subjectName;

  if (input.subjectMemberId !== undefined) {
    if (input.subjectMemberId === null) {
      if (MEMBER_REQUIRED_TYPE_CODES.has(existing.type.code)) {
        throw new ApiError(
          422,
          "ADM_SUBJECT_MEMBER_REQUIRED",
          "Jenis administrasi ini memerlukan anggota jemaat.",
        );
      }

      subjectMemberId = null;
    } else {
      const member = await prisma.member.findUnique({
        where: { id: input.subjectMemberId },
        select: { id: true, fullName: true, status: true },
      });

      if (!member) {
        throw new ApiError(404, "MBR_NOT_FOUND", "Anggota tidak ditemukan.");
      }

      if (member.status !== "ACTIVE") {
        throw new ApiError(422, "ADM_MEMBER_NOT_ACTIVE", "Anggota tidak aktif.");
      }

      subjectMemberId = member.id;
      subjectName = member.fullName;
    }
  }

  if (input.subjectName !== undefined && input.subjectName !== null) {
    subjectName = getName(input.subjectName, "subjectName");
  } else if (!subjectMemberId && !subjectName) {
    subjectName = getName(null, "subjectName");
  }

  const changes: Array<{
    fieldName: string;
    oldValue?: unknown;
    newValue?: unknown;
  }> = [];

  if (formatDateOnly(existing.eventDate) !== eventDate) {
    changes.push({
      fieldName: "eventDate",
      oldValue: formatDateOnly(existing.eventDate),
      newValue: eventDate,
    });
  }
  if (formatDateOnly(existing.recordedDate) !== recordedDate) {
    changes.push({
      fieldName: "recordedDate",
      oldValue: formatDateOnly(existing.recordedDate),
      newValue: recordedDate,
    });
  }
  if (existing.subjectMemberId !== subjectMemberId) {
    changes.push({
      fieldName: "subjectMemberId",
      oldValue: existing.subjectMemberId,
      newValue: subjectMemberId,
    });
  }
  if (existing.subjectName !== subjectName) {
    changes.push({
      fieldName: "subjectName",
      oldValue: existing.subjectName,
      newValue: subjectName,
    });
  }
  if (input.notes !== undefined && input.notes !== existing.notes) {
    changes.push({
      fieldName: "notes",
      oldValue: existing.notes,
      newValue: input.notes,
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        subjectMemberId,
        subjectName,
        eventDate: dateOnlyToUtc(eventDate),
        recordedDate: dateOnlyToUtc(recordedDate),
        notes: input.notes === undefined ? undefined : input.notes,
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "UPDATED",
      fromStatus: "DRAFT",
      toStatus: "DRAFT",
      actorId: actor.user.id,
      notes: input.notes ?? null,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_UPDATED", {
    description: "Mengubah administrasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: existing.typeId,
      administrationTypeCode: existing.type.code,
    },
    changes,
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function addAdministrationParticipant(
  actor: AuthSession,
  administrationId: string,
  input: AdministrationParticipantCreateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(administrationId);

  if (record.status !== "DRAFT") {
    throw new ApiError(
      409,
      "ADM_RECORD_LOCKED",
      "Administrasi tidak dapat diubah pada status ini.",
    );
  }

  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  let name = input.name?.trim() ?? "";
  const memberId = input.memberId ?? null;

  if (memberId) {
    const member = await prisma.member.findUnique({
      where: { id: memberId },
      select: { id: true, fullName: true, status: true },
    });

    if (!member) {
      throw new ApiError(404, "MBR_NOT_FOUND", "Anggota tidak ditemukan.");
    }

    if (member.status !== "ACTIVE") {
      throw new ApiError(422, "ADM_MEMBER_NOT_ACTIVE", "Anggota tidak aktif.");
    }

    if (!name) {
      name = member.fullName;
    }
  }

  name = getName(name, "name");

  if (memberId) {
    const duplicate = await prisma.administrationParticipant.findFirst({
      where: { administrationId, memberId, role: input.role },
      select: { id: true },
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "ADM_PARTICIPANT_DUPLICATE",
        "Peserta dengan peran ini sudah tercatat.",
      );
    }
  }

  let participant;

  try {
    participant = await prisma.$transaction(async (tx) => {
      const created = await tx.administrationParticipant.create({
        data: {
          administrationId,
          memberId,
          name,
          role: input.role,
          notes: input.notes ?? null,
        },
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
      });

      await appendHistory(tx, {
        administrationId,
        action: "PARTICIPANT_ADDED",
        fromStatus: record.status,
        toStatus: record.status,
        actorId: actor.user.id,
      });

      return created;
    });
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_PARTICIPANT_DUPLICATE",
        "Peserta dengan peran ini sudah tercatat.",
      );
    }

    throw error;
  }

  await audit(actor, requestId, "ADMINISTRATION_PARTICIPANT_ADDED", {
    description: "Menambah peserta administrasi",
    entityType: "administration_participant",
    entityId: participant.id,
    metadata: {
      administrationId,
      participantId: participant.id,
      participantRole: participant.role,
      memberId,
    },
  });

  return toAdministrationParticipant(participant);
}

export async function removeAdministrationParticipant(
  actor: AuthSession,
  administrationId: string,
  participantId: string,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(administrationId);

  if (record.status !== "DRAFT") {
    throw new ApiError(
      409,
      "ADM_RECORD_LOCKED",
      "Administrasi tidak dapat diubah pada status ini.",
    );
  }

  const participant = await prisma.administrationParticipant.findFirst({
    where: { id: participantId, administrationId },
  });

  if (!participant) {
    throw new ApiError(404, "ADM_RECORD_NOT_FOUND", "Peserta tidak ditemukan.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.administrationParticipant.delete({ where: { id: participantId } });
    await appendHistory(tx, {
      administrationId,
      action: "PARTICIPANT_REMOVED",
      fromStatus: record.status,
      toStatus: record.status,
      actorId: actor.user.id,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_PARTICIPANT_REMOVED", {
    description: "Menghapus peserta administrasi",
    entityType: "administration_participant",
    entityId: participantId,
    metadata: {
      administrationId,
      participantId,
      participantRole: participant.role,
      memberId: participant.memberId,
    },
  });
}

export async function updateAdministrationRequirementCompletion(
  actor: AuthSession,
  administrationId: string,
  submissionId: string,
  input: AdministrationRequirementCompletionInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(administrationId);

  if (record.status !== "DRAFT") {
    throw new ApiError(
      409,
      "ADM_RECORD_LOCKED",
      "Administrasi tidak dapat diubah pada status ini.",
    );
  }

  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  const submission = record.submissions.find(
    (item) => item.id === submissionId,
  );

  if (!submission) {
    throw new ApiError(404, "ADM_RECORD_NOT_FOUND", "Persyaratan tidak ditemukan.");
  }

  let effectiveDocumentId =
    input.documentId === undefined ? submission.documentId : input.documentId;

  if (input.documentId !== undefined && input.documentId !== null) {
    const document = await prisma.administrationDocument.findFirst({
      where: { id: input.documentId, administrationId },
      select: { id: true },
    });

    if (!document) {
      throw new ApiError(
        422,
        "ADM_DOCUMENT_MISMATCH",
        "Dokumen bukan milik administrasi ini.",
      );
    }
  }

  if (
    input.isCompleted &&
    submission.requiresDocument &&
    !effectiveDocumentId
  ) {
    throw new ApiError(
      422,
      "ADM_REQUIREMENT_DOCUMENT_REQUIRED",
      "Dokumen pendukung wajib ditautkan.",
    );
  }

  if (!input.isCompleted && input.documentId === undefined) {
    effectiveDocumentId = submission.documentId;
  }

  let updated;

  try {
    updated = await prisma.$transaction(async (tx) => {
      const result = await tx.administrationSubmission.update({
        where: { id: submissionId },
        data: {
          isCompleted: input.isCompleted,
          documentId: effectiveDocumentId,
          notes: input.notes === undefined ? undefined : input.notes,
          completedAt: input.isCompleted ? new Date() : null,
          completedBy: input.isCompleted ? actor.user.id : null,
        },
        include: {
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
      });

      await appendHistory(tx, {
        administrationId,
        action: input.isCompleted
          ? "REQUIREMENT_COMPLETED"
          : "REQUIREMENT_REOPENED",
        fromStatus: record.status,
        toStatus: record.status,
        actorId: actor.user.id,
        notes: input.notes ?? null,
      });

      return result;
    });
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        422,
        "ADM_DOCUMENT_MISMATCH",
        "Dokumen sudah dilampirkan pada persyaratan lain.",
      );
    }

    throw error;
  }

  await audit(
    actor,
    requestId,
    input.isCompleted
      ? "ADMINISTRATION_REQUIREMENT_COMPLETED"
      : "ADMINISTRATION_REQUIREMENT_REOPENED",
    {
      description: input.isCompleted
        ? "Menandai persyaratan administrasi selesai"
        : "Membuka kembali persyaratan administrasi",
      entityType: "administration_submission",
      entityId: submissionId,
      metadata: {
        administrationId,
        submissionId,
        requirementId: submission.requirementId,
        requirementCode: submission.requirementCode,
        documentId: effectiveDocumentId,
      },
    },
  );

  return toAdministrationSubmission(updated);
}

export async function submitAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationWorkflowNotesInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStatus(record, "DRAFT");
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);
  assertRequirementsComplete(record);

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        status: "SUBMITTED",
        submittedAt: new Date(),
        rejectionReason: null,
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "SUBMITTED",
      fromStatus: "DRAFT",
      toStatus: "SUBMITTED",
      actorId: actor.user.id,
      notes: input.notes ?? null,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_SUBMITTED", {
    description: "Mengirim administrasi untuk verifikasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function verifyAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationWorkflowNotesInput,
  requestId: string,
) {
  requirePermission(actor, "administration.verify");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStatus(record, "SUBMITTED");
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  if (record.createdBy === actor.user.id) {
    throw new ApiError(
      403,
      "ADM_SELF_VERIFY",
      "Pembuat administrasi tidak dapat memverifikasi sendiri.",
    );
  }

  assertRequirementsComplete(record);

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        status: "VERIFIED",
        verifiedAt: new Date(),
        verifiedBy: actor.user.id,
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "VERIFIED",
      fromStatus: "SUBMITTED",
      toStatus: "VERIFIED",
      actorId: actor.user.id,
      notes: input.notes ?? null,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_VERIFIED", {
    description: "Memverifikasi administrasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function approveAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationWorkflowNotesInput,
  requestId: string,
) {
  requirePermission(actor, "administration.approve");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStatus(record, "VERIFIED");
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  if (record.createdBy === actor.user.id || record.verifiedBy === actor.user.id) {
    throw new ApiError(
      403,
      "ADM_SELF_APPROVE",
      "Penyetuju harus berbeda dari pembuat dan pemverifikasi.",
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedAt: new Date(),
        approvedBy: actor.user.id,
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "APPROVED",
      fromStatus: "VERIFIED",
      toStatus: "APPROVED",
      actorId: actor.user.id,
      notes: input.notes ?? null,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_APPROVED", {
    description: "Menyetujui administrasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function rejectAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationRejectInput,
  requestId: string,
) {
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  if (record.status === "SUBMITTED") {
    requirePermission(actor, "administration.verify");

    if (record.createdBy === actor.user.id) {
      throw new ApiError(
        403,
        "ADM_SELF_VERIFY",
        "Pembuat administrasi tidak dapat memverifikasi sendiri.",
      );
    }
  } else if (record.status === "VERIFIED") {
    requirePermission(actor, "administration.approve");

    if (
      record.createdBy === actor.user.id ||
      record.verifiedBy === actor.user.id
    ) {
      throw new ApiError(
        403,
        "ADM_SELF_APPROVE",
        "Penyetuju harus berbeda dari pembuat dan pemverifikasi.",
      );
    }
  } else {
    throw new ApiError(
      409,
      "ADM_INVALID_TRANSITION",
      "Perubahan status tidak diizinkan.",
    );
  }

  const reason = requireReason(input.reason);
  const fromStatus = record.status;

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "REJECTED",
      fromStatus,
      toStatus: "REJECTED",
      actorId: actor.user.id,
      notes: input.notes ?? reason,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_REJECTED", {
    description: "Menolak administrasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
      statusFrom: fromStatus,
      reason,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function issueAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationIssueInput,
  requestId: string,
) {
  requirePermission(actor, "administration.issue");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  if (
    record.status === "ISSUED" ||
    record.status === "ARCHIVED" ||
    record.administrationNumber
  ) {
    throw new ApiError(409, "ADM_ALREADY_ISSUED", "Administrasi sudah diterbitkan.");
  }

  assertStatus(record, "APPROVED");

  const issuedAt = input.issuedAt ? new Date(input.issuedAt) : new Date();
  let administrationNumber: string | null = null;

  try {
    await prisma.$transaction(async (tx) => {
      if (record.type.requiresNumber) {
        administrationNumber = await nextAdministrationNumber(
          tx,
          record.type.code,
          wibDate(issuedAt),
        );
      }

      await tx.administration.update({
        where: { id },
        data: {
          status: "ISSUED",
          administrationNumber,
          issuedAt,
          issuedBy: actor.user.id,
          updatedBy: actor.user.id,
        },
      });

      await appendHistory(tx, {
        administrationId: id,
        action: "ISSUED",
        fromStatus: "APPROVED",
        toStatus: "ISSUED",
        actorId: actor.user.id,
        notes: input.notes ?? null,
      });
    });
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_NUMBER_CONFLICT",
        "Nomor administrasi bentrok, coba lagi.",
      );
    }

    throw error;
  }

  await audit(actor, requestId, "ADMINISTRATION_ISSUED", {
    description: "Menerbitkan administrasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
      administrationNumber,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function archiveAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationWorkflowNotesInput,
  requestId: string,
) {
  requirePermission(actor, "administration.issue");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStatus(record, "ISSUED");
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        status: "ARCHIVED",
        archivedAt: new Date(),
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "ARCHIVED",
      fromStatus: "ISSUED",
      toStatus: "ARCHIVED",
      actorId: actor.user.id,
      notes: input.notes ?? null,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_ARCHIVED", {
    description: "Mengarsipkan administrasi",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
      administrationNumber: record.administrationNumber,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function reopenAdministration(
  actor: AuthSession,
  id: string,
  input: AdministrationReopenInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(id);
  assertStatus(record, "REJECTED");
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  const reason = requireReason(input.reason);

  await prisma.$transaction(async (tx) => {
    await tx.administration.update({
      where: { id },
      data: {
        status: "DRAFT",
        rejectionReason: null,
        updatedBy: actor.user.id,
      },
    });

    await appendHistory(tx, {
      administrationId: id,
      action: "REOPENED",
      fromStatus: "REJECTED",
      toStatus: "DRAFT",
      actorId: actor.user.id,
      notes: reason,
    });
  });

  await audit(actor, requestId, "ADMINISTRATION_REOPENED", {
    description: "Membuka kembali administrasi yang ditolak",
    entityType: "administration",
    entityId: id,
    metadata: {
      administrationId: id,
      administrationTypeId: record.typeId,
      administrationTypeCode: record.type.code,
      statusFrom: "REJECTED",
      reason,
    },
  });

  return toAdministrationDetail(await findAdministration(id));
}

export async function listAdministrationHistories(
  actor: AuthSession,
  administrationId: string,
) {
  requirePermission(actor, "administration.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const record = await prisma.administration.findUnique({
    where: { id: administrationId },
    select: { id: true },
  });

  if (!record) {
    throw new ApiError(404, "ADM_RECORD_NOT_FOUND", "Administrasi tidak ditemukan.");
  }

  const histories = await prisma.administrationHistory.findMany({
    where: { administrationId },
    orderBy: { createdAt: "desc" },
    include: administrationHistoryInclude,
  });

  return histories.map(toAdministrationHistory);
}

export async function addAdministrationDocumentLink(
  actor: AuthSession,
  administrationId: string,
  input: AdministrationDocumentFormInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  await enforceRateLimit(actor, "upload", 20, 60);

  const record = await findAdministration(administrationId);

  if (record.status !== "DRAFT") {
    throw new ApiError(
      409,
      "ADM_RECORD_LOCKED",
      "Administrasi tidak dapat diubah pada status ini.",
    );
  }

  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  const activeDocumentCount = await prisma.administrationDocument.count({
    where: { administrationId, archivedAt: null },
  });

  if (activeDocumentCount >= MAX_ACTIVE_DOCUMENTS) {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "Jumlah dokumen aktif maksimal 20.",
      [
        {
          field: "driveUrl",
          code: "LIMIT_EXCEEDED",
          message: "Jumlah dokumen aktif maksimal 20.",
        },
      ],
    );
  }

  if (input.requirementId) {
    const requirement = await prisma.administrationRequirement.findFirst({
      where: { id: input.requirementId, typeId: record.typeId },
      select: { id: true },
    });

    if (!requirement) {
      throw new ApiError(
        422,
        "ADM_DOCUMENT_MISMATCH",
        "Persyaratan tidak sesuai dengan jenis administrasi.",
      );
    }
  }

  if (input.documentNumber) {
    const duplicate = await prisma.administrationDocument.findUnique({
      where: { documentNumber: input.documentNumber },
      select: { id: true },
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "ADM_DOCUMENT_NUMBER_DUPLICATE",
        "Nomor dokumen sudah dipakai.",
      );
    }
  }

  let document;

  try {
    document = await prisma.$transaction(async (tx) => {
      const created = await tx.administrationDocument.create({
        data: {
          administrationId,
          requirementId: input.requirementId ?? null,
          documentNumber: input.documentNumber ?? null,
          driveUrl: input.driveUrl,
          uploadedBy: actor.user.id,
          notes: input.notes ?? null,
        },
      });

      await appendHistory(tx, {
        administrationId,
        action: "DOCUMENT_UPLOADED",
        fromStatus: record.status,
        toStatus: record.status,
        actorId: actor.user.id,
        notes: input.notes ?? null,
      });

      return created;
    });
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_DOCUMENT_NUMBER_DUPLICATE",
        "Nomor dokumen sudah dipakai.",
      );
    }

    throw error;
  }

  await audit(actor, requestId, "ADMINISTRATION_DOCUMENT_UPLOADED", {
    description: "Menambahkan tautan dokumen administrasi",
    entityType: "administration_document",
    entityId: document.id,
    metadata: {
      administrationId,
      documentId: document.id,
      documentNumber: document.documentNumber,
      requirementId: document.requirementId,
      documentCount: activeDocumentCount + 1,
    },
  });

  return toAdministrationDocument(document);
}

export async function getAdministrationDocumentDownload(
  actor: AuthSession,
  administrationId: string,
  documentId: string,
) {
  requirePermission(actor, "administration.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const document = await prisma.administrationDocument.findFirst({
    where: { id: documentId, administrationId },
    select: { id: true, driveUrl: true },
  });

  if (!document) {
    throw new ApiError(404, "ADM_RECORD_NOT_FOUND", "Dokumen tidak ditemukan.");
  }

  return {
    url: document.driveUrl,
    provider: "google_drive" as const,
    expiresAt: null,
  };
}

export async function archiveAdministrationDocument(
  actor: AuthSession,
  administrationId: string,
  documentId: string,
  input: AdministrationWorkflowNotesInput,
  requestId: string,
) {
  requirePermission(actor, "administration.issue");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const record = await findAdministration(administrationId);
  assertStaleData(input.expectedUpdatedAt, record.updatedAt);

  if (record.status !== "ISSUED" && record.status !== "ARCHIVED") {
    throw new ApiError(
      409,
      "ADM_DOCUMENT_NOT_ARCHIVABLE",
      "Dokumen hanya dapat diarsipkan setelah administrasi diterbitkan.",
    );
  }

  const document = await prisma.administrationDocument.findFirst({
    where: { id: documentId, administrationId },
  });

  if (!document) {
    throw new ApiError(404, "ADM_RECORD_NOT_FOUND", "Dokumen tidak ditemukan.");
  }

  if (document.archivedAt) {
    return toAdministrationDocument(document);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.administrationDocument.update({
      where: { id: documentId },
      data: {
        archivedAt: new Date(),
        notes: input.notes === undefined ? undefined : input.notes,
      },
    });

    await appendHistory(tx, {
      administrationId,
      action: "DOCUMENT_ARCHIVED",
      fromStatus: record.status,
      toStatus: record.status,
      actorId: actor.user.id,
      notes: input.notes ?? null,
    });

    return result;
  });

  await audit(actor, requestId, "ADMINISTRATION_DOCUMENT_ARCHIVED", {
    description: "Mengarsipkan dokumen administrasi",
    entityType: "administration_document",
    entityId: documentId,
    metadata: {
      administrationId,
      documentId,
      documentNumber: document.documentNumber,
    },
  });

  return toAdministrationDocument(updated);
}

export async function createHistoricalAdministration(
  actor: AuthSession,
  input: AdministrationHistoricalCreateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  requirePermission(actor, "administration.issue");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const type = await prisma.administrationType.findUnique({
    where: { id: input.typeId },
    select: { id: true, code: true, requiresNumber: true, isActive: true },
  });

  if (!type) {
    throw new ApiError(404, "ADM_TYPE_NOT_FOUND", "Jenis administrasi tidak ditemukan.");
  }

  if (!type.isActive) {
    throw new ApiError(422, "ADM_TYPE_INACTIVE", "Jenis administrasi tidak aktif.");
  }

  const recordedDate = input.recordedDate ?? todayWibDate();
  const eventDate = input.eventDate;

  if (eventDate < "1900-01-01" || eventDate >= todayWibDate()) {
    throw new ApiError(
      422,
      "ADM_HISTORICAL_DATE_INVALID",
      "Data historis harus bertanggal lampau.",
    );
  }

  assertRecordedDate(eventDate, recordedDate);

  const subject = await resolveSubject(type.code, input, {
    allowInactiveMember: true,
  });

  let administrationNumber =
    input.administrationNumber?.trim() || null;

  try {
    const created = await prisma.$transaction(async (tx) => {
      if (!administrationNumber && type.requiresNumber) {
        administrationNumber = await nextAdministrationNumber(
          tx,
          type.code,
          recordedDate,
        );
      }

      const administration = await tx.administration.create({
        data: {
          typeId: type.id,
          administrationNumber,
          subjectMemberId: subject.subjectMemberId,
          subjectName: subject.subjectName,
          eventDate: dateOnlyToUtc(eventDate),
          recordedDate: dateOnlyToUtc(recordedDate),
          isHistorical: true,
          status: "ARCHIVED",
          notes: input.notes ?? null,
          issuedAt: dateOnlyToUtc(recordedDate),
          issuedBy: actor.user.id,
          archivedAt: new Date(),
          createdBy: actor.user.id,
          updatedBy: actor.user.id,
        },
        select: { id: true },
      });

      await appendHistory(tx, {
        administrationId: administration.id,
        action: "HISTORICAL_IMPORTED",
        toStatus: "ARCHIVED",
        actorId: actor.user.id,
        notes: input.notes ?? null,
      });

      return administration;
    });

    await audit(actor, requestId, "ADMINISTRATION_HISTORICAL_IMPORTED", {
      description: "Mengimpor data administrasi historis",
      entityType: "administration",
      entityId: created.id,
      metadata: {
        administrationId: created.id,
        administrationTypeId: type.id,
        administrationTypeCode: type.code,
        administrationNumber,
        memberId: subject.subjectMemberId,
        isHistorical: true,
      },
    });

    return toAdministrationDetail(await findAdministration(created.id));
  } catch (error) {
    if (isUniqueConstraint(error)) {
      throw new ApiError(
        409,
        "ADM_NUMBER_CONFLICT",
        "Nomor administrasi bentrok, coba lagi.",
      );
    }

    throw error;
  }
}

export async function confirmMemberDeath(
  actor: AuthSession,
  input: DeathConfirmationCreateInput,
  requestId: string,
) {
  requirePermission(actor, "administration.create");
  requirePermission(actor, "members.status.deceased.confirm");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const member = await prisma.member.findUnique({
    where: { id: input.memberId },
    select: {
      id: true,
      fullName: true,
      status: true,
      birthDate: true,
    },
  });

  if (!member) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Anggota tidak ditemukan.");
  }

  if (member.status === "DECEASED") {
    throw new ApiError(
      409,
      "ADM_DEATH_ALREADY_CONFIRMED",
      "Kematian anggota sudah dikonfirmasi.",
    );
  }

  if (member.status !== "ACTIVE") {
    throw new ApiError(422, "ADM_MEMBER_NOT_ACTIVE", "Anggota tidak aktif.");
  }

  if (
    input.deathDate < "1900-01-01" ||
    isFutureDate(input.deathDate) ||
    (member.birthDate &&
      input.deathDate < formatDateOnly(member.birthDate))
  ) {
    throw new ApiError(422, "ADM_DEATH_DATE_INVALID", "Tanggal kematian tidak valid.");
  }

  if (input.administrationId) {
    const administration = await prisma.administration.findUnique({
      where: { id: input.administrationId },
      select: {
        id: true,
        subjectMemberId: true,
        status: true,
        type: { select: { code: true } },
      },
    });

    if (
      !administration ||
      administration.type.code !== "KEMATIAN" ||
      administration.subjectMemberId !== input.memberId
    ) {
      throw new ApiError(
        422,
        "ADM_DEATH_RECORD_MISMATCH",
        "Administrasi kematian tidak sesuai dengan anggota.",
      );
    }
  }

  let result;

  try {
    result = await prisma.$transaction(async (tx) => {
      const marked = await markMemberDeceased(tx, {
        memberId: member.id,
        statusFrom: member.status,
        effectiveDate: input.deathDate,
        reason: "Konfirmasi kematian anggota",
        deathDate: input.deathDate,
        notes: input.notes ?? null,
        confirmedByName: input.confirmedByName,
        confirmedByRelation: input.confirmedByRelation ?? null,
        confirmedBy: actor.user.id,
        administrationId: input.administrationId ?? null,
      });

      if (input.administrationId) {
        await appendHistory(tx, {
          administrationId: input.administrationId,
          action: "DEATH_CONFIRMED",
          actorId: actor.user.id,
          notes: input.notes ?? null,
        });
      }

      return marked;
    });
  } catch (error) {
    if (
      isUniqueConstraint(error) ||
      (error instanceof ApiError &&
        error.code === "MBR_DEATH_ALREADY_CONFIRMED")
    ) {
      throw new ApiError(
        409,
        "ADM_DEATH_ALREADY_CONFIRMED",
        "Kematian anggota sudah dikonfirmasi.",
      );
    }

    throw error;
  }

  await audit(actor, requestId, "DEATH_CONFIRMED", {
    description: "Mengonfirmasi kematian anggota",
    entityType: "member",
    entityId: member.id,
    metadata: {
      memberId: member.id,
      deathDate: input.deathDate,
      administrationId: input.administrationId ?? null,
      confirmedByName: input.confirmedByName,
      statusFrom: member.status,
      statusTo: "DECEASED",
    },
    changes: [
      {
        fieldName: "status",
        oldValue: member.status,
        newValue: "DECEASED",
      },
    ],
  });

  return {
    id: result.confirmationId,
    memberId: member.id,
    deathDate: input.deathDate,
    memberStatus: "DECEASED" as const,
    closedFamilyId: result.familyClosures[0]?.familyId ?? null,
    closedMinistryMembershipCount: result.ministryClosures.length,
    confirmedAt: result.confirmedAt.toISOString(),
  };
}
