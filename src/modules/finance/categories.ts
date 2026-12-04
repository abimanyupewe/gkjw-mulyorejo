import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import type { CategoryCreateInput, CategoryUpdateInput } from "./schemas";
import { categoryListInclude } from "./includes";
import { toCategory } from "./serializers";
import { assertStaleData, auditFinance, getCategoryOrThrow, getCoaOrThrow, isUniqueViolation } from "./common";
import { prisma } from "@/lib/prisma";

export async function listTransactionCategories(
  actor: AuthSession,
  query: {
    type?: string;
    isActive?: boolean;
    search?: string;
    sort: "sortOrder" | "name" | "code";
    order: "asc" | "desc";
    page: number;
    limit: number;
  },
) {
  requirePermission(actor, "finance.read");
  const pagination = getPagination(query);
  const where = {
    ...(query.type ? { type: query.type } : {}),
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
  const [records, total] = await Promise.all([
    prisma.transactionCategory.findMany({
      where,
      include: categoryListInclude,
      orderBy: { [query.sort]: query.order },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.transactionCategory.count({ where }),
  ]);
  return {
    data: records.map(toCategory),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function createCategory(
  actor: AuthSession,
  input: CategoryCreateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.coa.manage");
  const coa = await getCoaOrThrow(prisma, input.coaAccountId, { requirePostable: true });
  assertCoaMatchesType(coa.accountType, input.type);

  try {
    const record = await prisma.transactionCategory.create({
      data: {
        code: input.code,
        name: input.name,
        type: input.type,
        coaAccountId: input.coaAccountId,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        createdBy: actor.user.id,
        updatedBy: actor.user.id,
      },
      include: categoryListInclude,
    });
    await auditFinance(actor, requestId, "FINANCE_CATEGORY_CREATED", {
      entityType: "transaction_category",
      entityId: record.id,
      metadata: { categoryId: record.id, categoryCode: record.code, categoryName: record.name },
    });
    return toCategory(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_CATEGORY_CODE_DUPLICATE", "Kode kategori sudah digunakan.");
    }
    throw error;
  }
}

export async function updateCategory(
  actor: AuthSession,
  id: string,
  input: CategoryUpdateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.coa.manage");
  const current = await getCategoryOrThrow(prisma, id);
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);

  const nextType = input.type ?? current.type;
  const nextCoaId = input.coaAccountId ?? current.coaAccountId;
  if (input.type !== undefined || input.coaAccountId !== undefined) {
    const coa = await getCoaOrThrow(prisma, nextCoaId, { requirePostable: true });
    assertCoaMatchesType(coa.accountType, nextType);
  }

  if (input.type !== undefined && input.type !== current.type) {
    const posted = await prisma.financialTransaction.count({
      where: { categoryId: id, status: "POSTED", deletedAt: null },
    });
    if (posted > 0) {
      throw new ApiError(422, "FIN_CATEGORY_TYPE_IMMUTABLE", "Tipe kategori yang sudah dipakai transaksi posted tidak dapat diubah.");
    }
  }

  if (input.isActive === false && current.isActive) {
    const pending = await prisma.financialTransaction.count({
      where: { categoryId: id, status: { not: "POSTED" }, deletedAt: null },
    });
    if (pending > 0) {
      throw new ApiError(409, "FIN_CATEGORY_IN_USE", "Kategori masih dipakai transaksi draft.");
    }
  }

  try {
    const record = await prisma.transactionCategory.update({
      where: { id },
      data: {
        name: input.name,
        type: input.type,
        coaAccountId: input.coaAccountId,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        updatedBy: actor.user.id,
      },
      include: categoryListInclude,
    });
    await auditFinance(actor, requestId, "FINANCE_CATEGORY_UPDATED", {
      entityType: "transaction_category",
      entityId: id,
      metadata: { categoryId: id, categoryCode: record.code, categoryName: record.name },
    });
    return toCategory(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_CATEGORY_CODE_DUPLICATE", "Kode kategori sudah digunakan.");
    }
    throw error;
  }
}

function assertCoaMatchesType(accountType: string, categoryType: string): void {
  if (
    (categoryType === "INCOME" && accountType !== "REVENUE") ||
    (categoryType === "EXPENSE" && accountType !== "EXPENSE")
  ) {
    throw new ApiError(422, "FIN_COA_TYPE_MISMATCH", "Tipe COA tidak cocok dengan tipe kategori.");
  }
}
