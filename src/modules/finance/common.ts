import { createHash } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { hashValue } from "@/lib/security/hash";
import {
  getRateLimit,
  rateLimitHeaders,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import type { AuditAction } from "@/modules/audit-log/actions";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import type { AuthSession } from "@/modules/auth/types";
import {
  dateOnlyToUtc,
  formatDateOnly,
  todayWibDate,
} from "@/modules/members/normalize";
import type { FinanceScope } from "./scope";
import { assertScopeForAccount } from "./scope";

export { dateOnlyToUtc, formatDateOnly, todayWibDate };

export type Db = Prisma.TransactionClient | typeof prisma;

export function actorContext(actor: AuthSession) {
  return {
    userId: actor.user.id,
    label: actor.user.fullName,
    role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
  };
}

export async function auditFinance(
  actor: AuthSession,
  requestId: string | null,
  action: AuditAction,
  input: {
    entityType?: string;
    entityId?: string;
    description?: string;
    metadata?: Record<string, unknown>;
    changes?: Array<{
      fieldName: string;
      oldValue?: unknown;
      newValue?: unknown;
      sensitive?: boolean;
    }>;
  } = {},
): Promise<void> {
  await recordAuditBestEffort({
    requestId,
    actor: actorContext(actor),
    action,
    module: "finance",
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    description: input.description,
    metadata: input.metadata,
    changes: input.changes,
  });
}

export function assertStaleData(expected: string, actual: Date): void {
  if (Math.abs(new Date(expected).getTime() - actual.getTime()) > 1_000) {
    throw new ApiError(
      409,
      "FIN_STALE_DATA",
      "Data telah berubah. Muat ulang lalu coba lagi.",
    );
  }
}

export function assertNotFutureDate(date: string): void {
  if (date > todayWibDate()) {
    throw new ApiError(422, "FIN_DATE_FUTURE", "Tanggal transaksi tidak boleh di masa depan.");
  }
}

export async function findPeriodForDate(
  db: Db,
  date: Date,
): Promise<{ id: string; status: string } | null> {
  return db.financialPeriod.findUnique({
    where: {
      periodYear_periodMonth: {
        periodYear: date.getUTCFullYear(),
        periodMonth: date.getUTCMonth() + 1,
      },
    },
    select: { id: true, status: true },
  });
}

export async function assertPeriodOpen(db: Db, date: Date): Promise<void> {
  const period = await findPeriodForDate(db, date);
  if (!period) {
    try {
      await db.financialPeriod.create({
        data: {
          periodYear: date.getUTCFullYear(),
          periodMonth: date.getUTCMonth() + 1,
          status: "OPEN",
        },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
    return;
  }
  if (period.status === "CLOSED") {
    throw new ApiError(409, "FIN_PERIOD_CLOSED", "Periode transaksi sudah ditutup.");
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown }).code === "P2002";
}

export async function enforceFinanceRateLimit(
  actor: AuthSession,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const key = `finance:${scope}:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, limit);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan keuangan. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, windowSeconds);
}

export async function nextFinanceNumber(
  db: Db,
  sequence: "financial_transaction_number_seq" | "financial_journal_number_seq" | "financial_transfer_number_seq",
  prefix: "TRX" | "JRN" | "TRF",
): Promise<string> {
  const rows = await db.$queryRaw<Array<{ value: bigint | string }>>`
    SELECT nextval(${sequence}::regclass) AS value
  `;
  const sequenceValue = BigInt(rows[0]?.value ?? 1);
  const year = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
  });

  return `${prefix}-${year}-${sequenceValue.toString().padStart(6, "0")}`;
}

export async function getAccountOrThrow(
  db: Db,
  id: string,
  options: { actor?: AuthSession; requireActive?: boolean; scope?: FinanceScope } = {},
) {
  const account = await db.financialAccount.findUnique({
    where: { id },
    include: {
      ministry: { select: { id: true, code: true, name: true, status: true } },
      coaAccount: { select: { id: true, code: true, name: true, isPostable: true, isActive: true, accountType: true } },
    },
  });

  if (!account) {
    throw new ApiError(404, "FIN_ACCOUNT_NOT_FOUND", "Akun kas tidak ditemukan.");
  }

  if (options.actor) {
    assertScopeForAccount(options.actor, account);
  }

  if (options.requireActive && !account.isActive) {
    throw new ApiError(422, "FIN_ACCOUNT_INACTIVE", "Akun kas tidak aktif.");
  }

  if (!account.coaAccount.isPostable || !account.coaAccount.isActive) {
    throw new ApiError(422, "FIN_COA_NOT_POSTABLE", "Akun COA kas tidak dapat diposting.");
  }

  return account;
}

export async function getCoaOrThrow(
  db: Db,
  id: string,
  options: { requirePostable?: boolean } = {},
) {
  const coa = await db.chartOfAccount.findUnique({ where: { id } });
  if (!coa) {
    throw new ApiError(404, "FIN_COA_NOT_FOUND", "Akun COA tidak ditemukan.");
  }
  if (options.requirePostable && (!coa.isPostable || !coa.isActive)) {
    throw new ApiError(422, "FIN_COA_NOT_POSTABLE", "Akun COA harus postable dan aktif.");
  }
  return coa;
}

export async function getCategoryOrThrow(
  db: Db,
  id: string,
  options: { requireActive?: boolean } = {},
) {
  const category = await db.transactionCategory.findUnique({
    where: { id },
    include: { coaAccount: true },
  });
  if (!category) {
    throw new ApiError(404, "FIN_CATEGORY_NOT_FOUND", "Kategori transaksi tidak ditemukan.");
  }
  if (options.requireActive && !category.isActive) {
    throw new ApiError(422, "FIN_CATEGORY_INACTIVE", "Kategori transaksi tidak aktif.");
  }
  return category;
}

export async function accountBalance(
  db: Db,
  accountId: string,
  upToDate?: Date,
): Promise<bigint> {
  const account = await db.financialAccount.findUnique({
    where: { id: accountId },
    select: { coaAccountId: true },
  });
  if (!account) {
    throw new ApiError(404, "FIN_ACCOUNT_NOT_FOUND", "Akun kas tidak ditemukan.");
  }

  const aggregate = await db.journalLine.aggregate({
    where: {
      coaAccountId: account.coaAccountId,
      ...(upToDate ? { journal: { journalDate: { lte: upToDate } } } : {}),
    },
    _sum: { debit: true, credit: true },
  });

  return (aggregate._sum.debit ?? BigInt(0)) - (aggregate._sum.credit ?? BigInt(0));
}

export async function assertSufficientBalance(
  db: Db,
  accountId: string,
  amount: bigint,
): Promise<void> {
  const balance = await accountBalance(db, accountId);
  if (balance < amount) {
    throw new ApiError(
      409,
      "FIN_INSUFFICIENT_BALANCE",
      "Saldo akun tidak mencukupi untuk transaksi ini.",
    );
  }
}

export async function createJournal(
  db: Prisma.TransactionClient,
  input: {
    sourceType: "TRANSACTION" | "TRANSFER" | "OPENING_BALANCE" | "REVERSAL" | "ADJUSTMENT";
    sourceId: string;
    journalDate: Date;
    description: string;
    postedBy: string;
    reversalOfJournalId?: string | null;
    lines: Array<{
      coaAccountId: string;
      debit: bigint;
      credit: bigint;
      memo?: string | null;
    }>;
  },
) {
  const journalNumber = await nextFinanceNumber(
    db,
    "financial_journal_number_seq",
    "JRN",
  );

  const debitTotal = input.lines.reduce((total, line) => total + line.debit, BigInt(0));
  const creditTotal = input.lines.reduce((total, line) => total + line.credit, BigInt(0));
  if (debitTotal !== creditTotal) {
    throw new ApiError(500, "FIN_JOURNAL_UNBALANCED", "Jurnal tidak seimbang.");
  }

  const journal = await db.journal.create({
    data: {
      journalNumber,
      journalDate: input.journalDate,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      description: input.description,
      reversalOfJournalId: input.reversalOfJournalId ?? null,
      postedBy: input.postedBy,
      lines: {
        create: input.lines.map((line, index) => ({
          lineNo: index + 1,
          coaAccountId: line.coaAccountId,
          debit: line.debit,
          credit: line.credit,
          memo: line.memo ?? null,
        })),
      },
    },
  });

  return journal;
}

export function parseIdList(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => /^[0-9a-fA-F-]{36}$/.test(item));
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, stableValue(entry)]),
    );
  }
  return value;
}

export function hashFinancePayload(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(stableValue(value))).digest("hex");
}

export async function getIdempotentResource(
  db: Db,
  input: { actorId: string; key: string; operation: string; requestHash: string },
): Promise<string | null> {
  const row = await db.financeIdempotencyKey.findUnique({
    where: {
      actorId_key_operation: {
        actorId: input.actorId,
        key: input.key,
        operation: input.operation,
      },
    },
  });
  if (!row) return null;
  if (row.expiresAt.getTime() <= Date.now()) {
    await db.financeIdempotencyKey.delete({ where: { id: row.id } });
    return null;
  }
  if (row.requestHash !== input.requestHash) {
    throw new ApiError(409, "FIN_IDEMPOTENCY_CONFLICT", "Idempotency-Key sudah dipakai untuk payload berbeda.");
  }
  return row.resourceId;
}

export async function saveIdempotencyKey(
  db: Prisma.TransactionClient,
  input: { actorId: string; key: string; operation: string; requestHash: string; resourceId: string },
): Promise<void> {
  await db.financeIdempotencyKey.create({
    data: {
      actorId: input.actorId,
      key: input.key,
      operation: input.operation,
      requestHash: input.requestHash,
      resourceId: input.resourceId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
}
