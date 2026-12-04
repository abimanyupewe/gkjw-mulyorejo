import { z } from "zod";

export const FINANCE_ACCOUNT_TYPES = ["CASH", "BANK"] as const;
export const FINANCE_COA_TYPES = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "REVENUE",
  "EXPENSE",
] as const;
export const FINANCE_NORMAL_BALANCES = ["DEBIT", "CREDIT"] as const;
export const FINANCE_CATEGORY_TYPES = ["INCOME", "EXPENSE"] as const;
export const FINANCE_TRANSACTION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "VERIFIED",
  "APPROVED",
  "POSTED",
] as const;
export const FINANCE_TRANSFER_STATUSES = FINANCE_TRANSACTION_STATUSES;
export const FINANCE_KINDS = ["NORMAL", "REVERSAL", "ADJUSTMENT"] as const;
export const FINANCE_PERIOD_STATUSES = ["OPEN", "CLOSED", "REOPENED"] as const;
export const FINANCE_IMPORT_STATUSES = [
  "PREVIEWED",
  "COMMITTED",
  "EXPIRED",
  "FAILED",
] as const;

export const APPROVAL_THRESHOLD = 5_000_000;

const uuidSchema = z.string().uuid("ID tidak valid.");
const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD.");
const expectedUpdatedAtSchema = z
  .string()
  .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." });
const moneySchema = z.coerce
  .number()
  .int("Nominal harus bilangan bulat rupiah.")
  .min(0, "Nominal tidak boleh negatif.")
  .max(999_999_999_999, "Nominal melebihi batas.");
const positiveMoneySchema = moneySchema.min(1, "Nominal minimal Rp 1.");
const codeSchema = (max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi.`)
    .max(max, `${label} maksimal ${max} karakter.`)
    .regex(
      /^[A-Za-z0-9._-]+$/,
      `${label} hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung.`,
    );
const nameSchema = (max: number, label: string) =>
  z.string().trim().min(2, `${label} 2–${max} karakter.`).max(max, `${label} 2–${max} karakter.`);
const optionalText = (max: number, label: string) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(max, `${label} maksimal ${max} karakter.`).nullable().optional(),
  );
const optionalUuid = z.preprocess(
  (value) => (value === "" ? null : value),
  uuidSchema.nullable().optional(),
);

function listQuery<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((value) => {
    if (typeof value !== "string") return value;
    const items = value.split(",").map((item) => item.trim()).filter(Boolean);
    return items.length ? items : undefined;
  }, z.array(schema).optional());
}

const booleanQuery = z.preprocess((value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean().optional());

const paginationShape = {
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
};

export const financialAccountListQuerySchema = z
  .object({
    ministryId: uuidSchema.optional(),
    type: listQuery(z.enum(FINANCE_ACCOUNT_TYPES)),
    isActive: booleanQuery,
    search: z.string().trim().max(100).optional(),
    ...paginationShape,
    sort: z.enum(["code", "name", "balance", "createdAt"]).optional().default("code"),
    order: z.enum(["asc", "desc"]).optional().default("asc"),
  })
  .strict();

export const financialAccountCreateSchema = z
  .object({
    code: codeSchema(20, "Kode akun"),
    name: nameSchema(100, "Nama akun"),
    ministryId: optionalUuid,
    coaAccountId: uuidSchema,
    type: z.enum(FINANCE_ACCOUNT_TYPES),
    bankName: optionalText(100, "Nama bank"),
    bankAccountNumber: optionalText(30, "Nomor rekening"),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const financialAccountUpdateSchema = z
  .object({
    name: nameSchema(100, "Nama akun").optional(),
    ministryId: optionalUuid,
    coaAccountId: uuidSchema.optional(),
    type: z.enum(FINANCE_ACCOUNT_TYPES).optional(),
    bankName: optionalText(100, "Nama bank"),
    bankAccountNumber: optionalText(30, "Nomor rekening"),
    isActive: z.boolean().optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const coaListQuerySchema = z
  .object({
    accountType: z.enum(FINANCE_COA_TYPES).optional(),
    isActive: booleanQuery,
    search: z.string().trim().max(100).optional(),
    tree: booleanQuery.default(true),
    ...paginationShape,
  })
  .strict();

export const coaCreateSchema = z
  .object({
    code: codeSchema(20, "Kode COA"),
    name: nameSchema(100, "Nama COA"),
    accountType: z.enum(FINANCE_COA_TYPES),
    normalBalance: z.enum(FINANCE_NORMAL_BALANCES),
    parentId: optionalUuid,
    isPostable: z.boolean().optional().default(true),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const coaUpdateSchema = z
  .object({
    code: codeSchema(20, "Kode COA").optional(),
    name: nameSchema(100, "Nama COA").optional(),
    accountType: z.enum(FINANCE_COA_TYPES).optional(),
    normalBalance: z.enum(FINANCE_NORMAL_BALANCES).optional(),
    parentId: optionalUuid,
    isPostable: z.boolean().optional(),
    isActive: z.boolean().optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).some((key) => key !== "expectedUpdatedAt"), {
    message: "Tidak ada data yang diubah.",
    path: ["_root"],
  });

export const categoryListQuerySchema = z
  .object({
    type: z.enum(FINANCE_CATEGORY_TYPES).optional(),
    isActive: booleanQuery,
    search: z.string().trim().max(100).optional(),
    ...paginationShape,
    sort: z.enum(["sortOrder", "name", "code"]).optional().default("sortOrder"),
    order: z.enum(["asc", "desc"]).optional().default("asc"),
  })
  .strict();

export const categoryCreateSchema = z
  .object({
    code: codeSchema(30, "Kode kategori"),
    name: nameSchema(100, "Nama kategori"),
    type: z.enum(FINANCE_CATEGORY_TYPES),
    coaAccountId: uuidSchema,
    isActive: z.boolean().optional().default(true),
    sortOrder: z.number().int().min(0).max(999).optional().default(0),
  })
  .strict();

export const categoryUpdateSchema = z
  .object({
    name: nameSchema(100, "Nama kategori").optional(),
    type: z.enum(FINANCE_CATEGORY_TYPES).optional(),
    coaAccountId: uuidSchema.optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const transactionListQuerySchema = z
  .object({
    status: listQuery(z.enum(FINANCE_TRANSACTION_STATUSES)),
    type: z.enum(FINANCE_CATEGORY_TYPES).optional(),
    kind: z.enum(FINANCE_KINDS).optional(),
    accountId: uuidSchema.optional(),
    categoryId: uuidSchema.optional(),
    dateFrom: dateOnlySchema.optional(),
    dateTo: dateOnlySchema.optional(),
    search: z.string().trim().max(100).optional(),
    ...paginationShape,
    sort: z
      .enum(["transactionDate", "amount", "transactionNumber", "createdAt"])
      .optional()
      .default("transactionDate"),
    order: z.enum(["asc", "desc"]).optional().default("desc"),
  })
  .strict();

export const transactionCreateSchema = z
  .object({
    type: z.enum(FINANCE_CATEGORY_TYPES),
    accountId: uuidSchema,
    categoryId: uuidSchema,
    transactionDate: dateOnlySchema,
    amount: positiveMoneySchema,
    description: z.string().trim().min(5).max(500),
    externalReference: optionalText(100, "Referensi eksternal"),
    notes: optionalText(500, "Catatan"),
  })
  .strict();

export const transactionUpdateSchema = z
  .object({
    type: z.enum(FINANCE_CATEGORY_TYPES).optional(),
    accountId: uuidSchema.optional(),
    categoryId: uuidSchema.optional(),
    transactionDate: dateOnlySchema.optional(),
    amount: positiveMoneySchema.optional(),
    description: z.string().trim().min(5).max(500).optional(),
    externalReference: optionalText(100, "Referensi eksternal"),
    notes: optionalText(500, "Catatan"),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const expectedVersionSchema = z
  .object({ expectedUpdatedAt: expectedUpdatedAtSchema })
  .strict();

const reviewSchema = z
  .object({
    decision: z.enum(["VERIFIED", "RETURNED", "REJECTED"]),
    notes: optionalText(300, "Catatan"),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine((value) => value.decision === "VERIFIED" || (value.notes?.length ?? 0) >= 10, {
    message: "Catatan 10–300 karakter wajib untuk return/reject.",
    path: ["notes"],
  });

export const transactionVerifySchema = reviewSchema;
export const transferVerifySchema = reviewSchema;

export const transactionApproveSchema = z
  .object({
    decision: z.enum(["APPROVED", "RETURNED", "REJECTED"]),
    notes: optionalText(300, "Catatan"),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine((value) => value.decision === "APPROVED" || (value.notes?.length ?? 0) >= 10, {
    message: "Catatan 10–300 karakter wajib untuk return/reject.",
    path: ["notes"],
  });

export const transferApproveSchema = transactionApproveSchema;

export const reversalCreateSchema = z
  .object({
    transactionDate: dateOnlySchema,
    description: z.string().trim().min(5).max(500),
    notes: optionalText(500, "Catatan"),
  })
  .strict();

export const adjustmentCreateSchema = z
  .object({
    type: z.enum(FINANCE_CATEGORY_TYPES),
    accountId: uuidSchema,
    categoryId: uuidSchema,
    transactionDate: dateOnlySchema,
    amount: positiveMoneySchema,
    description: z.string().trim().min(5).max(500),
    notes: optionalText(500, "Catatan"),
  })
  .strict();

export const transferListQuerySchema = z
  .object({
    status: listQuery(z.enum(FINANCE_TRANSFER_STATUSES)),
    accountId: uuidSchema.optional(),
    dateFrom: dateOnlySchema.optional(),
    dateTo: dateOnlySchema.optional(),
    search: z.string().trim().max(100).optional(),
    ...paginationShape,
    sort: z.enum(["transferDate", "amount", "transferNumber", "createdAt"]).optional().default("transferDate"),
    order: z.enum(["asc", "desc"]).optional().default("desc"),
  })
  .strict();

export const transferCreateSchema = z
  .object({
    fromAccountId: uuidSchema,
    toAccountId: uuidSchema,
    transferDate: dateOnlySchema,
    amount: positiveMoneySchema,
    description: z.string().trim().min(5).max(500),
  })
  .strict();

export const transferUpdateSchema = z
  .object({
    fromAccountId: uuidSchema.optional(),
    toAccountId: uuidSchema.optional(),
    transferDate: dateOnlySchema.optional(),
    amount: positiveMoneySchema.optional(),
    description: z.string().trim().min(5).max(500).optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const journalListQuerySchema = z
  .object({
    dateFrom: dateOnlySchema.optional(),
    dateTo: dateOnlySchema.optional(),
    sourceType: z.enum(["TRANSACTION", "TRANSFER", "OPENING_BALANCE", "REVERSAL", "ADJUSTMENT"]).optional(),
    accountId: uuidSchema.optional(),
    search: z.string().trim().max(100).optional(),
    ...paginationShape,
  })
  .strict();

export const openingBalanceListQuerySchema = z
  .object({
    accountId: uuidSchema.optional(),
    periodId: uuidSchema.optional(),
    status: z.enum(["DRAFT", "VERIFIED", "POSTED"]).optional(),
    ...paginationShape,
  })
  .strict();

export const openingBalanceCreateSchema = z
  .object({
    accountId: uuidSchema,
    periodId: uuidSchema,
    amount: moneySchema,
    notes: optionalText(500, "Catatan"),
  })
  .strict();

export const openingBalanceUpdateSchema = z
  .object({
    amount: moneySchema.optional(),
    notes: optionalText(500, "Catatan"),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const periodListQuerySchema = z
  .object({
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    status: z.enum(FINANCE_PERIOD_STATUSES).optional(),
    ...paginationShape,
  })
  .strict();

export const periodCloseSchema = z
  .object({ expectedUpdatedAt: expectedUpdatedAtSchema })
  .strict();

export const periodReopenSchema = z
  .object({
    reason: z.string().trim().min(20, "Alasan reopen minimal 20 karakter.").max(1000),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const importCommitSchema = z
  .object({ expectedUpdatedAt: expectedUpdatedAtSchema })
  .strict();

const reportBase = z
  .object({
    dateFrom: dateOnlySchema,
    dateTo: dateOnlySchema,
    accountId: uuidSchema.optional(),
    ministryId: uuidSchema.optional(),
    categoryId: uuidSchema.optional(),
  })
  .strict();

export const reportSummaryQuerySchema = reportBase;
export const reportByAccountQuerySchema = reportBase;
export const reportByCategoryQuerySchema = reportBase;
export const reportConsolidatedQuerySchema = reportBase;
export const reportBalancesQuerySchema = reportBase;

export const reportExportQuerySchema = reportBase.extend({
  report: z.enum(["summary", "by-account", "by-category", "consolidated", "balances"]),
  format: z.enum(["csv", "xlsx"]),
});

export type FinancialAccountListQuery = z.infer<typeof financialAccountListQuerySchema>;
export type FinancialAccountCreateInput = z.infer<typeof financialAccountCreateSchema>;
export type FinancialAccountUpdateInput = z.infer<typeof financialAccountUpdateSchema>;
export type CoaCreateInput = z.infer<typeof coaCreateSchema>;
export type CoaUpdateInput = z.infer<typeof coaUpdateSchema>;
export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type TransactionCreateInput = z.infer<typeof transactionCreateSchema>;
export type TransactionUpdateInput = z.infer<typeof transactionUpdateSchema>;
export type TransactionListQuery = z.infer<typeof transactionListQuerySchema>;
export type TransferCreateInput = z.infer<typeof transferCreateSchema>;
export type TransferUpdateInput = z.infer<typeof transferUpdateSchema>;
export type OpeningBalanceCreateInput = z.infer<typeof openingBalanceCreateSchema>;
export type OpeningBalanceUpdateInput = z.infer<typeof openingBalanceUpdateSchema>;
export type ReportQuery = z.infer<typeof reportSummaryQuerySchema>;
