import ExcelJS from "exceljs";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import { getClientIp, getUserAgent } from "@/lib/api/request";
import { getRateLimit, rateLimitHeaders, recordRateLimitFailure } from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import { requirePermission } from "@/modules/auth/session";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import { createDeathConfirmation } from "@/modules/administration/death-confirmations";
import {
  closeActiveMembershipForMember,
  type FamilyClosure,
} from "@/modules/families/service";
import {
  closeMemberMemberships,
  invalidatePublicCache as invalidateMinistriesPublicCache,
  type MinistryClosure,
} from "@/modules/ministries/service";
import type { AuthSession } from "@/modules/auth/types";
import {
  dateOnlyToUtc,
  formatDateOnly,
  isFutureDate,
  normalizePersonName,
  normalizePhone,
  todayWibDate,
} from "./normalize";
import {
  toChurchTransfer,
  toMemberCategory,
  toMemberDetail,
  toMemberList,
  toStatusHistory,
} from "./serializers";
import type {
  MemberCategoryCreateInput,
  MemberCategoryUpdateInput,
  MemberCreateInput,
  MemberDuplicateCheckInput,
  MemberExportQuery,
  MemberListQuery,
  MemberStatusChangeInput,
  MemberStatusHistoryQuery,
  MemberTransferInput,
  MemberUpdateInput,
} from "./schemas";

const MAX_EXPORT_ROWS = 50_000;

type MemberStatus = "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";

const familyMembershipInclude = {
  where: { leftAt: null, family: { status: "ACTIVE" as const } },
  take: 1,
  select: {
    role: true,
    family: {
      select: {
        id: true,
        familyNumber: true,
        name: true,
        status: true,
        addressStreet: true,
        addressRt: true,
        addressRw: true,
        addressVillage: true,
        addressDistrict: true,
        addressCity: true,
        addressProvince: true,
        addressPostalCode: true,
      },
    },
  },
} as const;

const memberInclude = {
  category: true,
  contacts: true,
  familyMemberships: familyMembershipInclude,
  createdByUser: {
    select: { id: true, fullName: true },
  },
} satisfies Prisma.MemberInclude;

type MemberWithRelations = Prisma.MemberGetPayload<{
  include: typeof memberInclude;
}>;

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
  const key = `members:${scope}:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, limit);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan data anggota. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, windowSeconds);
}

function assertNotFutureDate(
  value: string,
  code: "MBR_EFFECTIVE_DATE_FUTURE" | "VALIDATION_ERROR",
  message: string,
  field: string,
): void {
  if (isFutureDate(value)) {
    throw new ApiError(
      422,
      code,
      message,
      code === "VALIDATION_ERROR"
        ? [{ field, code: "DATE_FUTURE", message }]
        : undefined,
    );
  }
}

function assertBirthDateNotFuture(value: string | null | undefined): void {
  if (value === null || value === undefined) {
    return;
  }

  if (isFutureDate(value)) {
    throw new ApiError(422, "VALIDATION_ERROR", "Tanggal lahir tidak boleh melebihi hari ini.", [
      {
        field: "birthDate",
        code: "DATE_FUTURE",
        message: "Tanggal lahir tidak boleh melebihi hari ini.",
      },
    ]);
  }

  if (value < "1900-01-01") {
    throw new ApiError(422, "VALIDATION_ERROR", "Tanggal lahir tidak valid.", [
      {
        field: "birthDate",
        code: "DATE_INVALID",
        message: "Tanggal lahir tidak valid.",
      },
    ]);
  }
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

function normalizeOptionalEmail(
  input: string | null | undefined,
): string | null | undefined {
  return input === undefined ? undefined : input?.toLowerCase() ?? null;
}

function addressData(address: MemberCreateInput["address"]) {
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

async function getCategoryOrThrow(categoryId: string) {
  const category = await prisma.memberCategory.findUnique({
    where: { id: categoryId },
  });

  if (!category) {
    throw new ApiError(422, "VALIDATION_ERROR", "Kategori anggota tidak ditemukan.", [
      {
        field: "categoryId",
        code: "CATEGORY_NOT_FOUND",
        message: "Kategori anggota tidak ditemukan.",
      },
    ]);
  }

  if (!category.isActive) {
    throw new ApiError(
      422,
      "MBR_CATEGORY_INACTIVE",
      "Kategori anggota tidak aktif.",
    );
  }

  return category;
}

async function findMemberOrThrow(id: string): Promise<MemberWithRelations> {
  const member = await prisma.member.findUnique({
    where: { id },
    include: memberInclude,
  });

  if (!member) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Data anggota tidak ditemukan.");
  }

  return member;
}

function birthDateRange(input: { ageMin?: number; ageMax?: number }) {
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const range: { gte?: Date; lte?: Date } = {};

  if (input.ageMin !== undefined) {
    range.lte = new Date(
      Date.UTC(today.getUTCFullYear() - input.ageMin, today.getUTCMonth(), today.getUTCDate()),
    );
  }

  if (input.ageMax !== undefined) {
    range.gte = new Date(
      Date.UTC(
        today.getUTCFullYear() - input.ageMax - 1,
        today.getUTCMonth(),
        today.getUTCDate() + 1,
      ),
    );
  }

  return range;
}

function buildMemberWhere(
  actor: AuthSession,
  query: MemberListQuery | MemberExportQuery,
): Prisma.MemberWhereInput {
  const rawSearch =
    query.search && query.search.length >= 2 ? query.search : undefined;
  const normalizedSearch = rawSearch ? normalizePersonName(rawSearch) : undefined;
  const canSearchNik =
    Boolean(rawSearch) &&
    /^\d{16}$/.test(rawSearch ?? "") &&
    actor.user.permissions.includes("members.nik.read");
  const statuses = (query.status ?? ["ACTIVE", "INACTIVE", "TRANSFERRED"]) as MemberStatus[];
  const ageRange = birthDateRange(query);
  const hasAgeRange = Object.keys(ageRange).length > 0;
  const activeFamilyWhere = {
    leftAt: null,
    family: { status: "ACTIVE" as const },
  };

  return {
    status: { in: statuses },
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.gender ? { gender: query.gender } : {}),
    ...(query.hasFamily === true
      ? { familyMemberships: { some: activeFamilyWhere } }
      : {}),
    ...(query.hasFamily === false
      ? { familyMemberships: { none: activeFamilyWhere } }
      : {}),
    ...(hasAgeRange ? { birthDate: { ...ageRange } } : {}),
    ...(rawSearch
      ? {
          OR: [
            { fullName: { contains: rawSearch, mode: "insensitive" } },
            { memberNumber: { contains: rawSearch, mode: "insensitive" } },
            ...(normalizedSearch
              ? [{ normalizedName: { contains: normalizedSearch } }]
              : []),
            ...(canSearchNik ? [{ nik: rawSearch }] : []),
          ],
        }
      : {}),
  };
}

type DuplicateCandidate = {
  id: string;
  memberNumber: string;
  fullName: string;
  birthDate: Date | null;
  status: MemberStatus;
  category: { name: string };
  score: number;
};

type DuplicateResult = {
  level: "NONE" | "SOFT" | "MEDIUM" | "HARD";
  candidates: DuplicateCandidate[];
};

async function findDuplicates(
  input: {
    fullName: string;
    birthDate?: string | null;
    nik?: string | null;
  },
  excludeMemberId?: string | null,
): Promise<DuplicateResult> {
  const exclude = excludeMemberId ? { id: { not: excludeMemberId } } : {};

  if (input.nik) {
    const hardCandidate = await prisma.member.findFirst({
      where: { nik: input.nik, ...exclude },
      include: { category: { select: { name: true } } },
    });

    if (hardCandidate) {
      return {
        level: "HARD",
        candidates: [
          {
            id: hardCandidate.id,
            memberNumber: hardCandidate.memberNumber,
            fullName: hardCandidate.fullName,
            birthDate: hardCandidate.birthDate,
            status: hardCandidate.status,
            category: hardCandidate.category,
            score: 1,
          },
        ],
      };
    }
  }

  const normalizedName = normalizePersonName(input.fullName);
  const candidates = await prisma.member.findMany({
    where: { normalizedName, ...exclude },
    include: { category: { select: { name: true } } },
    take: 25,
    orderBy: { updatedAt: "desc" },
  });

  const scored = candidates.map((candidate) => {
    const candidateDate = candidate.birthDate
      ? formatDateOnly(candidate.birthDate)
      : null;
    const inputDate = input.birthDate ?? null;
    const sameBirthDate = candidateDate === inputDate;
    const score = sameBirthDate ? 1 : 0.6;

    return {
      id: candidate.id,
      memberNumber: candidate.memberNumber,
      fullName: candidate.fullName,
      birthDate: candidate.birthDate,
      status: candidate.status,
      category: candidate.category,
      score,
    };
  });

  scored.sort((left, right) => right.score - left.score);

  const top = scored.slice(0, 5);
  const level = top.some((candidate) => candidate.score === 1)
    ? "MEDIUM"
    : top.length > 0
      ? "SOFT"
      : "NONE";

  return { level, candidates: top };
}

function duplicateDetails(candidates: DuplicateCandidate[]) {
  return candidates.map((candidate) => ({
    field: "fullName",
    code: "DUPLICATE_CANDIDATE",
    message: `${candidate.memberNumber} — ${candidate.fullName}, lahir ${
      candidate.birthDate ? formatDateOnly(candidate.birthDate) : "tidak diketahui"
    }, kategori ${candidate.category.name}.`,
  }));
}

async function assertDuplicateAllowed(
  input: {
    fullName: string;
    birthDate?: string | null;
    nik?: string | null;
    duplicateAcknowledged?: boolean;
    duplicateReason?: string | null;
  },
  excludeMemberId?: string | null,
): Promise<DuplicateResult> {
  const result = await findDuplicates(input, excludeMemberId);

  if (result.level === "HARD") {
    throw new ApiError(
      409,
      "MBR_NIK_DUPLICATE",
      "NIK sudah terdaftar pada anggota lain.",
    );
  }

  if (result.level === "MEDIUM" && !input.duplicateAcknowledged) {
    throw new ApiError(
      409,
      "MBR_POSSIBLE_DUPLICATE",
      "Ditemukan anggota dengan data serupa. Periksa sebelum melanjutkan.",
      duplicateDetails(result.candidates),
    );
  }

  if (
    result.level === "MEDIUM" &&
    input.duplicateAcknowledged &&
    (input.duplicateReason?.trim().length ?? 0) < 20
  ) {
    throw new ApiError(
      422,
      "MBR_DUPLICATE_REASON_REQUIRED",
      "Alasan konfirmasi duplikat wajib diisi, minimal 20 karakter.",
    );
  }

  return result;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function nextMemberNumber(tx: Prisma.TransactionClient): Promise<string> {
  const result = await tx.$queryRaw<Array<{ value: bigint }>>`
    SELECT nextval('member_number_seq') AS value
  `;
  const value = Number(result[0]?.value ?? 0);

  if (!Number.isSafeInteger(value) || value < 1 || value > 999_999) {
    throw new ApiError(
      500,
      "INTERNAL_ERROR",
      "Nomor anggota tidak dapat dibuat. Hubungi administrator.",
    );
  }

  return `MBR-${String(value).padStart(6, "0")}`;
}

async function replaceContacts(
  tx: Prisma.TransactionClient,
  memberId: string,
  input: { phone?: string | null; email?: string | null },
): Promise<void> {
  if (input.phone !== undefined) {
    await tx.memberContact.deleteMany({
      where: { memberId, type: "PHONE" },
    });

    if (input.phone) {
      await tx.memberContact.create({
        data: {
          memberId,
          type: "PHONE",
          value: input.phone,
          isPrimary: true,
        },
      });
    }
  }

  if (input.email !== undefined) {
    await tx.memberContact.deleteMany({
      where: { memberId, type: "EMAIL" },
    });

    if (input.email) {
      await tx.memberContact.create({
        data: {
          memberId,
          type: "EMAIL",
          value: input.email,
          isPrimary: true,
        },
      });
    }
  }
}

export async function listMembers(actor: AuthSession, query: MemberListQuery) {
  requirePermission(actor, "members.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const pagination = getPagination(query);
  const where = buildMemberWhere(actor, query);
  const orderBy: Prisma.MemberOrderByWithRelationInput =
    query.sort === "fullName"
      ? { fullName: query.order }
      : query.sort === "memberNumber"
        ? { memberNumber: query.order }
        : query.sort === "birthDate"
          ? { birthDate: query.order }
          : { updatedAt: query.order };

  const [items, total] = await Promise.all([
    prisma.member.findMany({
      where,
      include: { category: true, familyMemberships: familyMembershipInclude },
      orderBy,
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.member.count({ where }),
  ]);

  return {
    data: items.map(toMemberList),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getMember(actor: AuthSession, id: string) {
  requirePermission(actor, "members.read");
  await enforceRateLimit(actor, "read", 300, 60);

  return toMemberDetail(await findMemberOrThrow(id));
}

export async function createMember(
  actor: AuthSession,
  input: MemberCreateInput,
  requestId: string,
) {
  requirePermission(actor, "members.create");
  await enforceRateLimit(actor, "mutate", 60, 60);

  assertBirthDateNotFuture(input.birthDate);
  const category = await getCategoryOrThrow(input.categoryId);
  const phone = normalizeOptionalPhone(input.phone) ?? null;
  const email = normalizeOptionalEmail(input.email) ?? null;
  const nik = input.nik ?? null;
  const normalizedName = normalizePersonName(input.fullName);

  await assertDuplicateAllowed(input);

  try {
    const member = await prisma.$transaction(async (tx) => {
      const memberNumber = await nextMemberNumber(tx);
      const created = await tx.member.create({
        data: {
          memberNumber,
          fullName: input.fullName,
          normalizedName,
          gender: input.gender,
          birthPlace: input.birthPlace ?? null,
          birthDate: input.birthDate ? dateOnlyToUtc(input.birthDate) : null,
          nik,
          categoryId: category.id,
          status: "ACTIVE",
          ...addressData(input.address),
          notes: input.notes ?? null,
          createdBy: actor.user.id,
        },
        include: memberInclude,
      });

      await replaceContacts(tx, created.id, { phone, email });

      await tx.memberStatusHistory.create({
        data: {
          memberId: created.id,
          fromStatus: null,
          toStatus: "ACTIVE",
          effectiveDate: dateOnlyToUtc(todayWibDate()),
          reason: null,
          actorId: actor.user.id,
        },
      });

      return created;
    });

    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "MEMBER_CREATED",
      module: "members",
      entityType: "member",
      entityId: member.id,
      description: "Menambahkan anggota",
      metadata: {
        nikPresent: Boolean(nik),
        duplicateAcknowledged: input.duplicateAcknowledged,
        reason: input.duplicateReason,
      },
      changes: [
        { fieldName: "fullName", newValue: member.fullName },
        { fieldName: "memberNumber", newValue: member.memberNumber },
        { fieldName: "categoryId", newValue: member.categoryId },
        { fieldName: "status", newValue: member.status },
      ],
    });

    return {
      id: member.id,
      memberNumber: member.memberNumber,
      fullName: member.fullName,
      status: member.status,
      createdAt: member.createdAt.toISOString(),
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        409,
        "MBR_NIK_DUPLICATE",
        "NIK sudah terdaftar pada anggota lain.",
      );
    }

    throw error;
  }
}

function changesForMemberUpdate(
  before: MemberWithRelations,
  after: MemberWithRelations,
): Array<{ fieldName: string; oldValue?: unknown; newValue?: unknown }> {
  const changes: Array<{ fieldName: string; oldValue?: unknown; newValue?: unknown }> = [];
  const scalarFields = [
    "fullName",
    "gender",
    "birthPlace",
    "notes",
    "categoryId",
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
      changes.push({ fieldName: field, oldValue: before[field], newValue: after[field] });
    }
  }

  const beforeBirthDate = before.birthDate ? formatDateOnly(before.birthDate) : null;
  const afterBirthDate = after.birthDate ? formatDateOnly(after.birthDate) : null;

  if (beforeBirthDate !== afterBirthDate) {
    changes.push({
      fieldName: "birthDate",
      oldValue: beforeBirthDate,
      newValue: afterBirthDate,
    });
  }

  if (before.nik !== after.nik) {
    changes.push({ fieldName: "nik", oldValue: before.nik, newValue: after.nik });
  }

  const beforePhone = before.contacts.find((contact) => contact.type === "PHONE")?.value ?? null;
  const afterPhone = after.contacts.find((contact) => contact.type === "PHONE")?.value ?? null;

  if (beforePhone !== afterPhone) {
    changes.push({ fieldName: "phone", oldValue: beforePhone, newValue: afterPhone });
  }

  const beforeEmail = before.contacts.find((contact) => contact.type === "EMAIL")?.value ?? null;
  const afterEmail = after.contacts.find((contact) => contact.type === "EMAIL")?.value ?? null;

  if (beforeEmail !== afterEmail) {
    changes.push({ fieldName: "email", oldValue: beforeEmail, newValue: afterEmail });
  }

  return changes;
}

export async function updateMember(
  actor: AuthSession,
  id: string,
  input: MemberUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "members.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await findMemberOrThrow(id);
  assertStaleData(input.expectedUpdatedAt, existing.updatedAt);
  assertBirthDateNotFuture(input.birthDate);

  const category =
    input.categoryId && input.categoryId !== existing.categoryId
      ? await getCategoryOrThrow(input.categoryId)
      : null;
  const phone = normalizeOptionalPhone(input.phone);
  const email = normalizeOptionalEmail(input.email);
  const nextFullName = input.fullName ?? existing.fullName;
  const nextBirthDate =
    input.birthDate === undefined
      ? existing.birthDate
        ? formatDateOnly(existing.birthDate)
        : null
      : input.birthDate;
  const nextNik = input.nik === undefined ? existing.nik : input.nik;

  if (input.fullName !== undefined || input.birthDate !== undefined || input.nik !== undefined) {
    await assertDuplicateAllowed(
      {
        fullName: nextFullName,
        birthDate: nextBirthDate,
        nik: nextNik,
        duplicateAcknowledged: input.duplicateAcknowledged,
        duplicateReason: input.duplicateReason,
      },
      id,
    );
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.member.update({
        where: { id },
        data: {
          ...(input.fullName !== undefined
            ? {
                fullName: input.fullName,
                normalizedName: normalizePersonName(input.fullName),
              }
            : {}),
          ...(input.gender !== undefined ? { gender: input.gender } : {}),
          ...(input.birthPlace !== undefined ? { birthPlace: input.birthPlace } : {}),
          ...(input.birthDate !== undefined
            ? { birthDate: input.birthDate ? dateOnlyToUtc(input.birthDate) : null }
            : {}),
          ...(input.nik !== undefined ? { nik: input.nik } : {}),
          ...(category ? { categoryId: category.id } : {}),
          ...(input.address !== undefined ? addressData(input.address) : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          updatedBy: actor.user.id,
        },
      });

      await replaceContacts(tx, id, { phone, email });

      return tx.member.findUniqueOrThrow({
        where: { id },
        include: memberInclude,
      });
    });

    const changes = changesForMemberUpdate(existing, updated);

    if (changes.length > 0) {
      await recordAuditBestEffort({
        requestId,
        actor: actorContext(actor),
        action: "MEMBER_UPDATED",
        module: "members",
        entityType: "member",
        entityId: id,
        description: "Mengubah data anggota",
        changes,
        metadata: {
          duplicateAcknowledged: input.duplicateAcknowledged ?? false,
          reason: input.duplicateReason,
        },
      });
    }

    return toMemberDetail(updated);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        409,
        "MBR_NIK_DUPLICATE",
        "NIK sudah terdaftar pada anggota lain.",
      );
    }

    throw error;
  }
}

export async function checkDuplicate(
  actor: AuthSession,
  input: MemberDuplicateCheckInput,
) {
  if (
    !actor.user.permissions.includes("members.create") &&
    !actor.user.permissions.includes("members.update")
  ) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Anda tidak memiliki akses untuk memeriksa duplikat anggota.",
    );
  }

  assertBirthDateNotFuture(input.birthDate);
  const result = await findDuplicates(input, input.excludeMemberId);

  return {
    level: result.level,
    candidates: result.candidates.map((candidate) => ({
      id: candidate.id,
      memberNumber: candidate.memberNumber,
      fullName: candidate.fullName,
      birthDate: candidate.birthDate ? formatDateOnly(candidate.birthDate) : null,
      category: candidate.category.name,
      status: candidate.status,
      score: candidate.score,
    })),
  };
}

export async function changeMemberStatus(
  actor: AuthSession,
  id: string,
  input: MemberStatusChangeInput,
  requestId: string,
) {
  requirePermission(
    actor,
    input.toStatus === "DECEASED"
      ? "members.status.deceased.confirm"
      : "members.status.change",
  );
  await enforceRateLimit(actor, "mutate", 60, 60);

  const member = await prisma.member.findUnique({
    where: { id },
    select: { id: true, status: true, memberNumber: true },
  });

  if (!member) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Data anggota tidak ditemukan.");
  }

  if (member.status === "DECEASED") {
    throw new ApiError(
      422,
      "MBR_STATUS_TERMINAL",
      "Status anggota tidak dapat diubah lagi.",
    );
  }

  assertNotFutureDate(
    input.effectiveDate,
    "MBR_EFFECTIVE_DATE_FUTURE",
    "Tanggal efektif tidak boleh melebihi hari ini.",
    "effectiveDate",
  );

  if (input.toStatus === "DECEASED") {
    if (member.status !== "ACTIVE") {
      throw new ApiError(
        422,
        "MBR_STATUS_TRANSITION_INVALID",
        "Perubahan status ini tidak diizinkan.",
      );
    }

    if (!input.death) {
      throw new ApiError(422, "VALIDATION_ERROR", "Data konfirmasi kematian wajib diisi.", [
        {
          field: "death",
          code: "REQUIRED",
          message: "Data konfirmasi kematian wajib diisi.",
        },
      ]);
    }

    assertNotFutureDate(
      input.death.deathDate,
      "VALIDATION_ERROR",
      "Tanggal meninggal tidak boleh melebihi hari ini.",
      "death.deathDate",
    );

    const familyClosures: FamilyClosure[] = [];
    const ministryClosures: MinistryClosure[] = [];

    try {
      await prisma.$transaction(async (tx) => {
        const closure = await closeActiveMembershipForMember(tx, {
          memberId: id,
          leftAt: input.effectiveDate,
          reason: input.reason,
          actorId: actor.user.id,
        });

        if (closure) {
          familyClosures.push(closure);
        }

        ministryClosures.push(
          ...(await closeMemberMemberships(tx, {
            memberId: id,
            effectiveDate: input.effectiveDate,
            reason: input.reason,
            actorId: actor.user.id,
          })),
        );

        await createDeathConfirmation(tx, {
          memberId: id,
          deathDate: dateOnlyToUtc(input.death!.deathDate),
          deathPlace: input.death!.deathPlace ?? null,
          cause: input.death!.cause ?? null,
          documentNumber: input.death!.documentNumber ?? null,
          notes: input.death!.notes ?? null,
          confirmedBy: actor.user.id,
        });

        await tx.member.update({
          where: { id },
          data: { status: "DECEASED", updatedBy: actor.user.id },
        });

        await tx.memberStatusHistory.create({
          data: {
            memberId: id,
            fromStatus: member.status,
            toStatus: "DECEASED",
            effectiveDate: dateOnlyToUtc(input.effectiveDate),
            reason: input.reason,
            actorId: actor.user.id,
          },
        });
      });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      throw new ApiError(
        409,
        "MBR_FAMILY_CONFLICT",
        "Keanggotaan keluarga tidak dapat ditutup. Periksa data keluarga anggota.",
      );
    }

    for (const familyClosure of familyClosures) {
      await recordAuditBestEffort({
        requestId,
        actor: actorContext(actor),
        action: "FAMILY_MEMBER_REMOVED",
        module: "families",
        entityType: "family",
        entityId: familyClosure.familyId,
        description: "Menutup keanggotaan keluarga karena anggota meninggal",
        metadata: {
          familyId: familyClosure.familyId,
          familyNumber: familyClosure.familyNumber,
          memberId: familyClosure.memberId,
          reason: familyClosure.reason,
        },
        changes: [{ fieldName: "leftAt", newValue: familyClosure.leftAt }],
      });
    }

    for (const ministryClosure of ministryClosures) {
      for (const assignment of ministryClosure.assignments) {
        await recordAuditBestEffort({
          requestId,
          actor: actorContext(actor),
          action: "MINISTRY_ASSIGNMENT_ENDED",
          module: "ministries",
          entityType: "ministry_assignment",
          entityId: assignment.id,
          description: "Mengakhiri jabatan komisi karena anggota meninggal",
          metadata: {
            ministryId: ministryClosure.ministryId,
            ministryCode: ministryClosure.ministryCode,
            ministryName: ministryClosure.ministryName,
            membershipId: ministryClosure.membershipId,
            positionId: assignment.positionId,
            positionName: assignment.positionName,
            memberId: ministryClosure.memberId,
            reason: ministryClosure.reason,
            endDate: ministryClosure.leftAt,
          },
          changes: [
            { fieldName: "isActive", oldValue: true, newValue: false },
            { fieldName: "endDate", newValue: ministryClosure.leftAt },
          ],
        });
      }

      await recordAuditBestEffort({
        requestId,
        actor: actorContext(actor),
        action: "MINISTRY_MEMBER_REMOVED",
        module: "ministries",
        entityType: "ministry_membership",
        entityId: ministryClosure.membershipId,
        description: "Menutup keanggotaan komisi karena anggota meninggal",
        metadata: {
          ministryId: ministryClosure.ministryId,
          ministryCode: ministryClosure.ministryCode,
          ministryName: ministryClosure.ministryName,
          membershipId: ministryClosure.membershipId,
          memberId: ministryClosure.memberId,
          reason: ministryClosure.reason,
        },
        changes: [{ fieldName: "leftAt", newValue: ministryClosure.leftAt }],
      });
    }

    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "MEMBER_DECEASED",
      module: "members",
      entityType: "member",
      entityId: id,
      description: "Mencatat anggota meninggal",
      metadata: {
        statusFrom: member.status,
        statusTo: "DECEASED",
        reason: input.reason,
      },
      changes: [{ fieldName: "status", oldValue: member.status, newValue: "DECEASED" }],
    });
    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: "DEATH_CONFIRMED",
      module: "administration",
      entityType: "member",
      entityId: id,
      description: "Mengonfirmasi kematian anggota",
      metadata: { statusTo: "DECEASED", reason: input.reason },
    });

    if (ministryClosures.length > 0) {
      invalidateMinistriesPublicCache();
    }

    return getMember(actor, id);
  }

  const allowed =
    (member.status === "ACTIVE" && input.toStatus === "INACTIVE") ||
    (member.status === "INACTIVE" && input.toStatus === "ACTIVE");

  if (!allowed) {
    throw new ApiError(
      422,
      "MBR_STATUS_TRANSITION_INVALID",
      "Perubahan status ini tidak diizinkan.",
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.member.update({
      where: { id },
      data: { status: input.toStatus, updatedBy: actor.user.id },
    });

    await tx.memberStatusHistory.create({
      data: {
        memberId: id,
        fromStatus: member.status,
        toStatus: input.toStatus,
        effectiveDate: dateOnlyToUtc(input.effectiveDate),
        reason: input.reason,
        actorId: actor.user.id,
      },
    });
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "MEMBER_STATUS_CHANGED",
    module: "members",
    entityType: "member",
    entityId: id,
    description: "Mengubah status anggota",
    metadata: {
      statusFrom: member.status,
      statusTo: input.toStatus,
      reason: input.reason,
    },
    changes: [
      {
        fieldName: "status",
        oldValue: member.status,
        newValue: input.toStatus,
      },
    ],
  });

  return getMember(actor, id);
}

export async function listStatusHistory(
  actor: AuthSession,
  id: string,
  query: MemberStatusHistoryQuery,
) {
  requirePermission(actor, "members.read");
  await enforceRateLimit(actor, "read", 300, 60);

  await findMemberOrThrow(id);

  const dateFrom = query.dateFrom ? dateOnlyToUtc(query.dateFrom) : undefined;
  const dateTo = query.dateTo ? dateOnlyToUtc(query.dateTo) : undefined;

  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new ApiError(422, "VALIDATION_ERROR", "Rentang tanggal tidak valid.", [
      {
        field: "dateFrom",
        code: "RANGE_INVALID",
        message: "Rentang tanggal tidak valid.",
      },
    ]);
  }

  const pagination = getPagination(query);
  const where: Prisma.MemberStatusHistoryWhereInput = {
    memberId: id,
    ...(dateFrom || dateTo
      ? { effectiveDate: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.memberStatusHistory.findMany({
      where,
      include: { actor: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.memberStatusHistory.count({ where }),
  ]);

  return {
    data: items.map(toStatusHistory),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

function transferReason(direction: "IN" | "OUT", churchName: string): string {
  const prefix = direction === "OUT" ? "Transfer keluar ke " : "Transfer masuk dari ";
  return `${prefix}${churchName}`.slice(0, 200);
}

export async function createTransfer(
  actor: AuthSession,
  id: string,
  input: MemberTransferInput,
  requestId: string,
) {
  requirePermission(actor, "members.status.change");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const member = await prisma.member.findUnique({
    where: { id },
    select: { id: true, status: true, memberNumber: true },
  });

  if (!member) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Data anggota tidak ditemukan.");
  }

  assertNotFutureDate(
    input.transferDate,
    "MBR_EFFECTIVE_DATE_FUTURE",
    "Tanggal transfer tidak boleh melebihi hari ini.",
    "transferDate",
  );

  if (
    (input.direction === "OUT" && member.status !== "ACTIVE") ||
    (input.direction === "IN" && member.status !== "TRANSFERRED")
  ) {
    throw new ApiError(
      422,
      "MBR_STATUS_TRANSITION_INVALID",
      "Perubahan status ini tidak diizinkan.",
    );
  }

  const nextStatus: MemberStatus = input.direction === "OUT" ? "TRANSFERRED" : "ACTIVE";
  const familyClosures: FamilyClosure[] = [];
  const ministryClosures: MinistryClosure[] = [];

  try {
    const transfer = await prisma.$transaction(async (tx) => {
      const created = await tx.churchTransfer.create({
        data: {
          memberId: id,
          direction: input.direction,
          churchName: input.churchName,
          transferDate: dateOnlyToUtc(input.transferDate),
          letterNumber: input.letterNumber ?? null,
          notes: input.notes ?? null,
          actorId: actor.user.id,
        },
      });

      if (input.direction === "OUT") {
        const closure = await closeActiveMembershipForMember(tx, {
          memberId: id,
          leftAt: input.transferDate,
          reason: transferReason(input.direction, input.churchName),
          actorId: actor.user.id,
        });

        if (closure) {
          familyClosures.push(closure);
        }

        ministryClosures.push(
          ...(await closeMemberMemberships(tx, {
            memberId: id,
            effectiveDate: input.transferDate,
            reason: transferReason(input.direction, input.churchName),
            actorId: actor.user.id,
          })),
        );
      }

      await tx.member.update({
        where: { id },
        data: { status: nextStatus, updatedBy: actor.user.id },
      });

      await tx.memberStatusHistory.create({
        data: {
          memberId: id,
          fromStatus: member.status,
          toStatus: nextStatus,
          effectiveDate: dateOnlyToUtc(input.transferDate),
          reason: transferReason(input.direction, input.churchName),
          actorId: actor.user.id,
        },
      });

      return created;
    });

    await recordAuditBestEffort({
      requestId,
      actor: actorContext(actor),
      action: input.direction === "OUT" ? "MEMBER_TRANSFERRED_OUT" : "MEMBER_TRANSFERRED_IN",
      module: "members",
      entityType: "member",
      entityId: id,
      description:
        input.direction === "OUT"
          ? "Mencatat transfer keluar anggota"
          : "Mencatat transfer masuk anggota",
      metadata: {
        direction: input.direction,
        churchName: input.churchName,
        statusFrom: member.status,
        statusTo: nextStatus,
      },
      changes: [
        {
          fieldName: "status",
          oldValue: member.status,
          newValue: nextStatus,
        },
      ],
    });

    for (const familyClosure of familyClosures) {
      await recordAuditBestEffort({
        requestId,
        actor: actorContext(actor),
        action: "FAMILY_MEMBER_REMOVED",
        module: "families",
        entityType: "family",
        entityId: familyClosure.familyId,
        description: "Menutup keanggotaan keluarga karena anggota transfer keluar",
        metadata: {
          familyId: familyClosure.familyId,
          familyNumber: familyClosure.familyNumber,
          memberId: familyClosure.memberId,
          reason: familyClosure.reason,
        },
        changes: [{ fieldName: "leftAt", newValue: familyClosure.leftAt }],
      });
    }

    for (const ministryClosure of ministryClosures) {
      for (const assignment of ministryClosure.assignments) {
        await recordAuditBestEffort({
          requestId,
          actor: actorContext(actor),
          action: "MINISTRY_ASSIGNMENT_ENDED",
          module: "ministries",
          entityType: "ministry_assignment",
          entityId: assignment.id,
          description: "Mengakhiri jabatan komisi karena anggota transfer keluar",
          metadata: {
            ministryId: ministryClosure.ministryId,
            ministryCode: ministryClosure.ministryCode,
            ministryName: ministryClosure.ministryName,
            membershipId: ministryClosure.membershipId,
            positionId: assignment.positionId,
            positionName: assignment.positionName,
            memberId: ministryClosure.memberId,
            reason: ministryClosure.reason,
            endDate: ministryClosure.leftAt,
          },
          changes: [
            { fieldName: "isActive", oldValue: true, newValue: false },
            { fieldName: "endDate", newValue: ministryClosure.leftAt },
          ],
        });
      }

      await recordAuditBestEffort({
        requestId,
        actor: actorContext(actor),
        action: "MINISTRY_MEMBER_REMOVED",
        module: "ministries",
        entityType: "ministry_membership",
        entityId: ministryClosure.membershipId,
        description: "Menutup keanggotaan komisi karena anggota transfer keluar",
        metadata: {
          ministryId: ministryClosure.ministryId,
          ministryCode: ministryClosure.ministryCode,
          ministryName: ministryClosure.ministryName,
          membershipId: ministryClosure.membershipId,
          memberId: ministryClosure.memberId,
          reason: ministryClosure.reason,
        },
        changes: [{ fieldName: "leftAt", newValue: ministryClosure.leftAt }],
      });
    }

    if (ministryClosures.length > 0) {
      invalidateMinistriesPublicCache();
    }

    return {
      transfer: toChurchTransfer(transfer),
      member: {
        id,
        memberNumber: member.memberNumber,
        status: nextStatus,
      },
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(409, "CONFLICT", "Nomor surat sudah digunakan.", [
        {
          field: "letterNumber",
          code: "DUPLICATE",
          message: "Nomor surat sudah digunakan.",
        },
      ]);
    }

    if (error instanceof ApiError) {
      throw error;
    }

    if (input.direction === "OUT") {
      throw new ApiError(
        409,
        "MBR_FAMILY_CONFLICT",
        "Keanggotaan keluarga tidak dapat ditutup. Periksa data keluarga anggota.",
      );
    }

    throw error;
  }
}

export async function listTransfers(actor: AuthSession, id: string) {
  requirePermission(actor, "members.read");
  await enforceRateLimit(actor, "read", 300, 60);

  await findMemberOrThrow(id);
  const transfers = await prisma.churchTransfer.findMany({
    where: { memberId: id },
    include: { actor: { select: { id: true, fullName: true } } },
    orderBy: [{ transferDate: "desc" }, { createdAt: "desc" }],
  });

  return transfers.map(toChurchTransfer);
}

export async function revealNik(
  actor: AuthSession,
  id: string,
  requestId: string,
  request: Request,
) {
  requirePermission(actor, "members.nik.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const member = await prisma.member.findUnique({
    where: { id },
    select: { id: true, nik: true },
  });

  if (!member) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Data anggota tidak ditemukan.");
  }

  if (!member.nik) {
    throw new ApiError(422, "MBR_NIK_EMPTY", "Anggota ini tidak memiliki NIK.");
  }

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "MEMBER_NIK_VIEWED",
    module: "members",
    entityType: "member",
    entityId: id,
    description: "Melihat NIK lengkap anggota",
    ip: getClientIp(request),
    userAgent: getUserAgent(request),
  });

  return { nik: member.nik };
}

export async function listCategories(actor: AuthSession) {
  requirePermission(actor, "members.read");
  await enforceRateLimit(actor, "read", 300, 60);

  const categories = await prisma.memberCategory.findMany({
    include: { _count: { select: { members: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return categories.map(toMemberCategory);
}

export async function createCategory(
  actor: AuthSession,
  input: MemberCategoryCreateInput,
  requestId: string,
) {
  requirePermission(actor, "members.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  const existing = await prisma.memberCategory.findUnique({
    where: { code: input.code },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(
      409,
      "MBR_CATEGORY_CODE_DUPLICATE",
      "Kode kategori sudah dipakai.",
    );
  }

  const category = await prisma.memberCategory.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    },
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "MEMBER_CATEGORY_CREATED",
    module: "members",
    entityType: "member_category",
    entityId: category.id,
    description: "Membuat kategori anggota",
    changes: [
      { fieldName: "code", newValue: category.code },
      { fieldName: "name", newValue: category.name },
    ],
  });

  return toMemberCategory(category);
}

export async function updateCategory(
  actor: AuthSession,
  id: string,
  input: MemberCategoryUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "members.update");
  await enforceRateLimit(actor, "mutate", 60, 60);

  if (input.code !== undefined) {
    throw new ApiError(
      422,
      "MBR_CATEGORY_CODE_IMMUTABLE",
      "Kode kategori tidak dapat diubah.",
    );
  }

  const existing = await prisma.memberCategory.findUnique({ where: { id } });

  if (!existing) {
    throw new ApiError(404, "MBR_NOT_FOUND", "Kategori anggota tidak ditemukan.");
  }

  if (input.expectedUpdatedAt) {
    assertStaleData(input.expectedUpdatedAt, existing.updatedAt);
  }

  const category = await prisma.memberCategory.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
    include: { _count: { select: { members: true } } },
  });

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action:
      input.isActive === false && existing.isActive
        ? "MEMBER_CATEGORY_DEACTIVATED"
        : "MEMBER_CATEGORY_UPDATED",
    module: "members",
    entityType: "member_category",
    entityId: id,
    description:
      input.isActive === false && existing.isActive
        ? "Menonaktifkan kategori anggota"
        : "Mengubah kategori anggota",
    changes: [
      ...(input.name !== undefined && input.name !== existing.name
        ? [{ fieldName: "name", oldValue: existing.name, newValue: input.name }]
        : []),
      ...(input.isActive !== undefined && input.isActive !== existing.isActive
        ? [
            {
              fieldName: "isActive",
              oldValue: existing.isActive,
              newValue: input.isActive,
            },
          ]
        : []),
    ],
  });

  return toMemberCategory(category);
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

type ExportRow = {
  memberNumber: string;
  fullName: string;
  gender: string;
  birthPlace: string | null;
  birthDate: string | null;
  category: string;
  status: string;
  address: string;
  phone: string | null;
  email: string | null;
  familyName: string;
  nik?: string | null;
};

function buildExportRows(
  members: MemberWithRelations[],
  includeNik: boolean,
): ExportRow[] {
  return members.map((member) => {
    const phone = member.contacts.find((contact) => contact.type === "PHONE")?.value ?? null;
    const email = member.contacts.find((contact) => contact.type === "EMAIL")?.value ?? null;
    const familyName = member.familyMemberships?.[0]?.family.name ?? "";
    const address = [
      member.addressStreet,
      member.addressRt ? `RT ${member.addressRt}` : null,
      member.addressRw ? `RW ${member.addressRw}` : null,
      member.addressVillage,
      member.addressDistrict,
      member.addressCity,
      member.addressProvince,
      member.addressPostalCode,
    ]
      .filter(Boolean)
      .join(", ");

    return {
      memberNumber: member.memberNumber,
      fullName: member.fullName,
      gender: member.gender,
      birthPlace: member.birthPlace,
      birthDate: member.birthDate ? formatDateOnly(member.birthDate) : null,
      category: member.category.name,
      status: member.status,
      address: address || "",
      phone,
      email,
      familyName,
      ...(includeNik ? { nik: member.nik } : {}),
    };
  });
}

function exportHeaders(includeNik: boolean): string[] {
  return [
    "Member ID",
    "Nama",
    "Jenis Kelamin",
    "Tempat Lahir",
    "Tanggal Lahir",
    "Kategori",
    "Status",
    "Alamat",
    "Telepon",
    "Email",
    "Nama Keluarga",
    ...(includeNik ? ["NIK"] : []),
  ];
}

function exportValues(row: ExportRow, includeNik: boolean): string[] {
  return [
    row.memberNumber,
    row.fullName,
    row.gender,
    row.birthPlace ?? "",
    row.birthDate ?? "",
    row.category,
    row.status,
    row.address,
    row.phone ?? "",
    row.email ?? "",
    row.familyName,
    ...(includeNik ? [row.nik ?? ""] : []),
  ];
}

function buildCsv(rows: ExportRow[], includeNik: boolean): Buffer {
  const lines = [
    exportHeaders(includeNik).map(csvCell).join(","),
    ...rows.map((row) => exportValues(row, includeNik).map(csvCell).join(",")),
  ];

  return Buffer.from(`\uFEFF${lines.join("\r\n")}`, "utf8");
}

async function buildXlsx(rows: ExportRow[], includeNik: boolean): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Anggota");
  const headers = exportHeaders(includeNik);

  sheet.columns = headers.map((header) => ({
    header,
    key: header,
    width: Math.max(14, Math.min(38, header.length + 10)),
  }));

  for (const row of rows) {
    const values = exportValues(row, includeNik).map(safeSpreadsheetCell);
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

  return `members-${stamp}.${format.toLowerCase()}`;
}

export async function exportMembers(
  actor: AuthSession,
  query: MemberExportQuery,
  requestId: string,
) {
  requirePermission(actor, "members.export");
  await enforceRateLimit(actor, "export", 10, 60 * 60);

  const includeNik = query.includeNik === true;

  if (includeNik && !actor.user.permissions.includes("members.nik.read")) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Anda tidak memiliki akses untuk menyertakan NIK.",
    );
  }

  if (query.format === "PDF") {
    throw new ApiError(
      422,
      "VALIDATION_ERROR",
      "Format PDF belum tersedia. Gunakan CSV atau XLSX.",
      [{ field: "format", code: "FORMAT_UNSUPPORTED", message: "Format PDF belum tersedia." }],
    );
  }

  const where = buildMemberWhere(actor, query);
  const total = await prisma.member.count({ where });

  if (total > MAX_EXPORT_ROWS) {
    throw new ApiError(
      422,
      "MBR_EXPORT_TOO_LARGE",
      "Data melebihi 50.000 baris. Persempit filter.",
    );
  }

  const members = await prisma.member.findMany({
    where,
    include: memberInclude,
    orderBy: { fullName: "asc" },
    take: MAX_EXPORT_ROWS,
  });
  const rows = buildExportRows(members, includeNik);
  const format = query.format;
  const buffer =
    format === "CSV" ? buildCsv(rows, includeNik) : await buildXlsx(rows, includeNik);

  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action: "MEMBER_EXPORTED",
    module: "members",
    entityType: "member",
    description: "Export data anggota",
    metadata: {
      rowCount: rows.length,
      format,
      nikIncluded: includeNik,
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

export async function duplicateCheckForActor(
  actor: AuthSession,
  input: MemberDuplicateCheckInput,
) {
  await enforceRateLimit(actor, "read", 300, 60);
  return checkDuplicate(actor, input);
}
