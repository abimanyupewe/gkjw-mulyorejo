import ExcelJS from "exceljs";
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
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import {
  dateOnlyToUtc,
  formatDateOnly,
  isFutureDate,
  normalizePhone,
  todayWibDate,
} from "@/modules/members/normalize";
import {
  toFamilyDetail,
  toFamilyList,
  toFamilyMembership,
  toFamilyStatus,
  type FamilyListRow,
} from "./serializers";
import type {
  FamilyCreateInput,
  FamilyExportQuery,
  FamilyHeadChangeInput,
  FamilyListQuery,
  FamilyMemberAssignInput,
  FamilyMemberRemoveInput,
  FamilyStatusChangeInput,
  FamilyUpdateInput,
} from "./schemas";

const MAX_EXPORT_ROWS = 10_000;

const familyDetailInclude = {
  headMember: {
    select: {
      id: true,
      memberNumber: true,
      fullName: true,
      status: true,
    },
  },
  members: {
    include: {
      member: {
        select: {
          id: true,
          memberNumber: true,
          fullName: true,
          status: true,
          birthDate: true,
        },
      },
    },
    orderBy: { joinedAt: "asc" as const },
  },
} satisfies Prisma.FamilyInclude;

type FamilyWithDetails = Prisma.FamilyGetPayload<{
  include: typeof familyDetailInclude;
}>;

type FamilyExportRow = {
  familyNumber: string;
  name: string;
  headFullName: string;
  activeMemberCount: number | bigint;
  addressStreet: string | null;
  addressRt: string | null;
  addressRw: string | null;
  addressVillage: string | null;
  addressDistrict: string | null;
  addressCity: string | null;
  addressProvince: string | null;
  addressPostalCode: string | null;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE";
};

export type FamilyClosure = {
  familyId: string;
  familyNumber: string;
  familyName: string;
  memberId: string;
  leftAt: string;
  reason: string;
};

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
  const key = `families:${scope}:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, limit);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan data keluarga. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, windowSeconds);
}

function assertStaleData(expectedUpdatedAt: string, actual: Date): void {
  if (Math.abs(new Date(expectedUpdatedAt).getTime() - actual.getTime()) > 1_000) {
    throw new ApiError(
      409,
      "STALE_DATA",
      "Data sudah diubah pengguna lain. Muat ulang halaman.",
    );
  }
}

function assertNotFutureDate(
  value: string,
  code: "FAM_JOIN_DATE_FUTURE" | "FAM_LEAVE_DATE_FUTURE",
  message: string,
): void {
  if (isFutureDate(value)) {
    throw new ApiError(422, code, message);
  }
}

function requireReason(reason: string | undefined): string {
  if (!reason || reason.length < 10 || reason.length > 200) {
    throw new ApiError(422, "FAM_REASON_REQUIRED", "Alasan wajib diisi, 10–200 karakter.");
  }

  return reason;
}

function normalizeOptionalPhone(
  input: string | null | undefined,
): string | null | undefined {
  if (input === undefined) {
    return undefined;
  }

  if (input === null) {
    return null;
  }

  const normalized = normalizePhone(input);

  if (!normalized) {
    throw new ApiError(422, "VALIDATION_ERROR", "Nomor telepon tidak valid.", [
      {
        field: "phone",
        code: "INVALID_PHONE",
        message: "Nomor telepon harus 9–15 digit, boleh diawali +62.",
      },
    ]);
  }

  return normalized;
}

function addressData(address: FamilyCreateInput["address"]) {
  return {
    addressStreet: address?.street ?? null,
    addressRt: address?.rt ?? null,
    addressRw: address?.rw ?? null,
    addressVillage: address?.village ?? null,
    addressDistrict: address?.district ?? null,
    addressCity: address?.city ?? null,
    addressProvince: address?.province ?? null,
    addressPostalCode: address?.postalCode ?? null,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function nextFamilyNumber(tx: Prisma.TransactionClient): Promise<string> {
  const result = await tx.$queryRaw<Array<{ value: bigint }>>`
    SELECT nextval('family_number_seq') AS value
  `;
  const value = Number(result[0]?.value ?? 0);

  if (!Number.isSafeInteger(value) || value < 1 || value > 999_999) {
    throw new ApiError(
      500,
      "INTERNAL_ERROR",
      "Nomor keluarga tidak dapat dibuat. Hubungi administrator.",
    );
  }

  return `FAM-${String(value).padStart(6, "0")}`;
}

async function findFamilyOrThrow(id: string): Promise<FamilyWithDetails> {
  const family = await prisma.family.findUnique({
    where: { id },
    include: familyDetailInclude,
  });

  if (!family) {
    throw new ApiError(404, "FAM_NOT_FOUND", "Data keluarga tidak ditemukan.");
  }

  return family;
}

async function findActiveFamilyForMember(memberId: string) {
  return prisma.familyMember.findFirst({
    where: { memberId, leftAt: null },
    select: {
      family: {
        select: { familyNumber: true, name: true },
      },
    },
  });
}

function alreadyAssignedError(current: {
  family: { familyNumber: string; name: string };
}): ApiError {
  return new ApiError(
    409,
    "FAM_MEMBER_ALREADY_ASSIGNED",
    "Anggota ini sudah terdaftar pada keluarga lain.",
    {
      familyNumber: current.family.familyNumber,
      familyName: current.family.name,
    },
  );
}

function buildFamilySqlWhere(
  query: FamilyListQuery | FamilyExportQuery,
): Prisma.Sql {
  const conditions: Prisma.Sql[] = [];
  const status = query.status ?? "ACTIVE";

  conditions.push(Prisma.sql`f."status" = ${status}::family_status`);

  if (query.search && query.search.length >= 2) {
    const pattern = `%${query.search}%`;
    conditions.push(
      Prisma.sql`(f."name" ILIKE ${pattern} OR f."family_number" ILIKE ${pattern} OR f."head_full_name" ILIKE ${pattern})`,
    );
  }

  if (query.city) {
    conditions.push(Prisma.sql`f."address_city" ILIKE ${query.city}`);
  }

  if (query.minMembers !== undefined) {
    conditions.push(
      Prisma.sql`f."active_member_count" >= ${query.minMembers}`,
    );
  }

  return Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
}

async function countFamilies(query: FamilyListQuery | FamilyExportQuery) {
  const where = buildFamilySqlWhere(query);
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>(
    Prisma.sql`
      SELECT COUNT(*)::bigint AS "count"
      FROM "v_family_list" f
      ${where}
    `,
  );

  return Number(rows[0]?.count ?? 0);
}

export async function listFamilies(actor: AuthSession, query: FamilyListQuery) {
  requirePermission(actor, "families.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const pagination = getPagination(query);
  const where = buildFamilySqlWhere(query);
  const sortColumn =
    query.sort === "familyNumber"
      ? `f."family_number"`
      : query.sort === "createdAt"
        ? `f."created_at"`
        : `f."name"`;
  const order = query.order === "desc" ? "DESC" : "ASC";

  const [rows, total] = await Promise.all([
    prisma.$queryRaw<FamilyListRow[]>(
      Prisma.sql`
        SELECT
          f."id",
          f."family_number" AS "familyNumber",
          f."name",
          f."head_member_id" AS "headMemberId",
          f."head_full_name" AS "headFullName",
          f."head_member_number" AS "headMemberNumber",
          f."active_member_count" AS "activeMemberCount",
          f."address_city" AS "addressCity",
          f."address_province" AS "addressProvince",
          f."status",
          f."created_at" AS "createdAt",
          f."updated_at" AS "updatedAt"
        FROM "v_family_list" f
        ${where}
        ORDER BY ${Prisma.raw(sortColumn)} ${Prisma.raw(order)}
        LIMIT ${pagination.take} OFFSET ${pagination.skip}
      `,
    ),
    countFamilies(query),
  ]);

  return {
    data: rows.map(toFamilyList),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getFamily(actor: AuthSession, id: string) {
  requirePermission(actor, "families.read");
  await enforceRateLimit(actor, "read", 300, 60);

  return toFamilyDetail(await findFamilyOrThrow(id));
}

export async function createFamily(
  actor: AuthSession,
  input: FamilyCreateInput,
  requestId: string,
) {
  requirePermission(actor, "families.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const head = await prisma.member.findUnique({
    where: { id: input.headMemberId },
    select: { id: true, fullName: true, status: true },
  });

  if (!head) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Data anggota tidak ditemukan.");
  }

  if (head.status !== "ACTIVE") {
    throw new ApiError(
      422,
      "FAM_MEMBER_NOT_ACTIVE",
      "Anggota tidak aktif dan tidak dapat ditambahkan ke keluarga.",
    );
  }

  const currentFamily = await findActiveFamilyForMember(head.id);

  if (currentFamily) {
    throw alreadyAssignedError(currentFamily);
  }

  const name = input.name?.trim() || `Keluarga ${head.fullName}`;

  if (name.length > 100) {
    throw new ApiError(422, "FAM_NAME_TOO_LONG", "Nama keluarga maksimal 100 karakter.");
  }

  const address = addressData(input.address);
  const phone = normalizeOptionalPhone(input.phone) ?? null;

  try {
    const family = await prisma.$transaction(async (tx) => {
      const familyNumber = await nextFamilyNumber(tx);
      const created = await tx.family.create({
        data: {
          familyNumber,
          name,
          headMemberId: head.id,
          ...address,
          phone,
          status: "ACTIVE",
          createdBy: actor.user.id,
        },
      });

      await tx.familyMember.create({
        data: {
          familyId: created.id,
          memberId: head.id,
          role: "HEAD",
          joinedAt: dateOnlyToUtc(todayWibDate()),
          createdBy: actor.user.id,
        },
      });

      return created;
    });

    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "FAMILY_CREATED",
      module: "families",
      entityType: "family",
      entityId: family.id,
      description: "Membuat keluarga",
      metadata: {
        familyNumber: family.familyNumber,
        headMemberId: head.id,
      },
      changes: [
        { fieldName: "familyNumber", newValue: family.familyNumber },
        { fieldName: "name", newValue: family.name },
        { fieldName: "headMemberId", newValue: head.id },
      ],
    });
    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "FAMILY_MEMBER_ADDED",
      module: "families",
      entityType: "family",
      entityId: family.id,
      description: "Menambahkan kepala keluarga",
      metadata: {
        familyId: family.id,
        memberId: head.id,
        role: "HEAD",
      },
    });

    return {
      id: family.id,
      familyNumber: family.familyNumber,
      name: family.name,
      headMemberId: family.headMemberId,
      status: family.status,
      createdAt: family.createdAt.toISOString(),
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const current = await findActiveFamilyForMember(head.id);

      if (current) {
        throw alreadyAssignedError(current);
      }

      throw new ApiError(409, "CONFLICT", "Data keluarga sudah berubah. Coba lagi.");
    }

    throw error;
  }
}

function changesForFamilyUpdate(before: FamilyWithDetails, after: FamilyWithDetails) {
  const changes: Array<{ fieldName: string; oldValue?: unknown; newValue?: unknown }> = [];
  const scalarFields = [
    "name",
    "phone",
    "addressStreet",
    "addressRt",
    "addressRw",
    "addressVillage",
    "addressDistrict",
    "addressCity",
    "addressProvince",
    "addressPostalCode",
  ] as const;

  for (const field of scalarFields) {
    if (before[field] !== after[field]) {
      changes.push({
        fieldName: field,
        oldValue: before[field],
        newValue: after[field],
      });
    }
  }

  return changes;
}

export async function updateFamily(
  actor: AuthSession,
  id: string,
  input: FamilyUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "families.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await findFamilyOrThrow(id);
  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);

  if (input.name !== undefined && input.name.length > 100) {
    throw new ApiError(422, "FAM_NAME_TOO_LONG", "Nama keluarga maksimal 100 karakter.");
  }

  const phone = normalizeOptionalPhone(input.phone);
  const updated = await prisma.family.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.address !== undefined ? addressData(input.address) : {}),
      ...(phone !== undefined ? { phone } : {}),
      updatedBy: actor.user.id,
    },
    include: familyDetailInclude,
  });

  const changes = changesForFamilyUpdate(existing, updated);

  if (changes.length > 0) {
    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "FAMILY_UPDATED",
      module: "families",
      entityType: "family",
      entityId: id,
      description: "Mengubah data keluarga",
      changes,
    });
  }

  return toFamilyDetail(updated);
}

export async function assignFamilyMember(
  actor: AuthSession,
  familyId: string,
  input: FamilyMemberAssignInput,
  requestId: string,
) {
  requirePermission(actor, "families.member.assign");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const family = await prisma.family.findUnique({
    where: { id: familyId },
    select: { id: true, familyNumber: true, name: true, status: true },
  });

  if (!family) {
    throw new ApiError(404, "FAM_NOT_FOUND", "Data keluarga tidak ditemukan.");
  }

  if (family.status !== "ACTIVE") {
    throw new ApiError(422, "FAM_FAMILY_INACTIVE", "Keluarga tidak aktif.");
  }

  if (input.role === "HEAD") {
    throw new ApiError(
      422,
      "FAM_HEAD_MUST_BE_UNIQUE",
      "Keluarga hanya boleh memiliki satu kepala keluarga.",
    );
  }

  const member = await prisma.member.findUnique({
    where: { id: input.memberId },
    select: { id: true, status: true },
  });

  if (!member) {
    throw new ApiError(422, "VALIDATION_ERROR", "Anggota tidak ditemukan.", [
      {
        field: "memberId",
        code: "NOT_FOUND",
        message: "Anggota tidak ditemukan.",
      },
    ]);
  }

  if (member.status !== "ACTIVE") {
    throw new ApiError(
      422,
      "FAM_MEMBER_NOT_ACTIVE",
      "Anggota tidak aktif dan tidak dapat ditambahkan ke keluarga.",
    );
  }

  assertNotFutureDate(
    input.joinedAt,
    "FAM_JOIN_DATE_FUTURE",
    "Tanggal bergabung tidak boleh melebihi hari ini.",
  );

  const currentFamily = await findActiveFamilyForMember(member.id);

  if (currentFamily) {
    throw alreadyAssignedError(currentFamily);
  }

  try {
    const membership = await prisma.familyMember.create({
      data: {
        familyId,
        memberId: member.id,
        role: input.role,
        joinedAt: dateOnlyToUtc(input.joinedAt),
        createdBy: actor.user.id,
      },
    });

    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "FAMILY_MEMBER_ADDED",
      module: "families",
      entityType: "family",
      entityId: familyId,
      description: "Menambahkan anggota keluarga",
      metadata: {
        familyId,
        familyNumber: family.familyNumber,
        memberId: member.id,
        role: input.role,
      },
    });

    return toFamilyMembership(membership);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const current = await findActiveFamilyForMember(member.id);

      if (current) {
        throw alreadyAssignedError(current);
      }

      throw new ApiError(409, "CONFLICT", "Data keluarga sudah berubah. Coba lagi.");
    }

    throw error;
  }
}

export async function removeFamilyMember(
  actor: AuthSession,
  familyId: string,
  memberId: string,
  input: FamilyMemberRemoveInput,
  requestId: string,
) {
  requirePermission(actor, "families.member.remove");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const family = await prisma.family.findUnique({
    where: { id: familyId },
    select: { id: true, familyNumber: true, name: true, status: true },
  });

  if (!family) {
    throw new ApiError(404, "FAM_NOT_FOUND", "Data keluarga tidak ditemukan.");
  }

  if (family.status !== "ACTIVE") {
    throw new ApiError(422, "FAM_FAMILY_INACTIVE", "Keluarga tidak aktif.");
  }

  const membership = await prisma.familyMember.findFirst({
    where: { familyId, memberId, leftAt: null },
    include: {
      member: {
        select: { fullName: true, memberNumber: true },
      },
    },
  });

  if (!membership) {
    throw new ApiError(
      409,
      "FAM_MEMBERSHIP_INACTIVE",
      "Keanggotaan keluarga ini sudah tidak aktif.",
    );
  }

  if (membership.role === "HEAD") {
    throw new ApiError(
      422,
      "FAM_HEAD_REMOVAL_BLOCKED",
      "Tetapkan kepala keluarga baru terlebih dahulu.",
    );
  }

  const reason = requireReason(input.reason);
  assertNotFutureDate(
    input.leftAt,
    "FAM_LEAVE_DATE_FUTURE",
    "Tanggal keluar tidak boleh melebihi hari ini.",
  );

  if (input.leftAt < formatDateOnly(membership.joinedAt)) {
    throw new ApiError(
      422,
      "FAM_LEAVE_BEFORE_JOIN",
      "Tanggal keluar tidak boleh sebelum tanggal bergabung.",
    );
  }

  const updated = await prisma.familyMember.update({
    where: { id: membership.id },
    data: {
      leftAt: dateOnlyToUtc(input.leftAt),
      reason,
    },
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "FAMILY_MEMBER_REMOVED",
    module: "families",
    entityType: "family",
    entityId: familyId,
    description: "Mengeluarkan anggota dari keluarga",
    metadata: {
      familyId,
      familyNumber: family.familyNumber,
      memberId,
      reason,
    },
    changes: [
      { fieldName: "leftAt", newValue: input.leftAt },
      { fieldName: "reason", newValue: reason },
    ],
  });

  return toFamilyMembership(updated);
}

export async function changeFamilyHead(
  actor: AuthSession,
  familyId: string,
  input: FamilyHeadChangeInput,
  requestId: string,
) {
  requirePermission(actor, "families.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const family = await prisma.family.findUnique({
    where: { id: familyId },
    select: { id: true, familyNumber: true, headMemberId: true, status: true },
  });

  if (!family) {
    throw new ApiError(404, "FAM_NOT_FOUND", "Data keluarga tidak ditemukan.");
  }

  if (family.status !== "ACTIVE") {
    throw new ApiError(422, "FAM_FAMILY_INACTIVE", "Keluarga tidak aktif.");
  }

  const reason = requireReason(input.reason);

  if (input.headMemberId === family.headMemberId) {
    throw new ApiError(
      422,
      "FAM_HEAD_UNCHANGED",
      "Anggota tersebut sudah menjadi kepala keluarga.",
    );
  }

  const newHead = await prisma.familyMember.findFirst({
    where: { familyId, memberId: input.headMemberId, leftAt: null },
    include: {
      member: { select: { id: true, status: true } },
    },
  });

  if (!newHead) {
    throw new ApiError(
      422,
      "FAM_HEAD_NOT_MEMBER",
      "Kepala keluarga harus anggota keluarga ini.",
    );
  }

  if (newHead.member.status !== "ACTIVE") {
    throw new ApiError(
      422,
      "FAM_MEMBER_NOT_ACTIVE",
      "Anggota tidak aktif dan tidak dapat ditambahkan ke keluarga.",
    );
  }

  await prisma.$transaction(async (tx) => {
    const oldHead = await tx.familyMember.findFirst({
      where: {
        familyId,
        memberId: family.headMemberId,
        role: "HEAD",
        leftAt: null,
      },
    });

    if (oldHead) {
      await tx.familyMember.update({
        where: { id: oldHead.id },
        data: { role: input.previousHeadRole },
      });
    }

    await tx.familyMember.update({
      where: { id: newHead.id },
      data: { role: "HEAD" },
    });

    await tx.family.update({
      where: { id: familyId },
      data: { headMemberId: input.headMemberId, updatedBy: actor.user.id },
    });
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "FAMILY_HEAD_CHANGED",
    module: "families",
    entityType: "family",
    entityId: familyId,
    description: "Mengubah kepala keluarga",
    metadata: {
      familyId,
      familyNumber: family.familyNumber,
      previousHeadId: family.headMemberId,
      newHeadId: input.headMemberId,
      previousHeadRole: input.previousHeadRole,
      reason,
    },
    changes: [
      {
        fieldName: "headMemberId",
        oldValue: family.headMemberId,
        newValue: input.headMemberId,
      },
    ],
  });

  return {
    familyId,
    headMemberId: input.headMemberId,
    previousHeadId: family.headMemberId,
    previousHeadRole: input.previousHeadRole,
  };
}

export async function deactivateFamily(
  actor: AuthSession,
  familyId: string,
  input: FamilyStatusChangeInput,
  requestId: string,
) {
  requirePermission(actor, "families.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const family = await prisma.family.findUnique({
    where: { id: familyId },
    select: { id: true, familyNumber: true, name: true, status: true },
  });

  if (!family) {
    throw new ApiError(404, "FAM_NOT_FOUND", "Data keluarga tidak ditemukan.");
  }

  if (family.status === "INACTIVE") {
    throw new ApiError(422, "FAM_FAMILY_INACTIVE", "Keluarga tidak aktif.");
  }

  const reason = requireReason(input.reason);
  const activeMembers = await prisma.familyMember.count({
    where: { familyId, leftAt: null },
  });

  if (activeMembers > 0) {
    throw new ApiError(
      422,
      "FAM_FAMILY_HAS_ACTIVE_MEMBERS",
      "Keluarga masih memiliki anggota aktif.",
    );
  }

  const updated = await prisma.family.update({
    where: { id: familyId },
    data: { status: "INACTIVE", updatedBy: actor.user.id },
    select: { id: true, status: true, updatedAt: true },
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "FAMILY_DEACTIVATED",
    module: "families",
    entityType: "family",
    entityId: familyId,
    description: "Menonaktifkan keluarga",
    metadata: {
      familyId,
      familyNumber: family.familyNumber,
      familyName: family.name,
      reason,
      activeMemberCount: 0,
    },
    changes: [{ fieldName: "status", oldValue: "ACTIVE", newValue: "INACTIVE" }],
  });

  return toFamilyStatus(updated);
}

export async function activateFamily(
  actor: AuthSession,
  familyId: string,
  input: FamilyStatusChangeInput,
  requestId: string,
) {
  requirePermission(actor, "families.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const family = await prisma.family.findUnique({
    where: { id: familyId },
    select: { id: true, familyNumber: true, name: true, status: true },
  });

  if (!family) {
    throw new ApiError(404, "FAM_NOT_FOUND", "Data keluarga tidak ditemukan.");
  }

  if (family.status === "ACTIVE") {
    return { id: family.id, status: family.status };
  }

  const reason = requireReason(input.reason);
  const activeMembers = await prisma.familyMember.count({
    where: { familyId, leftAt: null },
  });

  if (activeMembers === 0) {
    throw new ApiError(
      422,
      "FAM_NO_ACTIVE_MEMBER",
      "Keluarga belum memiliki anggota aktif.",
    );
  }

  const activeHead = await prisma.familyMember.count({
    where: { familyId, role: "HEAD", leftAt: null },
  });

  if (activeHead === 0) {
    throw new ApiError(
      422,
      "FAM_NO_ACTIVE_MEMBER",
      "Keluarga belum memiliki kepala keluarga aktif.",
    );
  }

  const updated = await prisma.family.update({
    where: { id: familyId },
    data: { status: "ACTIVE", updatedBy: actor.user.id },
    select: { id: true, status: true, updatedAt: true },
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "FAMILY_ACTIVATED",
    module: "families",
    entityType: "family",
    entityId: familyId,
    description: "Mengaktifkan keluarga",
    metadata: {
      familyId,
      familyNumber: family.familyNumber,
      familyName: family.name,
      reason,
      activeMemberCount: activeMembers,
    },
    changes: [{ fieldName: "status", oldValue: "INACTIVE", newValue: "ACTIVE" }],
  });

  return toFamilyStatus(updated);
}

/**
 * Menutup keanggotaan keluarga aktif anggota dalam transaksi domain pemanggil.
 * Dipakai domain members saat status menjadi DECEASED atau TRANSFERRED.
 */
export async function closeActiveMembershipForMember(
  tx: Prisma.TransactionClient,
  input: {
    memberId: string;
    leftAt: string;
    reason: string;
    actorId: string;
  },
): Promise<FamilyClosure | null> {
  const membership = await tx.familyMember.findFirst({
    where: { memberId: input.memberId, leftAt: null },
    select: {
      id: true,
      familyId: true,
      family: {
        select: { familyNumber: true, name: true },
      },
    },
  });

  if (!membership) {
    return null;
  }

  const reason = input.reason.trim().slice(0, 200);

  if (reason.length < 10) {
    throw new ApiError(
      409,
      "FAM_REASON_REQUIRED",
      "Alasan keluar keluarga wajib diisi, minimal 10 karakter.",
    );
  }

  await tx.familyMember.update({
    where: { id: membership.id },
    data: {
      leftAt: dateOnlyToUtc(input.leftAt),
      reason,
    },
  });

  return {
    familyId: membership.familyId,
    familyNumber: membership.family.familyNumber,
    familyName: membership.family.name,
    memberId: input.memberId,
    leftAt: input.leftAt,
    reason,
  };
}

function safeSpreadsheetCell(value: string | null | undefined): string {
  const text = value ?? "";

  if (/^[=@\t\r]/.test(text)) {
    return `'${text}`;
  }

  return text;
}

function csvCell(value: string | null | undefined): string {
  return `"${safeSpreadsheetCell(value).replace(/"/g, '""')}"`;
}

function exportAddress(row: FamilyExportRow): string {
  return [
    row.addressStreet,
    row.addressRt ? `RT ${row.addressRt}` : null,
    row.addressRw ? `RW ${row.addressRw}` : null,
    row.addressVillage,
    row.addressDistrict,
    row.addressCity,
    row.addressProvince,
    row.addressPostalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

function exportValues(row: FamilyExportRow): string[] {
  return [
    row.familyNumber,
    row.name,
    row.headFullName,
    String(Number(row.activeMemberCount)),
    exportAddress(row),
    row.phone ?? "",
  ];
}

function exportHeaders(): string[] {
  return [
    "Nomor Keluarga",
    "Nama Keluarga",
    "Kepala Keluarga",
    "Jumlah Anggota",
    "Alamat",
    "Telepon",
  ];
}

function buildCsv(rows: FamilyExportRow[]): Buffer {
  const lines = [
    exportHeaders().map(csvCell).join(","),
    ...rows.map((row) => exportValues(row).map(csvCell).join(",")),
  ];

  return Buffer.from(`\uFEFF${lines.join("\r\n")}`, "utf8");
}

async function buildXlsx(rows: FamilyExportRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Keluarga");
  const headers = exportHeaders();

  sheet.columns = headers.map((header) => ({
    header,
    key: header,
    width: Math.max(14, Math.min(38, header.length + 10)),
  }));

  for (const row of rows) {
    const values = exportValues(row).map(safeSpreadsheetCell);
    sheet.addRow(Object.fromEntries(headers.map((header, index) => [header, values[index]])));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function exportFilename(format: "CSV" | "XLSX"): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace("T", "-")
    .slice(0, 15);

  return `families-${stamp}.${format.toLowerCase()}`;
}

export async function exportFamilies(
  actor: AuthSession,
  query: FamilyExportQuery,
  requestId: string,
) {
  requirePermission(actor, "families.export");
  await enforceRateLimit(actor, "export", 10, 60 * 60);

  if (query.format === "PDF") {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "Format PDF belum tersedia. Gunakan CSV atau XLSX.",
      [{ field: "format", code: "FORMAT_UNSUPPORTED", message: "Format PDF belum tersedia." }],
    );
  }

  const total = await countFamilies(query);

  if (total > MAX_EXPORT_ROWS) {
    throw new ApiError(
      422,
      "FAM_EXPORT_TOO_LARGE",
      "Data melebihi 10.000 baris. Persempit filter.",
    );
  }

  const where = buildFamilySqlWhere(query);
  const rows = await prisma.$queryRaw<FamilyExportRow[]>(
    Prisma.sql`
      SELECT
        f."family_number" AS "familyNumber",
        f."name",
        f."head_full_name" AS "headFullName",
        f."active_member_count" AS "activeMemberCount",
        f."address_street" AS "addressStreet",
        f."address_rt" AS "addressRt",
        f."address_rw" AS "addressRw",
        f."address_village" AS "addressVillage",
        f."address_district" AS "addressDistrict",
        f."address_city" AS "addressCity",
        f."address_province" AS "addressProvince",
        f."address_postal_code" AS "addressPostalCode",
        f."phone",
        f."status"
      FROM "v_family_export" f
      ${where}
      ORDER BY f."name" ASC
      LIMIT ${MAX_EXPORT_ROWS}
    `,
  );
  const format = query.format;
  const buffer = format === "CSV" ? buildCsv(rows) : await buildXlsx(rows);

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "FAMILY_EXPORTED",
    module: "families",
    entityType: "family",
    description: "Export data keluarga",
    metadata: {
      rowCount: rows.length,
      format,
    },
  });

  return {
    buffer,
    filename: exportFilename(format),
    contentType:
      format === "CSV"
        ? "text/csv; charset=utf-8"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}
