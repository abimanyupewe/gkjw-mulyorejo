import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import type { TransferCreateInput, TransferUpdateInput } from "./schemas";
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
  getIdempotentResource,
  nextFinanceNumber,
  saveIdempotencyKey,
} from "./common";
import {
  transferDetailInclude,
  transferListInclude,
} from "./includes";
import { toTransfer, toTransferDetail } from "./serializers";
import { assertScopeForAccount, getFinanceScope, hasRole } from "./scope";

async function getTransferRow(actor: AuthSession, id: string) {
  if (!getFinanceScope(actor).all) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Bendahara komisi tidak memiliki akses transfer antarkas.");
  }
  const record = await prisma.transfer.findUnique({ where: { id } });
  if (!record) {
    throw new ApiError(404, "FIN_TRANSFER_NOT_FOUND", "Transfer tidak ditemukan.");
  }
  return record;
}

export async function listTransfers(
  actor: AuthSession,
  query: {
    status?: string[];
    accountId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    sort: string;
    order: "asc" | "desc";
    page: number;
    limit: number;
  },
) {
  requirePermission(actor, "finance.read");
  if (!getFinanceScope(actor).all) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Bendahara komisi tidak memiliki akses transfer antarkas.");
  }
  const pagination = getPagination(query);
  const where = {
    ...(query.status?.length ? { status: { in: query.status } } : {}),
    ...(query.accountId
      ? { OR: [{ fromAccountId: query.accountId }, { toAccountId: query.accountId }] }
      : {}),
    ...(query.dateFrom || query.dateTo
      ? {
          transferDate: {
            ...(query.dateFrom ? { gte: dateOnlyToUtc(query.dateFrom) } : {}),
            ...(query.dateTo ? { lte: dateOnlyToUtc(query.dateTo) } : {}),
          },
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { transferNumber: { contains: query.search, mode: "insensitive" as const } },
            { description: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [records, total] = await Promise.all([
    prisma.transfer.findMany({
      where,
      include: transferListInclude,
      orderBy: { [query.sort]: query.order },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.transfer.count({ where }),
  ]);
  return {
    data: records.map(toTransfer),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getTransfer(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.read");
  await getTransferRow(actor, id);
  const record = await prisma.transfer.findUniqueOrThrow({
    where: { id },
    include: transferDetailInclude,
  });
  return toTransferDetail(record);
}

export async function createTransfer(
  actor: AuthSession,
  input: TransferCreateInput,
  requestId: string | null,
  idempotency?: { key: string; requestHash: string },
) {
  requirePermission(actor, "finance.transfer");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  if (idempotency) {
    const existingId = await getIdempotentResource(prisma, {
      actorId: actor.user.id,
      key: idempotency.key,
      operation: "transfer.create",
      requestHash: idempotency.requestHash,
    });
    if (existingId) {
      const existing = await prisma.transfer.findUnique({
        where: { id: existingId },
        include: transferListInclude,
      });
      if (existing) return toTransfer(existing);
      await prisma.financeIdempotencyKey.deleteMany({ where: { resourceId: existingId } });
    }
  }
  if (!getFinanceScope(actor).all) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Hanya bendahara umum yang dapat membuat transfer.");
  }
  if (input.fromAccountId === input.toAccountId) {
    throw new ApiError(422, "FIN_TRANSFER_SAME_ACCOUNT", "Akun sumber dan tujuan harus berbeda.");
  }
  const from = await getAccountOrThrow(prisma, input.fromAccountId, { actor, requireActive: true });
  const to = await getAccountOrThrow(prisma, input.toAccountId, { actor, requireActive: true });
  assertScopeForAccount(actor, from);
  assertScopeForAccount(actor, to);
  assertNotFutureDate(input.transferDate);
  await assertPeriodOpen(prisma, dateOnlyToUtc(input.transferDate));
  await assertSufficientBalance(prisma, input.fromAccountId, BigInt(input.amount));

  const record = await prisma.$transaction(async (tx) => {
    const transferNumber = await nextFinanceNumber(tx, "financial_transfer_number_seq", "TRF");
    const created = await tx.transfer.create({
      data: {
        transferNumber,
        fromAccountId: input.fromAccountId,
        toAccountId: input.toAccountId,
        transferDate: dateOnlyToUtc(input.transferDate),
        amount: BigInt(input.amount),
        description: input.description,
        status: "DRAFT",
        createdBy: actor.user.id,
      },
      include: transferListInclude,
    });
    if (idempotency) {
      await saveIdempotencyKey(tx, {
        actorId: actor.user.id,
        key: idempotency.key,
        operation: "transfer.create",
        requestHash: idempotency.requestHash,
        resourceId: created.id,
      });
    }
    return created;
  });
  await auditFinance(actor, requestId, "FINANCE_TRANSFER_CREATED", {
    entityType: "transfer",
    entityId: record.id,
    metadata: {
      transferId: record.id,
      transferNumber: record.transferNumber,
      fromAccountId: record.fromAccountId,
      toAccountId: record.toAccountId,
      amount: Number(record.amount),
    },
  });
  return toTransfer(record);
}

export async function updateTransfer(
  actor: AuthSession,
  id: string,
  input: TransferUpdateInput,
  requestId: string | null,
) {
  requirePermission(actor, "finance.transfer");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  const current = await getTransferRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_TRANSFER_LOCKED", "Hanya transfer DRAFT yang dapat diubah.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);
  const fromId = input.fromAccountId ?? current.fromAccountId;
  const toId = input.toAccountId ?? current.toAccountId;
  if (fromId === toId) {
    throw new ApiError(422, "FIN_TRANSFER_SAME_ACCOUNT", "Akun sumber dan tujuan harus berbeda.");
  }
  const from = await getAccountOrThrow(prisma, fromId, { actor, requireActive: true });
  const to = await getAccountOrThrow(prisma, toId, { actor, requireActive: true });
  assertScopeForAccount(actor, from);
  assertScopeForAccount(actor, to);
  const date = input.transferDate ?? current.transferDate.toISOString().slice(0, 10);
  assertNotFutureDate(date);
  await assertPeriodOpen(prisma, dateOnlyToUtc(date));
  await assertSufficientBalance(prisma, fromId, BigInt(input.amount ?? current.amount));

  const record = await prisma.transfer.update({
    where: { id },
    data: {
      fromAccountId: input.fromAccountId,
      toAccountId: input.toAccountId,
      transferDate: input.transferDate ? dateOnlyToUtc(input.transferDate) : undefined,
      amount: input.amount === undefined ? undefined : BigInt(input.amount),
      description: input.description,
    },
    include: transferListInclude,
  });
  await auditFinance(actor, requestId, "FINANCE_TRANSFER_UPDATED", {
    entityType: "transfer",
    entityId: id,
    metadata: { transferId: id, transferNumber: record.transferNumber },
  });
  return toTransfer(record);
}

export async function deleteTransfer(
  actor: AuthSession,
  id: string,
  requestId: string | null,
): Promise<void> {
  requirePermission(actor, "finance.transfer");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  const current = await getTransferRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_TRANSFER_LOCKED", "Hanya transfer DRAFT yang dapat dihapus.");
  }
  await prisma.transfer.delete({ where: { id } });
  await auditFinance(actor, requestId, "FINANCE_TRANSFER_DELETED", {
    entityType: "transfer",
    entityId: id,
    metadata: { transferId: id, transferNumber: current.transferNumber, amount: Number(current.amount) },
  });
}

export async function submitTransfer(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.transfer");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  const current = await getTransferRow(actor, id);
  if (current.status !== "DRAFT") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya transfer DRAFT yang dapat diajukan.");
  }
  assertStaleData(expectedUpdatedAt, current.updatedAt);
  await assertPeriodOpen(prisma, current.transferDate);
  const record = await prisma.transfer.update({
    where: { id },
    data: { status: "SUBMITTED", submittedAt: new Date() },
    include: transferListInclude,
  });
  await auditFinance(actor, requestId, "FINANCE_TRANSFER_SUBMITTED", {
    entityType: "transfer",
    entityId: id,
    metadata: { transferId: id, transferNumber: record.transferNumber, statusTo: "SUBMITTED" },
  });
  return toTransfer(record);
}

export async function verifyTransfer(
  actor: AuthSession,
  id: string,
  input: { decision: "VERIFIED" | "RETURNED" | "REJECTED"; notes?: string | null; expectedUpdatedAt: string },
  requestId: string | null,
) {
  requirePermission(actor, "finance.verify");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  const current = await getTransferRow(actor, id);
  if (current.status !== "SUBMITTED") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya transfer SUBMITTED yang dapat diverifikasi.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);
  if (current.createdBy === actor.user.id) {
    throw new ApiError(403, "FIN_SELF_VERIFICATION", "Pembuat transfer tidak boleh memverifikasi.");
  }
  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.transfer.update({
      where: { id },
      data:
        input.decision === "VERIFIED"
          ? { status: "VERIFIED", verifiedAt: new Date(), verifiedBy: actor.user.id }
          : { status: "DRAFT", lastReviewNote: input.notes ?? null },
      include: transferListInclude,
    });
    await tx.transactionApproval.create({
      data: {
        subjectType: "TRANSFER",
        transferId: id,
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
    input.decision === "VERIFIED" ? "FINANCE_TRANSFER_VERIFIED" : input.decision === "RETURNED" ? "FINANCE_TRANSFER_RETURNED" : "FINANCE_TRANSFER_REJECTED",
    {
      entityType: "transfer",
      entityId: id,
      metadata: { transferId: id, transferNumber: record.transferNumber, statusTo: record.status },
    },
  );
  return toTransfer(record);
}

export async function approveTransfer(
  actor: AuthSession,
  id: string,
  input: { decision: "APPROVED" | "RETURNED" | "REJECTED"; notes?: string | null; expectedUpdatedAt: string },
  requestId: string | null,
) {
  requirePermission(actor, "finance.approve");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  const current = await getTransferRow(actor, id);
  if (current.status !== "VERIFIED") {
    throw new ApiError(409, "FIN_INVALID_TRANSITION", "Hanya transfer VERIFIED yang dapat di-approve.");
  }
  assertStaleData(input.expectedUpdatedAt, current.updatedAt);
  if (!hasRole(actor, "ketua_majelis") && !hasRole(actor, "admin_gereja")) {
    throw new ApiError(403, "FIN_APPROVER_NOT_AUTHORIZED", "Approver transfer harus ketua majelis atau admin gereja.");
  }
  if (current.createdBy === actor.user.id || current.verifiedBy === actor.user.id) {
    throw new ApiError(403, "FIN_SELF_APPROVAL", "Approver tidak boleh pembuat atau pemverifikasi.");
  }
  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.transfer.update({
      where: { id },
      data:
        input.decision === "APPROVED"
          ? { status: "APPROVED", approvedAt: new Date(), approvedBy: actor.user.id }
          : { status: "DRAFT", lastReviewNote: input.notes ?? null },
      include: transferListInclude,
    });
    await tx.transactionApproval.create({
      data: {
        subjectType: "TRANSFER",
        transferId: id,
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
    input.decision === "APPROVED" ? "FINANCE_TRANSFER_APPROVED" : input.decision === "RETURNED" ? "FINANCE_TRANSFER_RETURNED" : "FINANCE_TRANSFER_REJECTED",
    {
      entityType: "transfer",
      entityId: id,
      metadata: { transferId: id, transferNumber: record.transferNumber, statusTo: record.status },
    },
  );
  return toTransfer(record);
}

export async function postTransfer(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.post");
  await enforceFinanceRateLimit(actor, "transfer-mutation", 60, 60);
  const current = await getTransferRow(actor, id);
  if (current.status === "POSTED") {
    throw new ApiError(409, "FIN_ALREADY_POSTED", "Transfer sudah diposting.");
  }
  if (current.status !== "APPROVED") {
    throw new ApiError(409, "FIN_APPROVAL_REQUIRED", "Transfer harus di-approve sebelum posting.");
  }
  assertStaleData(expectedUpdatedAt, current.updatedAt);
  await assertPeriodOpen(prisma, current.transferDate);

  const record = await prisma.$transaction(async (tx) => {
    const from = await getAccountOrThrow(tx, current.fromAccountId, { requireActive: true });
    const to = await getAccountOrThrow(tx, current.toAccountId, { requireActive: true });
    await assertSufficientBalance(tx, current.fromAccountId, current.amount);
    await createJournal(tx, {
      sourceType: "TRANSFER",
      sourceId: id,
      journalDate: current.transferDate,
      description: current.description,
      postedBy: actor.user.id,
      lines: [
        { coaAccountId: to.coaAccountId, debit: current.amount, credit: BigInt(0), memo: to.name },
        { coaAccountId: from.coaAccountId, debit: BigInt(0), credit: current.amount, memo: from.name },
      ],
    });
    return tx.transfer.update({
      where: { id },
      data: { status: "POSTED", postedAt: new Date(), postedBy: actor.user.id },
      include: transferListInclude,
    });
  });
  await auditFinance(actor, requestId, "FINANCE_TRANSFER_POSTED", {
    entityType: "transfer",
    entityId: id,
    metadata: { transferId: id, transferNumber: record.transferNumber, statusTo: "POSTED" },
  });
  return getTransfer(actor, id);
}
