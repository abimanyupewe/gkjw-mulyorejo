import type { Prisma } from "@/generated/prisma/client";

const userSummary = { id: true, fullName: true } satisfies Prisma.UserSelect;
const coaSummary = { id: true, code: true, name: true } satisfies Prisma.ChartOfAccountSelect;
const accountSummary = {
  id: true,
  code: true,
  name: true,
  ministryId: true,
} satisfies Prisma.FinancialAccountSelect;

export const accountListInclude = {
  ministry: { select: { id: true, code: true, name: true } },
  coaAccount: { select: coaSummary },
} satisfies Prisma.FinancialAccountInclude;

export type AccountListRecord = Prisma.FinancialAccountGetPayload<{
  include: typeof accountListInclude;
}>;

export const accountDetailInclude = accountListInclude;

export const coaListInclude = {
  children: {
    select: {
      id: true,
      code: true,
      name: true,
      accountType: true,
      normalBalance: true,
      isPostable: true,
      isActive: true,
      isSystem: true,
      parentId: true,
    },
    orderBy: { code: "asc" },
  },
} satisfies Prisma.ChartOfAccountInclude;

export const categoryListInclude = {
  coaAccount: { select: coaSummary },
} satisfies Prisma.TransactionCategoryInclude;

export type CategoryListRecord = Prisma.TransactionCategoryGetPayload<{
  include: typeof categoryListInclude;
}>;

export const transactionListInclude = {
  account: { select: accountSummary },
  category: { select: { id: true, code: true, name: true } },
  createdByUser: { select: userSummary },
  verifiedByUser: { select: userSummary },
  approvedByUser: { select: userSummary },
  postedByUser: { select: userSummary },
} satisfies Prisma.FinancialTransactionInclude;

export type TransactionListRecord = Prisma.FinancialTransactionGetPayload<{
  include: typeof transactionListInclude;
}>;

export const transactionDetailInclude = {
  ...transactionListInclude,
  account: { select: { ...accountSummary, ministry: { select: { id: true, code: true, name: true } } } },
  correctionOf: {
    select: { id: true, transactionNumber: true, type: true, amount: true, status: true },
  },
  importBatch: { select: { id: true, fileName: true } },
  approvals: {
    include: { actor: { select: userSummary } },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.FinancialTransactionInclude;

export type TransactionDetailRecord = Prisma.FinancialTransactionGetPayload<{
  include: typeof transactionDetailInclude;
}>;

export const transferListInclude = {
  fromAccount: { select: accountSummary },
  toAccount: { select: accountSummary },
  createdByUser: { select: userSummary },
  verifiedByUser: { select: userSummary },
  approvedByUser: { select: userSummary },
  postedByUser: { select: userSummary },
} satisfies Prisma.TransferInclude;

export type TransferListRecord = Prisma.TransferGetPayload<{
  include: typeof transferListInclude;
}>;

export const transferDetailInclude = {
  ...transferListInclude,
  approvals: {
    include: { actor: { select: userSummary } },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.TransferInclude;

export type TransferDetailRecord = Prisma.TransferGetPayload<{
  include: typeof transferDetailInclude;
}>;

export const journalListInclude = {
  lines: { select: { debit: true, credit: true } },
} satisfies Prisma.JournalInclude;

export const journalDetailInclude = {
  postedByUser: { select: userSummary },
  reversalOf: { select: { id: true, journalNumber: true } },
  lines: {
    include: { coaAccount: { select: coaSummary } },
    orderBy: { lineNo: "asc" as const },
  },
} satisfies Prisma.JournalInclude;

export type JournalDetailRecord = Prisma.JournalGetPayload<{
  include: typeof journalDetailInclude;
}>;

export const openingBalanceListInclude = {
  account: { select: accountSummary },
  period: { select: { id: true, periodYear: true, periodMonth: true, status: true } },
  createdByUser: { select: userSummary },
  verifiedByUser: { select: userSummary },
  postedByUser: { select: userSummary },
} satisfies Prisma.OpeningBalanceInclude;

export type OpeningBalanceListRecord = Prisma.OpeningBalanceGetPayload<{
  include: typeof openingBalanceListInclude;
}>;

export const openingBalanceDetailInclude = {
  ...openingBalanceListInclude,
  journal: { select: { id: true, journalNumber: true } },
} satisfies Prisma.OpeningBalanceInclude;

export type OpeningBalanceDetailRecord = Prisma.OpeningBalanceGetPayload<{
  include: typeof openingBalanceDetailInclude;
}>;
