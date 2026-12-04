import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import type {
  TransactionCreateInput,
  TransactionListQuery,
  TransactionUpdateInput,
} from "./schemas";
import { APPROVAL_THRESHOLD } from "./schemas";
import {
  assertNotFutureDate,
  assertPeriodOpen,
  assertStaleData,
  assertSufficientBalance,
  auditFinance,
  createJournal,
  dateOnlyToUtc,
  enforceFinanceRateLimit,
  getAccountOrThrow,
  getCategoryOrThrow,
  getIdempotentResource,
  isUniqueViolation,
  nextFinanceNumber,
  saveIdempotencyKey,
} from "./common";
import {
  transactionDetailInclude,
  transactionListInclude,
} from "./includes";
import { toTransaction, toTransactionDetail } from "./serializers";
import {
  assertScopeForAccount,
  hasRole,
  ministryScopeFilter,
} from "./scope";

type TransactionRow = {
  id: string;
  transactionNumber: string;
  status: string;
  kind: string;
  type: string;
  amount: bigint;
  accountId: string;
  categoryId: string;
  transactionDate: Date;
  description: string;
  externalReference: string | null;
  notes: string | null;
  correctionOfId: string | null;
  createdBy: string;
  verifiedBy: string | null;
  updatedAt: Date;
};

function scopeWhere(actor: AuthSession) {
  const ids = ministryScopeFilter(actor);
  return ids ? { account: { ministryId: { in: ids } } } : {};
}

async function getTransactionRow(actor: AuthSession, id: string): Promise<TransactionRow> {
  const record = await prisma.financialTransaction.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(ministryScopeFilter(actor)
        ? { account: { ministryId: { in: ministryScopeFilter(actor) ?? [] } } }
        : {}),
    },
  });
  if (!record) {
    throw new ApiError(404, "FIN_TRANSACTION_NOT_FOUND", "Transaksi tidak ditemukan.");
  }
  return record;
}

async function assertCategoryMatchesType(
  categoryId: string,
  type: string,
): Promise<void> {
  const category = await getCategoryOrThrow(prisma, categoryId, { requireActive: true });
  if (category.type !== type) {
    throw new ApiError(422, "FIN_CATEGORY_TYPE_MISMATCH", "Tipe kategori tidak cocok dengan tipe transaksi.");
  }
}

export async function listTransactions(
  actor: AuthSession,
  query: TransactionListQuery,
) {
  requirePermission(actor, "finance.read");
  const pagination = getPagination(query);
  const where = {
    deletedAt: null,
    ...scopeWhere(actor),
    ...(query.status?.length ? { status: { in: query.status } } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.kind ? { kind: query.kind } : {}),
    ...(query.accountId ? { accountId: query.accountId } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.dateFrom || query.dateTo
      ? {
          transactionDate: {
            ...(query.dateFrom ? { gte: dateOnlyToUtc(query.dateFrom) } : {}),
            ...(query.dateTo ? { lte: dateOnlyToUtc(query.dateTo) } : {}),
          },
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { transactionNumber: { contains: query.search, mode: "insensitive" as const } },
            { description: { contains: query.search, mode: "insensitive" as const } },
            { externalReference: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [records, total] = await Promise.all([
    prisma.financialTransaction.findMany({
      where,
      include: transactionListInclude,
      orderBy: { [query.sort]: query.order },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.financialTransaction.count({ where }),
  ]);
  return {
    data: records.map(toTransaction),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getTransaction(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.read");
  await getTransactionRow(actor, id);
  const record = await prisma.financialTransaction.findUniqueOrThrow({
    where: { id },
    include: transactionDetailInclude,
  });
  const journal = await prisma.journal.findUnique({
    where: {
      sourceType_sourceId: {
        sourceType:
          record.kind === "REVERSAL"
            ? "REVERSAL"
            : record.kind === "ADJUSTMENT"
              ? "ADJUSTMENT"
              : "TRANSACTION",
        sourceId: id,
      },
    },
    include: {
      postedByUser: { select: { id: true, fullName: true } },
      lines: {
        include: { coaAccount: { select: { id: true, code: true, name: true } } },
        orderBy: { lineNo: "asc" },
      },
    },
  });
  return {
    ...toTransactionDetail(record),
    journal: journal
      ? {
          id: journal.id,
          journalNumber: journal.journalNumber,
          journalDate: journal.journalDate.toISOString().slice(0, 10),
          description: journal.description,
          postedBy: journal.postedByUser,
          postedAt: journal.postedAt.toISOString(),
          lines: journal.lines.map((line) => ({
            lineNo: line.lineNo,
            coaAccount: line.coaAccount,
            debit: Number(line.debit),
            credit: Number(line.credit),
            memo: line.memo,
          })),
        }
      : null,
  };
}

export async function createTransaction(
  actor: AuthSession,
  input: TransactionCreateInput,
  requestId: string | null,
  idempotency?: { key: string; requestHash: string },
) {
  requirePermission(actor, "finance.create");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  if (idempotency) {
    const existingId = await getIdempotentResource(prisma, {
      actorId: actor.user.id,
      key: idempotency.key,
      operation: "transaction.create",
      requestHash: idempotency.requestHash,
    });
    if (existingId) {
      const existing = await prisma.financialTransaction.findFirst({
        where: { id: existingId, deletedAt: null },
        include: transactionListInclude,
      });
      if (existing) return toTransaction(existing);
      await prisma.financeIdempotencyKey.deleteMany({ where: { resourceId: existingId } });
    }
  }
  const account = await getAccountOrThrow(prisma, input.accountId, {
    actor,
    requireActive: true,
  });
  assertScopeForAccount(actor, account);
  await assertCategoryMatchesType(input.categoryId, input.type);
  assertNotFutureDate(input.transactionDate);
  const transactionDate = dateOnlyToUtc(input.transactionDate);
  await assertPeriodOpen(prisma, transactionDate);

  try {
    const record = await prisma.$transaction(async (tx) => {
      const transactionNumber = await nextFinanceNumber(tx, "financial_transaction_number_seq", "TRX");
      const created = await tx.financialTransaction.create({
        data: {
          transactionNumber,
          type: input.type,
          kind: "NORMAL",
          accountId: input.accountId,
          categoryId: input.categoryId,
          transactionDate,
          amount: BigInt(input.amount),
          description: input.description,
          externalReference: input.externalReference ?? null,
          notes: input.notes ?? null,
          status: "DRAFT",
          createdBy: actor.user.id,
        },
        include: transactionListInclude,
      });
      if (idempotency) {
        await saveIdempotencyKey(tx, {
          actorId: actor.user.id,
          key: idempotency.key,
          operation: "transaction.create",
          requestHash: idempotency.requestHash,
          resourceId: created.id,
        });
      }
      return created;
    });
    await auditFinance(actor, requestId, "FINANCE_TRANSACTION_CREATED", {
      entityType: "financial_transaction",
      entityId: record.id,
      metadata: {
        transactionId: record.id,
        transactionNumber: record.transactionNumber,
        amount: Number(record.amount),
        transactionDate: input.transactionDate,
      },
    });
    return toTransaction(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      if (idempotency) {
        const existingId = await getIdempotentResource(prisma, {
          actorId: actor.user.id,
          key: idempotency.key,
          operation: "transaction.create",
          requestHash: idempotency.requestHash,
        });
        if (existingId) {
          const existing = await prisma.financialTransaction.findFirst({
            where: { id: existingId, deletedAt: null },
            include: transactionListInclude,
          });
          if (existing) return toTransaction(existing);
        }
      }
      throw new ApiError(409, "FIN_REFERENCE_DUPLICATE", "Referensi eksternal sudah digunakan pada akun ini.");
    }
    throw error;
  }
}

export async function updateTransaction(
  actor: AuthSession,
  id: string,
  input: TransactionUpdateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.create");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const current = await getTransactionRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_TRANSACTION_LOCKED", "Hanya transaksi DRAFT yang dapat diubah.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);

  const nextType = input.type ?? current.type;
  const nextAccountId = input.accountId ?? current.accountId;
  const nextCategoryId = input.categoryId ?? current.categoryId;
  const nextDate = input.transactionDate ?? current.transactionDate.toISOString().slice(0, 10);

  const account = await getAccountOrThrow(prisma, nextAccountId, { actor, requireActive: true });
  assertScopeForAccount(actor, account);
  await assertCategoryMatchesType(nextCategoryId, nextType);
  assertNotFutureDate(nextDate);
  await assertPeriodOpen(prisma, dateOnlyToUtc(nextDate));

  try {
    const record = await prisma.financialTransaction.update({
      where: { id },
      data: {
        type: input.type,
        accountId: input.accountId,
        categoryId: input.categoryId,
        transactionDate: input.transactionDate ? dateOnlyToUtc(input.transactionDate) : undefined,
        amount: input.amount === undefined ? undefined : BigInt(input.amount),
        description: input.description,
        externalReference: input.externalReference,
        notes: input.notes,
      },
      include: transactionListInclude,
    });
    await auditFinance(actor, requestId, "FINANCE_TRANSACTION_UPDATED", {
      entityType: "financial_transaction",
      entityId: id,
      metadata: { transactionId: id, transactionNumber: record.transactionNumber },
    });
    return toTransaction(record);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "FIN_REFERENCE_DUPLICATE", "Referensi eksternal sudah digunakan pada akun ini.");
    }
    throw error;
  }
}

export async function deleteTransaction(
  actor: AuthSession,
  id: string,
  requestId: string | null,
): Promise<void> {
  requirePermission(actor, "finance.create");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const current = await getTransactionRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_TRANSACTION_LOCKED", "Hanya transaksi DRAFT yang dapat dihapus.");
  }
  await prisma.financialTransaction.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  await auditFinance(actor, requestId, "FINANCE_TRANSACTION_DELETED", {
    entityType: "financial_transaction",
    entityId: id,
    metadata: {
      transactionId: id,
      transactionNumber: current.transactionNumber,
      amount: Number(current.amount),
    },
  });
}

export async function submitTransaction(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.create");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const current = await getTransactionRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya transaksi DRAFT yang dapat diajukan.");
  }
  assertStaleData(expectedUpdatedAt, current.updatedAt);
  await assertPeriodOpen(prisma, current.transactionDate);
  const record = await prisma.financialTransaction.update({
    where: { id },
    data: { status: "SUBMITTED", submittedAt: new Date() },
    include: transactionListInclude,
  });
  await auditFinance(actor, requestId, "FINANCE_TRANSACTION_SUBMITTED", {
    entityType: "financial_transaction",
    entityId: id,
    metadata: { transactionId: id, transactionNumber: record.transactionNumber, statusTo: "SUBMITTED" },
  });
  return toTransaction(record);
}

export async function verifyTransaction(
  actor: AuthSession,
  id: string,
  input: { decision: "VERIFIED" | "RETURNED" | "REJECTED"; notes?: string | null; expectedUpdatedAt: string },
  requestId: string | null,
) {
  requirePermission(actor, "finance.verify");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const current = await getTransactionRow(actor, id);
  if (current.status !== "SUBMITTED") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya transaksi SUBMITTED yang dapat diverifikasi.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);
  if (current.createdBy === actor.user.id) {
    throw new ApiError(403, "FIN_SELF_VERIFICATION", "Pembuat transaksi tidak boleh memverifikasi.");
  }

  const now = new Date();
  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.financialTransaction.update({
      where: { id },
      data:
        input.decision === "VERIFIED"
          ? { status: "VERIFIED", verifiedAt: now, verifiedBy: actor.user.id }
          : { status: "DRAFT", lastReviewNote: input.notes ?? null },
      include: transactionListInclude,
    });
    await tx.transactionApproval.create({
      data: {
        subjectType: "TRANSACTION",
        transactionId: id,
        level: "VERIFICATION",
        action: input.decision,
        actorId: actor.user.id,
        notes: input.notes ?? null,
      },
    });
    return updated;
  });

  await auditFinance(
    actor,
    requestId,
    input.decision === "VERIFIED" ? "FINANCE_TRANSACTION_VERIFIED" : input.decision === "RETURNED" ? "FINANCE_TRANSACTION_RETURNED" : "FINANCE_TRANSACTION_REJECTED",
    {
      entityType: "financial_transaction",
      entityId: id,
      metadata: { transactionId: id, transactionNumber: record.transactionNumber, statusTo: record.status },
    },
  );
  return toTransaction(record);
}

export async function approveTransaction(
  actor: AuthSession,
  id: string,
  input: { decision: "APPROVED" | "RETURNED" | "REJECTED"; notes?: string | null; expectedUpdatedAt: string },
  requestId: string | null,
) {
  requirePermission(actor, "finance.approve");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const current = await getTransactionRow(actor, id);
  if (current.status !== "VERIFIED") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya transaksi VERIFIED yang dapat di-approve.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);
  if (current.amount < BigInt(APPROVAL_THRESHOLD)) {
    throw new ApiError(422, "FIN_APPROVAL_NOT_REQUIRED", "Transaksi di bawah ambang tidak memerlukan approval.");
  }
  if (!hasRole(actor, "ketua_majelis")) {
    throw new ApiError(403, "FIN_APPROVER_NOT_AUTHORIZED", "Approver transaksi besar harus ketua majelis.");
  }
  if (current.createdBy === actor.user.id || current.verifiedBy === actor.user.id) {
    throw new ApiError(403, "FIN_SELF_APPROVAL", "Approver tidak boleh pembuat atau pemverifikasi.");
  }

  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.financialTransaction.update({
      where: { id },
      data:
        input.decision === "APPROVED"
          ? { status: "APPROVED", approvedAt: new Date(), approvedBy: actor.user.id }
          : { status: "DRAFT", lastReviewNote: input.notes ?? null },
      include: transactionListInclude,
    });
    await tx.transactionApproval.create({
      data: {
        subjectType: "TRANSACTION",
        transactionId: id,
        level: "APPROVAL",
        action: input.decision,
        actorId: actor.user.id,
        notes: input.notes ?? null,
      },
    });
    return updated;
  });
  await auditFinance(
    actor,
    requestId,
    input.decision === "APPROVED" ? "FINANCE_TRANSACTION_APPROVED" : input.decision === "RETURNED" ? "FINANCE_TRANSACTION_RETURNED" : "FINANCE_TRANSACTION_REJECTED",
    {
      entityType: "financial_transaction",
      entityId: id,
      metadata: { transactionId: id, transactionNumber: record.transactionNumber, statusTo: record.status },
    },
  );
  return toTransaction(record);
}

export async function postTransaction(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.post");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const current = await getTransactionRow(actor, id);
  if (current.status === "POSTED") {
    throw new ApiError(409, "FIN_ALREADY_POSTED", "Transaksi sudah diposting.");
  }
  const needsApproval = current.amount >= BigInt(APPROVAL_THRESHOLD);
  if (needsApproval && current.status !== "APPROVED") {
    if (current.status === "VERIFIED") {
      throw new ApiError(409, "FIN_APPROVAL_REQUIRED", "Transaksi besar harus di-approve sebelum posting.");
    }
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Transaksi belum siap diposting.");
  }
  if (!needsApproval && current.status !== "VERIFIED") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Transaksi belum siap diposting.");
  }
  assertStaleData(expectedUpdatedAt, current.updatedAt);
  await assertPeriodOpen(prisma, current.transactionDate);

  const record = await prisma.$transaction(async (tx) => {
    const account = await getAccountOrThrow(tx, current.accountId, { requireActive: true });
    const category = await getCategoryOrThrow(tx, current.categoryId, { requireActive: true });

    const isReversal = current.kind === "REVERSAL";
    const debitCoa = current.type === "INCOME" ? account.coaAccountId : category.coaAccountId;
    const creditCoa = current.type === "INCOME" ? category.coaAccountId : account.coaAccountId;
    const lines = isReversal
      ? [
          { coaAccountId: creditCoa, debit: current.amount, credit: BigInt(0), memo: "Reversal" },
          { coaAccountId: debitCoa, debit: BigInt(0), credit: current.amount, memo: "Reversal" },
        ]
      : [
          { coaAccountId: debitCoa, debit: current.amount, credit: BigInt(0), memo: category.name },
          { coaAccountId: creditCoa, debit: BigInt(0), credit: current.amount, memo: account.name },
        ];

    const cashIsCredited =
      (current.type === "EXPENSE" && !isReversal) || (isReversal && current.type === "INCOME");
    if (cashIsCredited) {
      await assertSufficientBalance(tx, current.accountId, current.amount);
    }

    let reversalOfJournalId: string | null = null;
    let sourceType: "TRANSACTION" | "REVERSAL" | "ADJUSTMENT" =
      current.kind === "ADJUSTMENT" ? "ADJUSTMENT" : "TRANSACTION";
    if (isReversal && current.correctionOfId) {
      const originalJournal = await tx.journal.findUnique({
        where: {
          sourceType_sourceId: { sourceType: "TRANSACTION", sourceId: current.correctionOfId },
        },
        select: { id: true },
      });
      if (!originalJournal) {
        throw new ApiError(409, "FIN_REVERSAL_NOT_ALLOWED", "Jurnal transaksi asli tidak ditemukan.");
      }
      reversalOfJournalId = originalJournal.id;
      sourceType = "REVERSAL";
    }

    await createJournal(tx, {
      sourceType,
      sourceId: id,
      journalDate: current.transactionDate,
      description: current.description,
      postedBy: actor.user.id,
      reversalOfJournalId,
      lines,
    });

    return tx.financialTransaction.update({
      where: { id },
      data: { status: "POSTED", postedAt: new Date(), postedBy: actor.user.id },
      include: transactionListInclude,
    });
  });

  await auditFinance(actor, requestId, current.kind === "REVERSAL" ? "FINANCE_REVERSAL_POSTED" : "FINANCE_TRANSACTION_POSTED", {
    entityType: "financial_transaction",
    entityId: id,
    metadata: { transactionId: id, transactionNumber: record.transactionNumber, statusTo: "POSTED" },
  });
  return getTransaction(actor, id);
}

export async function createReversal(
  actor: AuthSession,
  id: string,
  input: { transactionDate: string; description: string; notes?: string | null },
  requestId: string | null,
) {
  requirePermission(actor, "finance.create");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const original = await getTransactionRow(actor, id);
  if (original.status !== "POSTED") {
    throw new ApiError(409, "FIN_REVERSAL_NOT_ALLOWED", "Reversal hanya untuk transaksi POSTED.");
  }
  const existing = await prisma.financialTransaction.count({
    where: { correctionOfId: id, kind: "REVERSAL", deletedAt: null },
  });
  if (existing > 0) {
    throw new ApiError(409, "FIN_REVERSAL_EXISTS", "Reversal untuk transaksi ini sudah ada.");
  }
  assertNotFutureDate(input.transactionDate);
  await assertPeriodOpen(prisma, dateOnlyToUtc(input.transactionDate));

  const record = await prisma.$transaction(async (tx) => {
    const transactionNumber = await nextFinanceNumber(tx, "financial_transaction_number_seq", "TRX");
    return tx.financialTransaction.create({
      data: {
        transactionNumber,
        type: original.type,
        kind: "REVERSAL",
        accountId: original.accountId,
        categoryId: original.categoryId,
        transactionDate: dateOnlyToUtc(input.transactionDate),
        amount: original.amount,
        description: input.description,
        notes: input.notes ?? null,
        correctionOfId: id,
        status: "DRAFT",
        createdBy: actor.user.id,
      },
      include: transactionListInclude,
    });
  });
  await auditFinance(actor, requestId, "FINANCE_REVERSAL_CREATED", {
    entityType: "financial_transaction",
    entityId: record.id,
    metadata: {
      transactionId: record.id,
      transactionNumber: record.transactionNumber,
      correctionOfId: id,
      amount: Number(record.amount),
    },
  });
  return toTransaction(record);
}

export async function createAdjustment(
  actor: AuthSession,
  id: string,
  input: {
    type: "INCOME" | "EXPENSE";
    accountId: string;
    categoryId: string;
    transactionDate: string;
    amount: number;
    description: string;
    notes?: string | null;
  },
  requestId: string | null,
) {
  requirePermission(actor, "finance.create");
  await enforceFinanceRateLimit(actor, "transaction-mutation", 60, 60);
  const original = await getTransactionRow(actor, id);
  if (original.status !== "POSTED") {
    throw new ApiError(422, "FIN_CORRECTION_REFERENCE_REQUIRED", "Adjustment harus merujuk transaksi POSTED.");
  }
  const account = await getAccountOrThrow(prisma, input.accountId, { actor, requireActive: true });
  assertScopeForAccount(actor, account);
  await assertCategoryMatchesType(input.categoryId, input.type);
  assertNotFutureDate(input.transactionDate);
  await assertPeriodOpen(prisma, dateOnlyToUtc(input.transactionDate));

  const record = await prisma.$transaction(async (tx) => {
    const transactionNumber = await nextFinanceNumber(tx, "financial_transaction_number_seq", "TRX");
    return tx.financialTransaction.create({
      data: {
        transactionNumber,
        type: input.type,
        kind: "ADJUSTMENT",
        accountId: input.accountId,
        categoryId: input.categoryId,
        transactionDate: dateOnlyToUtc(input.transactionDate),
        amount: BigInt(input.amount),
        description: input.description,
        notes: input.notes ?? null,
        correctionOfId: id,
        status: "DRAFT",
        createdBy: actor.user.id,
      },
      include: transactionListInclude,
    });
  });
  await auditFinance(actor, requestId, "FINANCE_ADJUSTMENT_CREATED", {
    entityType: "financial_transaction",
    entityId: record.id,
    metadata: {
      transactionId: record.id,
      transactionNumber: record.transactionNumber,
      correctionOfId: id,
      amount: Number(record.amount),
    },
  });
  return toTransaction(record);
}
