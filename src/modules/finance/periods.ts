import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import { assertStaleData, auditFinance, todayWibDate } from "./common";
import { isSuperAdmin } from "./scope";

function monthRange(year: number, month: number) {
  const from = new Date(Date.UTC(year, month - 1, 1));
  const to = new Date(Date.UTC(year, month, 0));
  return { from, to };
}

function signedAmount(
  rows: Array<{ type: string; kind: string; _sum: { amount: bigint | null } }>,
  type: string,
): number {
  return rows
    .filter((row) => row.type === type)
    .reduce(
      (total, row) =>
        total +
        (row.kind === "REVERSAL" ? -1 : 1) * Number(row._sum.amount ?? BigInt(0)),
      0,
    );
}

export async function listPeriods(
  actor: AuthSession,
  query: { year?: number; status?: string; page: number; limit: number },
) {
  requirePermission(actor, "finance.read");
  const pagination = getPagination(query);
  const where = {
    ...(query.year ? { periodYear: query.year } : {}),
    ...(query.status ? { status: query.status } : {}),
  };
  const [records, total] = await Promise.all([
    prisma.financialPeriod.findMany({
      where,
      orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }],
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.financialPeriod.count({ where }),
  ]);
  return {
    data: records.map((record) => ({
      id: record.id,
      periodYear: record.periodYear,
      periodMonth: record.periodMonth,
      status: record.status,
      closedAt: record.closedAt?.toISOString() ?? null,
      reopenedAt: record.reopenedAt?.toISOString() ?? null,
      updatedAt: record.updatedAt.toISOString(),
    })),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getPeriod(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.read");
  const period = await prisma.financialPeriod.findUnique({ where: { id } });
  if (!period) {
    throw new ApiError(404, "FIN_PERIOD_NOT_FOUND", "Periode tidak ditemukan.");
  }
  const { from, to } = monthRange(period.periodYear, period.periodMonth);
  const [
    postedTransactions,
    pendingTransactions,
    postedTransfers,
    pendingTransfers,
    postedOpeningBalances,
    amountsByType,
  ] = await Promise.all([
    prisma.financialTransaction.count({
      where: { transactionDate: { gte: from, lte: to }, status: "POSTED", deletedAt: null },
    }),
    prisma.financialTransaction.count({
      where: { transactionDate: { gte: from, lte: to }, status: { not: "POSTED" }, deletedAt: null },
    }),
    prisma.transfer.count({ where: { transferDate: { gte: from, lte: to }, status: "POSTED" } }),
    prisma.transfer.count({ where: { transferDate: { gte: from, lte: to }, status: { not: "POSTED" } } }),
    prisma.openingBalance.count({
      where: { periodId: id, status: "POSTED" },
    }),
    prisma.financialTransaction.groupBy({
      by: ["type", "kind"],
      where: { transactionDate: { gte: from, lte: to }, status: "POSTED", deletedAt: null },
      _sum: { amount: true },
    }),
  ]);
  return {
    id: period.id,
    periodYear: period.periodYear,
    periodMonth: period.periodMonth,
    status: period.status,
    closedAt: period.closedAt?.toISOString() ?? null,
    reopenedAt: period.reopenedAt?.toISOString() ?? null,
    summary: {
      postedTransactions,
      pendingTransactions,
      postedTransfers,
      pendingTransfers,
      postedOpeningBalances,
      totalIncome: signedAmount(amountsByType, "INCOME"),
      totalExpense: signedAmount(amountsByType, "EXPENSE"),
    },
  };
}

export async function closePeriod(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.close");
  const period = await prisma.financialPeriod.findUnique({ where: { id } });
  if (!period) {
    throw new ApiError(404, "FIN_PERIOD_NOT_FOUND", "Periode tidak ditemukan.");
  }
  if (period.status === "CLOSED") {
    throw new ApiError(409, "FIN_PERIOD_ALREADY_CLOSED", "Periode sudah ditutup.");
  }
  assertStaleData(expectedUpdatedAt, period.updatedAt);
  const current = todayWibDate();
  const periodKey = `${period.periodYear}-${String(period.periodMonth).padStart(2, "0")}`;
  if (periodKey > current.slice(0, 7)) {
    throw new ApiError(422, "FIN_PERIOD_FUTURE", "Periode masa depan tidak dapat ditutup.");
  }
  const { from, to } = monthRange(period.periodYear, period.periodMonth);
  const pendingTransactions = await prisma.financialTransaction.count({
    where: { transactionDate: { gte: from, lte: to }, status: { not: "POSTED" }, deletedAt: null },
  });
  const pendingTransfers = await prisma.transfer.count({
    where: { transferDate: { gte: from, lte: to }, status: { not: "POSTED" } },
  });
  const pendingOpening = await prisma.openingBalance.count({
    where: { periodId: id, status: { not: "POSTED" } },
  });
  if (pendingTransactions + pendingTransfers + pendingOpening > 0) {
    throw new ApiError(409, "FIN_PERIOD_HAS_PENDING", "Periode masih memiliki dokumen belum posted.");
  }
  const record = await prisma.financialPeriod.update({
    where: { id },
    data: { status: "CLOSED", closedAt: new Date(), closedBy: actor.user.id },
  });
  await auditFinance(actor, requestId, "FINANCE_PERIOD_CLOSED", {
    entityType: "financial_period",
    entityId: id,
    metadata: { periodId: id, periodYear: record.periodYear, periodMonth: record.periodMonth, statusTo: "CLOSED" },
  });
  return {
    id: record.id,
    periodYear: record.periodYear,
    periodMonth: record.periodMonth,
    status: record.status,
    closedAt: record.closedAt?.toISOString() ?? null,
    reopenedAt: record.reopenedAt?.toISOString() ?? null,
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function reopenPeriod(
  actor: AuthSession,
  id: string,
  input: { reason: string; expectedUpdatedAt: string },
  requestId: string | null,
) {
  if (!isSuperAdmin(actor)) {
    throw new ApiError(403, "FIN_REOPEN_FORBIDDEN", "Hanya super admin yang dapat membuka ulang periode.");
  }
  requirePermission(actor, "finance.reopen");
  const period = await prisma.financialPeriod.findUnique({ where: { id } });
  if (!period) {
    throw new ApiError(404, "FIN_PERIOD_NOT_FOUND", "Periode tidak ditemukan.");
  }
  if (period.status !== "CLOSED") {
    throw new ApiError(409, "FIN_PERIOD_NOT_CLOSED", "Periode belum ditutup.");
  }
  assertStaleData(input.expectedUpdatedAt, period.updatedAt);
  const record = await prisma.financialPeriod.update({
    where: { id },
    data: {
      status: "REOPENED",
      reopenedAt: new Date(),
      reopenedBy: actor.user.id,
      reopenReason: input.reason,
    },
  });
  await auditFinance(actor, requestId, "FINANCE_PERIOD_REOPENED", {
    entityType: "financial_period",
    entityId: id,
    metadata: {
      periodId: id,
      periodYear: record.periodYear,
      periodMonth: record.periodMonth,
      statusTo: "OPEN",
      reason: input.reason,
    },
  });
  return {
    id: record.id,
    periodYear: record.periodYear,
    periodMonth: record.periodMonth,
    status: record.status,
    closedAt: record.closedAt?.toISOString() ?? null,
    reopenedAt: record.reopenedAt?.toISOString() ?? null,
    updatedAt: record.updatedAt.toISOString(),
  };
}
