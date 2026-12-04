import type {
  AccountListRecord,
  CategoryListRecord,
  JournalDetailRecord,
  OpeningBalanceDetailRecord,
  OpeningBalanceListRecord,
  TransferDetailRecord,
  TransferListRecord,
  TransactionDetailRecord,
  TransactionListRecord,
} from "./includes";

export function money(value: bigint | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === "bigint" ? Number(value) : value;
}

export function iso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

export function maskBankAccount(value: string | null): string | null {
  if (!value) return null;
  return `••••${value.slice(-4)}`;
}

function user(value: { id: string; fullName: string } | null | undefined) {
  return value ? { id: value.id, fullName: value.fullName } : null;
}

export function toFinancialAccount(
  record: AccountListRecord,
  options: { balance?: bigint | number; includeFullBank?: boolean } = {},
) {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    ministry: record.ministry
      ? { id: record.ministry.id, code: record.ministry.code, name: record.ministry.name }
      : null,
    type: record.type,
    coaAccount: {
      id: record.coaAccount.id,
      code: record.coaAccount.code,
      name: record.coaAccount.name,
    },
    bankName: record.bankName,
    bankAccountNumberMasked: maskBankAccount(record.bankAccountNumber),
    bankAccountNumber: options.includeFullBank ? record.bankAccountNumber : undefined,
    isActive: record.isActive,
    balance: money(options.balance ?? 0),
    updatedAt: record.updatedAt.toISOString(),
  };
}

type CoaNode = {
  id: string;
  code: string;
  name: string;
  accountType: string;
  normalBalance: string;
  parentId: string | null;
  isPostable: boolean;
  isActive: boolean;
  isSystem: boolean;
  children: CoaNode[];
};

export function toCoa(record: {
  id: string;
  code: string;
  name: string;
  accountType: string;
  normalBalance: string;
  parentId: string | null;
  isPostable: boolean;
  isActive: boolean;
  isSystem: boolean;
  children?: Array<{
    id: string;
    code: string;
    name: string;
    accountType: string;
    normalBalance: string;
    parentId: string | null;
    isPostable: boolean;
    isActive: boolean;
    isSystem: boolean;
    children?: unknown[];
  }>;
}): CoaNode {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    accountType: record.accountType,
    normalBalance: record.normalBalance,
    parentId: record.parentId,
    isPostable: record.isPostable,
    isActive: record.isActive,
    isSystem: record.isSystem,
    children: (record.children ?? []).map((child) => toCoa(child as never)),
  };
}

export function toCategory(record: CategoryListRecord) {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    type: record.type,
    coaAccount: {
      id: record.coaAccount.id,
      code: record.coaAccount.code,
      name: record.coaAccount.name,
    },
    isActive: record.isActive,
    sortOrder: record.sortOrder,
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toTransaction(record: TransactionListRecord) {
  return {
    id: record.id,
    transactionNumber: record.transactionNumber,
    type: record.type,
    kind: record.kind,
    status: record.status,
    transactionDate: record.transactionDate.toISOString().slice(0, 10),
    amount: money(record.amount),
    description: record.description,
    externalReference: record.externalReference,
    notes: record.notes,
    account: {
      id: record.account.id,
      code: record.account.code,
      name: record.account.name,
    },
    category: {
      id: record.category.id,
      code: record.category.code,
      name: record.category.name,
    },
    correctionOfId: record.correctionOfId,
    importBatchId: record.importBatchId,
    lastReviewNote: record.lastReviewNote,
    submittedAt: iso(record.submittedAt),
    verifiedAt: iso(record.verifiedAt),
    verifiedBy: user(record.verifiedByUser),
    approvedAt: iso(record.approvedAt),
    approvedBy: user(record.approvedByUser),
    postedAt: iso(record.postedAt),
    postedBy: user(record.postedByUser),
    createdBy: user(record.createdByUser),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toTransactionDetail(record: TransactionDetailRecord) {
  return {
    ...toTransaction(record),
    account: {
      id: record.account.id,
      code: record.account.code,
      name: record.account.name,
      ministry: record.account.ministry,
    },
    correctionOf: record.correctionOf
      ? {
          id: record.correctionOf.id,
          transactionNumber: record.correctionOf.transactionNumber,
          type: record.correctionOf.type,
          amount: money(record.correctionOf.amount),
          status: record.correctionOf.status,
        }
      : null,
    importBatch: record.importBatch,
    approvals: record.approvals.map((approval) => ({
      id: approval.id,
      level: approval.level,
      action: approval.action,
      actor: user(approval.actor),
      notes: approval.notes,
      createdAt: approval.createdAt.toISOString(),
    })),
  };
}

export function toTransfer(record: TransferListRecord) {
  return {
    id: record.id,
    transferNumber: record.transferNumber,
    fromAccount: {
      id: record.fromAccount.id,
      code: record.fromAccount.code,
      name: record.fromAccount.name,
    },
    toAccount: {
      id: record.toAccount.id,
      code: record.toAccount.code,
      name: record.toAccount.name,
    },
    transferDate: record.transferDate.toISOString().slice(0, 10),
    amount: money(record.amount),
    description: record.description,
    status: record.status,
    lastReviewNote: record.lastReviewNote,
    submittedAt: iso(record.submittedAt),
    verifiedAt: iso(record.verifiedAt),
    verifiedBy: user(record.verifiedByUser),
    approvedAt: iso(record.approvedAt),
    approvedBy: user(record.approvedByUser),
    postedAt: iso(record.postedAt),
    postedBy: user(record.postedByUser),
    createdBy: user(record.createdByUser),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toTransferDetail(record: TransferDetailRecord) {
  return {
    ...toTransfer(record),
    approvals: record.approvals.map((approval) => ({
      id: approval.id,
      level: approval.level,
      action: approval.action,
      actor: user(approval.actor),
      notes: approval.notes,
      createdAt: approval.createdAt.toISOString(),
    })),
  };
}

export function toJournalSummary(record: {
  id: string;
  journalNumber: string;
  journalDate: Date;
  sourceType: string;
  sourceId: string;
  description: string;
  postedAt: Date;
  lines: Array<{ debit: bigint; credit: bigint }>;
}) {
  const debit = record.lines.reduce((total, line) => total + line.debit, BigInt(0));
  const credit = record.lines.reduce((total, line) => total + line.credit, BigInt(0));

  return {
    id: record.id,
    journalNumber: record.journalNumber,
    journalDate: record.journalDate.toISOString().slice(0, 10),
    sourceType: record.sourceType,
    sourceId: record.sourceId,
    description: record.description,
    totalDebit: money(debit),
    totalCredit: money(credit),
    postedAt: record.postedAt.toISOString(),
  };
}

export function toJournalDetail(record: JournalDetailRecord) {
  return {
    id: record.id,
    journalNumber: record.journalNumber,
    journalDate: record.journalDate.toISOString().slice(0, 10),
    sourceType: record.sourceType,
    sourceId: record.sourceId,
    description: record.description,
    reversalOfJournalId: record.reversalOfJournalId,
    reversalOf: record.reversalOf,
    postedBy: user(record.postedByUser),
    postedAt: record.postedAt.toISOString(),
    lines: record.lines.map((line) => ({
      lineNo: line.lineNo,
      coaAccount: {
        id: line.coaAccount.id,
        code: line.coaAccount.code,
        name: line.coaAccount.name,
      },
      debit: money(line.debit),
      credit: money(line.credit),
      memo: line.memo,
    })),
  };
}

export function toOpeningBalance(record: OpeningBalanceListRecord) {
  return {
    id: record.id,
    account: {
      id: record.account.id,
      code: record.account.code,
      name: record.account.name,
    },
    period: {
      id: record.period.id,
      periodYear: record.period.periodYear,
      periodMonth: record.period.periodMonth,
      status: record.period.status,
    },
    amount: money(record.amount),
    status: record.status,
    notes: record.notes,
    verifiedAt: iso(record.verifiedAt),
    verifiedBy: user(record.verifiedByUser),
    postedAt: iso(record.postedAt),
    postedBy: user(record.postedByUser),
    createdBy: user(record.createdByUser),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toOpeningBalanceDetail(record: OpeningBalanceDetailRecord) {
  return {
    ...toOpeningBalance(record),
    journal: record.journal,
  };
}
