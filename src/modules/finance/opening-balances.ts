import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import type { OpeningBalanceCreateInput, OpeningBalanceUpdateInput } from "./schemas";
import {
  assertPeriodOpen,
  assertStaleData,
  auditFinance,
  createJournal,
  getAccountOrThrow,
  isUniqueViolation,
} from "./common";
import { openingBalanceDetailInclude, openingBalanceListInclude } from "./includes";
import { toOpeningBalance, toOpeningBalanceDetail } from "./serializers";
import { assertScopeForAccount, ministryScopeFilter } from "./scope";

async function getOpeningRow(actor: AuthSession, id: string) {
  const record = await prisma.openingBalance.findUnique({
    where: { id },
    include: openingBalanceListInclude,
  });
  if (!record) {
    throw new ApiError(404, "FIN_OPENING_BALANCE_NOT_FOUND", "Saldo awal tidak ditemukan.");
  }
  assertScopeForAccount(actor, record.account);
  return record;
}

export async function listOpeningBalances(
  actor: AuthSession,
  query: {
    accountId?: string;
    periodId?: string;
    status?: string;
    page: number;
    limit: number;
  },
) {
  requirePermission(actor, "finance.read");
  const scopeIds = ministryScopeFilter(actor);
  if (scopeIds && scopeIds.length === 0) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda belum memiliki scope komisi.");
  }
  const pagination = getPagination(query);
  const where = {
    ...(query.accountId ? { accountId: query.accountId } : {}),
    ...(query.periodId ? { periodId: query.periodId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(scopeIds ? { account: { ministryId: { in: scopeIds } } } : {}),
  };
  const [records, total] = await Promise.all([
    prisma.openingBalance.findMany({
      where,
      include: openingBalanceListInclude,
      orderBy: [{ period: { periodYear: "desc" } }, { period: { periodMonth: "desc" } }],
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.openingBalance.count({ where }),
  ]);
  return {
    data: records.map(toOpeningBalance),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getOpeningBalance(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.read");
  await getOpeningRow(actor, id);
  const record = await prisma.openingBalance.findUniqueOrThrow({
    where: { id },
    include: openingBalanceDetailInclude,
  });
  return toOpeningBalanceDetail(record);
}

export async function createOpeningBalance(
  actor: AuthSession,
  input: OpeningBalanceCreateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.create");
  const account = await getAccountOrThrow(prisma, input.accountId, { actor, requireActive: true });
  assertScopeForAccount(actor, account);
  const period = await prisma.financialPeriod.findUnique({ where: { id: input.periodId } });
  if (!period) {
    throw new ApiError(404, "FIN_PERIOD_NOT_FOUND", "Periode tidak ditemukan.");
  }
  if (period.status === "CLOSED") {
    throw new ApiError(409, "FIN_PERIOD_CLOSED", "Periode sudah ditutup.");
  }
  await assertPeriodOpen(prisma, new Date(Date.UTC(period.periodYear, period.periodMonth - 1, 1)));

  try {
    const record = await prisma.openingBalance.create({
      data: {
        accountId: input.accountId,
        periodId: input.periodId,
        amount: BigInt(input.amount),
        notes: input.notes ?? null,
        status: "DRAFT",
        createdBy: actor.user.id,
      },
      include: openingBalanceListInclude,
    });
    await auditFinance(actor, requestId, "FINANCE_OPENING_BALANCE_CREATED", {
      entityType: "opening_balance",
      entityId: record.id,
      metadata: {
        openingBalanceId: record.id,
        accountId: record.accountId,
        periodId: record.periodId,
        amount: Number(record.amount),
      },
    });
    return toOpeningBalance(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_OPENING_BALANCE_EXISTS", "Saldo awal akun untuk periode ini sudah ada.");
    }
    throw error;
  }
}

export async function updateOpeningBalance(
  actor: AuthSession,
  id: string,
  input: OpeningBalanceUpdateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.create");
  const current = await getOpeningRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_OPENING_BALANCE_LOCKED", "Hanya saldo awal DRAFT yang dapat diubah.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);

  const record = await prisma.openingBalance.update({
    where: { id },
    data: {
      amount: input.amount === undefined ? undefined : BigInt(input.amount),
      notes: input.notes,
    },
    include: openingBalanceListInclude,
  });
  await auditFinance(actor, requestId, "FINANCE_OPENING_BALANCE_UPDATED", {
    entityType: "opening_balance",
    entityId: id,
    metadata: { openingBalanceId: id, amount: Number(record.amount) },
  });
  return toOpeningBalance(record);
}

export async function verifyOpeningBalance(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.verify");
  const current = await getOpeningRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya saldo awal DRAFT yang dapat diverifikasi.");
  }
  assertStaleData(expectedUpdatedAt, current.updatedAt);
  if (current.createdBy === actor.user.id) {
    throw new ApiError(403, "FIN_SELF_VERIFICATION", "Pembuat saldo awal tidak boleh memverifikasi.");
  }
  const record = await prisma.openingBalance.update({
    where: { id },
    data: { status: "VERIFIED", verifiedAt: new Date(), verifiedBy: actor.user.id },
    include: openingBalanceListInclude,
  });
  await auditFinance(actor, requestId, "FINANCE_OPENING_BALANCE_VERIFIED", {
    entityType: "opening_balance",
    entityId: id,
    metadata: { openingBalanceId: id, statusTo: "VERIFIED" },
  });
  return toOpeningBalance(record);
}

export async function postOpeningBalance(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.post");
  const current = await getOpeningRow(actor, id);
  if (current.status !== "VERIFIED") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Saldo awal harus diverifikasi sebelum posting.");
  }
  assertStaleData(expectedUpdatedAt, current.updatedAt);
  await assertPeriodOpen(
    prisma,
    new Date(Date.UTC(current.period.periodYear, current.period.periodMonth - 1, 1)),
  );

  const record = await prisma.$transaction(async (tx) => {
    const account = await getAccountOrThrow(tx, current.accountId, { requireActive: true });
    const equity = await tx.chartOfAccount.findUnique({ where: { code: "3100" } });
    if (!equity || !equity.isPostable || !equity.isActive) {
      throw new ApiError(422, "FIN_COA_NOT_POSTABLE", "COA saldo dana belum tersedia.");
    }
    const journal = await createJournal(tx, {
      sourceType: "OPENING_BALANCE",
      sourceId: id,
      journalDate: new Date(Date.UTC(current.period.periodYear, current.period.periodMonth - 1, 1)),
      description: `Saldo awal ${account.code} ${current.period.periodYear}-${String(current.period.periodMonth).padStart(2, "0")}`,
      postedBy: actor.user.id,
      lines: [
        { coaAccountId: account.coaAccountId, debit: current.amount, credit: BigInt(0), memo: account.name },
        { coaAccountId: equity.id, debit: BigInt(0), credit: current.amount, memo: "Saldo dana" },
      ],
    });
    return tx.openingBalance.update({
      where: { id },
      data: {
        status: "POSTED",
        postedAt: new Date(),
        postedBy: actor.user.id,
        journalId: journal.id,
      },
      include: openingBalanceDetailInclude,
    });
  });
  await auditFinance(actor, requestId, "FINANCE_OPENING_BALANCE_POSTED", {
    entityType: "opening_balance",
    entityId: id,
    metadata: { openingBalanceId: id, statusTo: "POSTED" },
  });
  return toOpeningBalanceDetail(record);
}
