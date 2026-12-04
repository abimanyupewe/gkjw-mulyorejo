import ExcelJS from "exceljs";
import { ApiError } from "@/lib/api/errors";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import type { ReportQuery } from "./schemas";
import { dateOnlyToUtc, enforceFinanceRateLimit, formatDateOnly } from "./common";
import { assertScopeForMinistry, getFinanceScope } from "./scope";

type ReportInput = ReportQuery & { dateFrom: string; dateTo: string };

function assertRange(input: ReportInput): void {
  if (input.dateTo < input.dateFrom) {
    throw new ApiError(422, "VALIDATION_ERROR", "Tanggal akhir harus setelah tanggal mulai.");
  }
  const from = dateOnlyToUtc(input.dateFrom).getTime();
  const to = dateOnlyToUtc(input.dateTo).getTime();
  const fiveYears = 5 * 366 * 24 * 60 * 60 * 1000;
  if (to - from > fiveYears) {
    throw new ApiError(422, "FIN_REPORT_RANGE_TOO_LONG", "Rentang laporan maksimal 5 tahun.");
  }
}

function scopeAccountWhere(session: AuthSession): Record<string, unknown> {
  const scope = getFinanceScope(session);
  return scope.all ? {} : { ministryId: { in: scope.commissionIds } };
}

async function scopedAccounts(session: AuthSession, input: ReportInput) {
  if (input.accountId) {
    const account = await prisma.financialAccount.findUnique({ where: { id: input.accountId } });
    if (!account) throw new ApiError(404, "FIN_ACCOUNT_NOT_FOUND", "Akun kas tidak ditemukan.");
    assertScopeForMinistry(session, account.ministryId);
    if (input.ministryId) assertScopeForMinistry(session, input.ministryId);
    return [account];
  }
  const scope = getFinanceScope(session);
  if (!scope.all && scope.commissionIds.length === 0) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda belum memiliki scope komisi.");
  }
  if (input.ministryId) {
    assertScopeForMinistry(session, input.ministryId);
  }
  return prisma.financialAccount.findMany({
    where: {
      ...(input.ministryId ? { ministryId: input.ministryId } : scopeAccountWhere(session)),
    },
    orderBy: { code: "asc" },
  });
}

function transactionScope(session: AuthSession, input: ReportInput) {
  const scope = getFinanceScope(session);
  return {
    status: "POSTED",
    deletedAt: null,
    transactionDate: { gte: dateOnlyToUtc(input.dateFrom), lte: dateOnlyToUtc(input.dateTo) },
    ...(input.accountId ? { accountId: input.accountId } : {}),
    ...(input.categoryId ? { categoryId: input.categoryId } : {}),
    ...(input.ministryId
      ? { account: { ministryId: input.ministryId } }
      : !scope.all
        ? { account: { ministryId: { in: scope.commissionIds } } }
        : {}),
  };
}

export async function reportSummary(session: AuthSession, input: ReportInput) {
  requirePermission(session, "finance.report.read");
  await enforceFinanceRateLimit(session, "report-read", 60, 60);
  assertRange(input);
  await scopedAccounts(session, input);
  const where = transactionScope(session, input);
  const [byTypeKind, count, pending, pendingAmount] = await Promise.all([
    prisma.financialTransaction.groupBy({
      by: ["type", "kind"],
      where,
      _sum: { amount: true },
    }),
    prisma.financialTransaction.count({ where }),
    prisma.financialTransaction.count({
      where: {
        ...where,
        status: { in: ["SUBMITTED", "VERIFIED", "APPROVED"] },
      },
    }),
    prisma.financialTransaction.aggregate({
      where: {
        ...where,
        status: { in: ["SUBMITTED", "VERIFIED", "APPROVED"] },
      },
      _sum: { amount: true },
    }),
  ]);
  const signed = (type: string) =>
    byTypeKind
      .filter((row) => row.type === type)
      .reduce(
        (total, row) =>
          total +
          (row.kind === "REVERSAL" ? -1 : 1) * Number(row._sum.amount ?? BigInt(0)),
        0,
      );
  const income = signed("INCOME");
  const expense = signed("EXPENSE");
  return {
    dateFrom: input.dateFrom,
    dateTo: input.dateTo,
    totalIncome: income,
    totalExpense: expense,
    net: income - expense,
    transactionCount: count,
    pendingPosting: { count: pending, amount: Number(pendingAmount._sum.amount ?? BigInt(0)) },
    byType: [
      { type: "INCOME", amount: income },
      { type: "EXPENSE", amount: expense },
    ],
  };
}

export async function reportByAccount(session: AuthSession, input: ReportInput) {
  requirePermission(session, "finance.report.read");
  assertRange(input);
  const accounts = await scopedAccounts(session, input);
  const from = dateOnlyToUtc(input.dateFrom);
  const to = dateOnlyToUtc(input.dateTo);
  const coaIds = accounts.map((account) => account.coaAccountId);
  const [openingRows, periodRows] = await Promise.all([
    prisma.journalLine.groupBy({
      by: ["coaAccountId"],
      where: { coaAccountId: { in: coaIds }, journal: { journalDate: { lt: from } } },
      _sum: { debit: true, credit: true },
    }),
    prisma.journalLine.groupBy({
      by: ["coaAccountId"],
      where: {
        coaAccountId: { in: coaIds },
        journal: { journalDate: { gte: from, lte: to } },
      },
      _sum: { debit: true, credit: true },
    }),
  ]);
  const opening = new Map(openingRows.map((row) => [row.coaAccountId, (row._sum.debit ?? BigInt(0)) - (row._sum.credit ?? BigInt(0))]));
  const movement = new Map(periodRows.map((row) => [row.coaAccountId, row]));
  return accounts.map((account) => {
    const openingBalance = opening.get(account.coaAccountId) ?? BigInt(0);
    const row = movement.get(account.coaAccountId);
    const debit = row?._sum.debit ?? BigInt(0);
    const credit = row?._sum.credit ?? BigInt(0);
    return {
      account: { id: account.id, code: account.code, name: account.name },
      openingBalance: Number(openingBalance),
      debit: Number(debit),
      credit: Number(credit),
      closingBalance: Number(openingBalance + debit - credit),
    };
  });
}

export async function reportByCategory(session: AuthSession, input: ReportInput) {
  requirePermission(session, "finance.report.read");
  await enforceFinanceRateLimit(session, "report-read", 60, 60);
  assertRange(input);
  await scopedAccounts(session, input);
  const where = transactionScope(session, input);
  const rows = await prisma.financialTransaction.groupBy({
    by: ["categoryId", "type", "kind"],
    where,
    _sum: { amount: true },
    _count: { _all: true },
  });
  const categories = await prisma.transactionCategory.findMany({
    where: { id: { in: rows.map((row) => row.categoryId) } },
    select: { id: true, code: true, name: true },
  });
  const byId = new Map(categories.map((category) => [category.id, category]));
  const merged = new Map<string, { categoryId: string; type: string; totalAmount: number; transactionCount: number }>();
  for (const row of rows) {
    const key = `${row.categoryId}:${row.type}`;
    const current = merged.get(key) ?? {
      categoryId: row.categoryId,
      type: row.type,
      totalAmount: 0,
      transactionCount: 0,
    };
    current.totalAmount +=
      (row.kind === "REVERSAL" ? -1 : 1) * Number(row._sum.amount ?? BigInt(0));
    current.transactionCount += row._count._all;
    merged.set(key, current);
  }
  return [...merged.values()]
    .map((row) => ({
      category: byId.get(row.categoryId) ?? { id: row.categoryId, code: "", name: "" },
      type: row.type,
      totalAmount: row.totalAmount,
      transactionCount: row.transactionCount,
    }))
    .sort((left, right) => right.totalAmount - left.totalAmount);
}

export async function reportBalances(session: AuthSession, input: ReportInput) {
  requirePermission(session, "finance.report.read");
  assertRange(input);
  const accounts = await scopedAccounts(session, input);
  const to = dateOnlyToUtc(input.dateTo);
  const coaIds = accounts.map((account) => account.coaAccountId);
  const rows = await prisma.journalLine.groupBy({
    by: ["coaAccountId"],
    where: { coaAccountId: { in: coaIds }, journal: { journalDate: { lte: to } } },
    _sum: { debit: true, credit: true },
  });
  const balances = new Map(rows.map((row) => [row.coaAccountId, (row._sum.debit ?? BigInt(0)) - (row._sum.credit ?? BigInt(0))]));
  return accounts.map((account) => ({
    account: { id: account.id, code: account.code, name: account.name },
    balance: Number(balances.get(account.coaAccountId) ?? BigInt(0)),
  }));
}

export async function reportConsolidated(session: AuthSession, input: ReportInput) {
  requirePermission(session, "finance.report.read");
  assertRange(input);
  const [summary, balances] = await Promise.all([
    reportSummary(session, input),
    reportBalances(session, input),
  ]);
  const scope = getFinanceScope(session);
  const eliminations =
    scope.all
      ? await prisma.transfer.aggregate({
          where: {
            status: "POSTED",
            transferDate: { gte: dateOnlyToUtc(input.dateFrom), lte: dateOnlyToUtc(input.dateTo) },
          },
          _sum: { amount: true },
        })
      : { _sum: { amount: BigInt(0) } };
  return {
    dateFrom: input.dateFrom,
    dateTo: input.dateTo,
    totalIncome: summary.totalIncome,
    totalExpense: summary.totalExpense,
    net: summary.net,
    transactionCount: summary.transactionCount,
    balances,
    eliminations: {
      transferAmount: Number(eliminations._sum.amount ?? BigInt(0)),
    },
  };
}

type ExportResult = {
  filename: string;
  contentType: string;
  buffer: Buffer;
};

function csvEscape(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n") + "\r\n";
}

export async function exportReport(
  session: AuthSession,
  input: ReportInput & { report: string; format: "csv" | "xlsx" },
): Promise<ExportResult> {
  requirePermission(session, "finance.report.read");
  requirePermission(session, "reporting.export");
  await enforceFinanceRateLimit(session, "report-export", 60, 60);
  assertRange(input);

  let headers: string[] = [];
  let rows: unknown[][] = [];

  if (input.report === "summary") {
    const data = await reportSummary(session, input);
    headers = ["Metrik", "Nilai"];
    rows = [
      ["Tanggal mulai", data.dateFrom],
      ["Tanggal akhir", data.dateTo],
      ["Total pendapatan", data.totalIncome],
      ["Total beban", data.totalExpense],
      ["Neto", data.net],
      ["Jumlah transaksi", data.transactionCount],
      ["Menunggu posting (jumlah)", data.pendingPosting.count],
      ["Menunggu posting (nominal)", data.pendingPosting.amount],
    ];
  } else if (input.report === "by-account") {
    const data = await reportByAccount(session, input);
    headers = ["Kode Akun", "Nama Akun", "Saldo Awal", "Debit", "Kredit", "Saldo Akhir"];
    rows = data.map((row) => [
      row.account.code,
      row.account.name,
      row.openingBalance,
      row.debit,
      row.credit,
      row.closingBalance,
    ]);
  } else if (input.report === "by-category") {
    const data = await reportByCategory(session, input);
    headers = ["Kode Kategori", "Nama Kategori", "Tipe", "Total", "Jumlah Transaksi"];
    rows = data.map((row) => [
      row.category.code,
      row.category.name,
      row.type,
      row.totalAmount,
      row.transactionCount,
    ]);
  } else if (input.report === "consolidated") {
    const data = await reportConsolidated(session, input);
    headers = ["Kode Akun", "Nama Akun", "Saldo"];
    rows = [
      ...data.balances.map((row) => [row.account.code, row.account.name, row.balance]),
      ["ELIMINASI", "Transfer antarkas", data.eliminations.transferAmount],
    ];
  } else {
    const data = await reportBalances(session, input);
    headers = ["Kode Akun", "Nama Akun", "Saldo"];
    rows = data.map((row) => [row.account.code, row.account.name, row.balance]);
  }

  if (rows.length > 50_000) {
    throw new ApiError(422, "FIN_EXPORT_TOO_LARGE", "Data export melebihi 50.000 baris.");
  }

  const stamp = input.dateTo.slice(0, 7);
  if (input.format === "csv") {
    return {
      filename: `laporan-keuangan-${stamp}.csv`,
      contentType: "text/csv; charset=utf-8",
      buffer: Buffer.from(toCsv(headers, rows), "utf8"),
    };
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Laporan Keuangan");
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };
  for (const row of rows) sheet.addRow(row);
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return {
    filename: `laporan-keuangan-${stamp}.xlsx`,
    contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer,
  };
}

export function reportDateLabel(value: string): string {
  return formatDateOnly(dateOnlyToUtc(value));
}
