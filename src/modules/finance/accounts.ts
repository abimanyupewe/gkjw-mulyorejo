import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import type {
  FinancialAccountCreateInput,
  FinancialAccountListQuery,
  FinancialAccountUpdateInput,
} from "./schemas";
import { accountListInclude, accountDetailInclude } from "./includes";
import { toFinancialAccount } from "./serializers";
import {
  assertStaleData,
  accountBalance,
  auditFinance,
  getAccountOrThrow,
  getCoaOrThrow,
  isUniqueViolation,
} from "./common";
import { getFinanceScope, assertScopeForMinistry, ministryScopeFilter } from "./scope";
import { prisma } from "@/lib/prisma";

async function balancesForAccounts(accountIds: string[]) {
  if (accountIds.length === 0) return new Map<string, bigint>();
  const accounts = await prisma.financialAccount.findMany({
    where: { id: { in: accountIds } },
    select: { id: true, coaAccountId: true },
  });
  const sums = await prisma.journalLine.groupBy({
    by: ["coaAccountId"],
    where: { coaAccountId: { in: accounts.map((account) => account.coaAccountId) } },
    _sum: { debit: true, credit: true },
  });
  const byCoa = new Map(
    sums.map((row) => [
      row.coaAccountId,
      (row._sum.debit ?? BigInt(0)) - (row._sum.credit ?? BigInt(0)),
    ]),
  );
  return new Map(
    accounts.map((account) => [account.id, byCoa.get(account.coaAccountId) ?? BigInt(0)]),
  );
}

export async function listFinancialAccounts(
  actor: AuthSession,
  query: FinancialAccountListQuery,
) {
  requirePermission(actor, "finance.read");
  const scopeIds = ministryScopeFilter(actor);
  if (scopeIds && scopeIds.length === 0) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda belum memiliki scope komisi.");
  }

  const where = {
    ...(query.ministryId ? { ministryId: query.ministryId } : {}),
    ...(scopeIds ? { ministryId: { in: scopeIds } } : {}),
    ...(query.type?.length ? { type: { in: query.type } } : {}),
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

  const records = await prisma.financialAccount.findMany({
    where,
    include: accountListInclude,
  });
  const balances = await balancesForAccounts(records.map((record) => record.id));
  const items = records.map((record) =>
    toFinancialAccount(record, { balance: balances.get(record.id) ?? BigInt(0) }),
  );

  items.sort((left, right) => {
    const direction = query.order === "asc" ? 1 : -1;
    if (query.sort === "balance") return (left.balance - right.balance) * direction;
    if (query.sort === "name") return left.name.localeCompare(right.name) * direction;
    if (query.sort === "createdAt") {
      return left.updatedAt.localeCompare(right.updatedAt) * direction;
    }
    return left.code.localeCompare(right.code) * direction;
  });

  const pagination = getPagination(query);
  return {
    data: items.slice(pagination.skip, pagination.skip + pagination.take),
    meta: paginationMeta(pagination.page, pagination.limit, items.length),
  };
}

export async function getFinancialAccount(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.read");
  const record = await prisma.financialAccount.findUnique({
    where: { id },
    include: accountDetailInclude,
  });
  if (!record) {
    throw new ApiError(404, "FIN_ACCOUNT_NOT_FOUND", "Akun kas tidak ditemukan.");
  }

  const scope = getFinanceScope(actor);
  if (!scope.all && (!record.ministryId || !scope.commissionIds.includes(record.ministryId))) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda tidak memiliki akses ke akun komisi ini.");
  }

  const balance =
    ((
      await prisma.journalLine.aggregate({
        where: { coaAccountId: record.coaAccountId },
        _sum: { debit: true, credit: true },
      })
    )._sum.debit ?? BigInt(0)) -
    ((
      await prisma.journalLine.aggregate({
        where: { coaAccountId: record.coaAccountId },
        _sum: { debit: true, credit: true },
      })
    )._sum.credit ?? BigInt(0));

  return toFinancialAccount(record, {
    balance,
    includeFullBank: actor.user.permissions.includes("finance.coa.manage"),
  });
}

export async function createFinancialAccount(
  actor: AuthSession,
  input: FinancialAccountCreateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.coa.manage");
  const scope = getFinanceScope(actor);
  if (!scope.all) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Hanya bendahara umum yang dapat membuat akun kas.");
  }
  if (input.ministryId) {
    const ministry = await prisma.ministry.findUnique({
      where: { id: input.ministryId },
      select: { status: true },
    });
    if (!ministry) {
      throw new ApiError(404, "NOT_FOUND", "Komisi tidak ditemukan.");
    }
    if (ministry.status !== "ACTIVE") {
      throw new ApiError(422, "FIN_MINISTRY_INACTIVE", "Komisi tidak aktif.");
    }
  }
  const coa = await getCoaOrThrow(prisma, input.coaAccountId, { requirePostable: true });
  if (coa.accountType !== "ASSET") {
    throw new ApiError(422, "FIN_ACCOUNT_COA_MISMATCH", "Akun kas harus memakai COA aset.");
  }
  if (input.type === "BANK" && (!input.bankName || !input.bankAccountNumber)) {
    throw new ApiError(422, "FIN_BANK_DETAIL_REQUIRED", "Nama bank dan nomor rekening wajib untuk akun bank.");
  }

  try {
    const record = await prisma.financialAccount.create({
      data: {
        code: input.code,
        name: input.name,
        ministryId: input.ministryId ?? null,
        coaAccountId: input.coaAccountId,
        type: input.type,
        bankName: input.bankName ?? null,
        bankAccountNumber: input.bankAccountNumber ?? null,
        isActive: input.isActive,
        createdBy: actor.user.id,
        updatedBy: actor.user.id,
      },
      include: accountListInclude,
    });
    await auditFinance(actor, requestId, "FINANCE_ACCOUNT_CREATED", {
      entityType: "financial_account",
      entityId: record.id,
      metadata: { accountId: record.id, accountCode: record.code, accountName: record.name },
    });
    return toFinancialAccount(record, { balance: BigInt(0), includeFullBank: true });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_ACCOUNT_CODE_DUPLICATE", "Kode akun kas sudah digunakan.");
    }
    throw error;
  }
}

export async function updateFinancialAccount(
  actor: AuthSession,
  id: string,
  input: FinancialAccountUpdateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.coa.manage");
  const current = await getAccountOrThrow(prisma, id, { actor });
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);
  assertScopeForMinistry(actor, current.ministryId);

  if (input.ministryId !== undefined && input.ministryId !== current.ministryId) {
    if (input.ministryId) {
      const ministry = await prisma.ministry.findUnique({
        where: { id: input.ministryId },
        select: { status: true },
      });
      if (!ministry) throw new ApiError(404, "NOT_FOUND", "Komisi tidak ditemukan.");
      if (ministry.status !== "ACTIVE") {
        throw new ApiError(422, "FIN_MINISTRY_INACTIVE", "Komisi tidak aktif.");
      }
    }
  }

  if (input.coaAccountId && input.coaAccountId !== current.coaAccountId) {
    const coa = await getCoaOrThrow(prisma, input.coaAccountId, { requirePostable: true });
    if (coa.accountType !== "ASSET") {
      throw new ApiError(422, "FIN_ACCOUNT_COA_MISMATCH", "Akun kas harus memakai COA aset.");
    }
  }

  const nextType = input.type ?? current.type;
  const nextBankName = input.bankName !== undefined ? input.bankName : current.bankName;
  const nextBankNumber = input.bankAccountNumber !== undefined ? input.bankAccountNumber : current.bankAccountNumber;
  if (nextType === "BANK" && (!nextBankName || !nextBankNumber)) {
    throw new ApiError(422, "FIN_BANK_DETAIL_REQUIRED", "Nama bank dan nomor rekening wajib untuk akun bank.");
  }

  if (input.isActive === false && current.isActive) {
    const balance = await accountBalance(prisma, id);
    if (balance !== BigInt(0)) {
      throw new ApiError(409, "FIN_ACCOUNT_HAS_BALANCE", "Akun kas masih memiliki saldo.");
    }
    const pending = await prisma.financialTransaction.count({
      where: { accountId: id, deletedAt: null, status: { not: "POSTED" } },
    });
    const pendingTransfers = await prisma.transfer.count({
      where: {
        OR: [{ fromAccountId: id }, { toAccountId: id }],
        status: { not: "POSTED" },
      },
    });
    if (pending > 0 || pendingTransfers > 0) {
      throw new ApiError(409, "FIN_ACCOUNT_HAS_PENDING", "Akun kas masih memiliki transaksi belum posted.");
    }
  }

  const record = await prisma.financialAccount.update({
    where: { id },
    data: {
      name: input.name,
      ministryId: input.ministryId,
      coaAccountId: input.coaAccountId,
      type: input.type,
      bankName: input.bankName,
      bankAccountNumber: input.bankAccountNumber,
      isActive: input.isActive,
      updatedBy: actor.user.id,
    },
    include: accountListInclude,
  });

  await auditFinance(actor, requestId, "FINANCE_ACCOUNT_UPDATED", {
    entityType: "financial_account",
    entityId: id,
    metadata: { accountId: id, accountCode: record.code, accountName: record.name },
  });

  return toFinancialAccount(record, {
    balance: await accountBalance(prisma, id),
    includeFullBank: true,
  });
}

