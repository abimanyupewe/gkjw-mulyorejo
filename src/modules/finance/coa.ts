import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import type { CoaCreateInput, CoaUpdateInput } from "./schemas";
import { toCoa } from "./serializers";
import { assertStaleData, auditFinance, getCoaOrThrow, isUniqueViolation } from "./common";
import { prisma } from "@/lib/prisma";

export async function listChartOfAccounts(
  actor: AuthSession,
  query: {
    accountType?: string;
    isActive?: boolean;
    search?: string;
    tree: boolean;
    page: number;
    limit: number;
  },
) {
  requirePermission(actor, "finance.read");
  const where = {
    ...(query.accountType ? { accountType: query.accountType } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: "insensitive" as const } },
            { name: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  if (!query.tree) {
    const pagination = getPagination(query);
    const [records, total] = await Promise.all([
      prisma.chartOfAccount.findMany({
        where,
        orderBy: { code: "asc" },
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.chartOfAccount.count({ where }),
    ]);
    return {
      data: records.map((record) => toCoa(record)),
      meta: paginationMeta(pagination.page, pagination.limit, total),
    };
  }

  const records = await prisma.chartOfAccount.findMany({
    where,
    orderBy: { code: "asc" },
  });
  const byParent = new Map<string | null, typeof records>();
  for (const record of records) {
    const key = record.parentId;
    byParent.set(key, [...(byParent.get(key) ?? []), record]);
  }
  const build = (parentId: string | null): ReturnType<typeof toCoa>[] =>
    (byParent.get(parentId) ?? []).map((record) => ({
      ...toCoa(record),
      children: build(record.id),
    }));
  return { data: build(null), meta: undefined };
}

export async function createCoa(
  actor: AuthSession,
  input: CoaCreateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.coa.manage");
  if (input.parentId) {
    const parent = await getCoaOrThrow(prisma, input.parentId);
    if (parent.accountType !== input.accountType) {
      throw new ApiError(422, "FIN_COA_PARENT_TYPE_MISMATCH", "Tipe COA induk harus sama.");
    }
    if (!parent.isPostable) {
      // Induk non-postable adalah grup dan tetap boleh memiliki anak.
    }
  }

  try {
    const record = await prisma.chartOfAccount.create({
      data: {
        code: input.code,
        name: input.name,
        accountType: input.accountType,
        normalBalance: input.normalBalance,
        parentId: input.parentId ?? null,
        isPostable: input.isPostable,
        isActive: input.isActive,
        createdBy: actor.user.id,
        updatedBy: actor.user.id,
      },
    });
    await auditFinance(actor, requestId, "FINANCE_COA_CREATED", {
      entityType: "chart_of_account",
      entityId: record.id,
      metadata: { coaAccountId: record.id, coaCode: record.code, coaName: record.name },
    });
    return toCoa(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_COA_CODE_DUPLICATE", "Kode COA sudah digunakan.");
    }
    throw error;
  }
}

export async function updateCoa(
  actor: AuthSession,
  id: string,
  input: CoaUpdateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.coa.manage");
  const current = await getCoaOrThrow(prisma, id);
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);

  const [journalLineCount, categoryCount, accountCount] = await Promise.all([
    prisma.journalLine.count({ where: { coaAccountId: id } }),
    prisma.transactionCategory.count({ where: { coaAccountId: id } }),
    prisma.financialAccount.count({ where: { coaAccountId: id } }),
  ]);
  const inUse = journalLineCount + categoryCount + accountCount > 0;

  if (
    inUse &&
    ((input.code !== undefined && input.code !== current.code) ||
      (input.accountType !== undefined && input.accountType !== current.accountType) ||
      (input.normalBalance !== undefined && input.normalBalance !== current.normalBalance))
  ) {
    throw new ApiError(422, "FIN_COA_IMMUTABLE", "Kode/tipe COA yang sudah dipakai tidak dapat diubah.");
  }

  if (input.isActive === false && current.isActive) {
    const activeChildren = await prisma.chartOfAccount.count({
      where: { parentId: id, isActive: true },
    });
    if (activeChildren > 0) {
      throw new ApiError(409, "FIN_COA_HAS_CHILDREN", "COA masih memiliki anak aktif.");
    }
    if (journalLineCount > 0) {
      throw new ApiError(409, "FIN_COA_IN_USE", "COA sudah dipakai jurnal.");
    }
  }

  if (input.parentId) {
    if (input.parentId === id) {
      throw new ApiError(422, "FIN_COA_CYCLE", "COA tidak boleh menjadi induk dirinya sendiri.");
    }
    const parent = await getCoaOrThrow(prisma, input.parentId);
    const type = input.accountType ?? current.accountType;
    if (parent.accountType !== type) {
      throw new ApiError(422, "FIN_COA_PARENT_TYPE_MISMATCH", "Tipe COA induk harus sama.");
    }
  }

  try {
    const record = await prisma.chartOfAccount.update({
      where: { id },
      data: {
        code: input.code,
        name: input.name,
        accountType: input.accountType,
        normalBalance: input.normalBalance,
        parentId: input.parentId,
        isPostable: input.isPostable,
        isActive: input.isActive,
        updatedBy: actor.user.id,
      },
    });
    await auditFinance(actor, requestId, "FINANCE_COA_UPDATED", {
      entityType: "chart_of_account",
      entityId: id,
      metadata: { coaAccountId: id, coaCode: record.code, coaName: record.name },
    });
    return toCoa(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_COA_CODE_DUPLICATE", "Kode COA sudah digunakan.");
    }
    throw error;
  }
}
