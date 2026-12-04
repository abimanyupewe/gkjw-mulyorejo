import ExcelJS from "exceljs";
import { ApiError } from "@/lib/api/errors";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import { assertPeriodOpen, assertStaleData, auditFinance, dateOnlyToUtc, enforceFinanceRateLimit, isUniqueViolation, nextFinanceNumber, todayWibDate } from "./common";
import { assertScopeForAccount } from "./scope";

type ImportError = { code: string; message: string };

type PreviewRow = {
  row: number;
  transactionDate: string | null;
  accountCode: string | null;
  categoryCode: string | null;
  type: string | null;
  amount: number | null;
  description: string | null;
  externalReference: string | null;
  accountId: string | null;
  categoryId: string | null;
  valid: boolean;
  errors: ImportError[];
};

type PreviewPayload = {
  rows: PreviewRow[];
  headers: string[];
};

const REQUIRED_HEADERS = [
  "transactionDate",
  "accountCode",
  "categoryCode",
  "type",
  "amount",
  "description",
];

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

const HEADER_ALIASES: Record<string, string> = {
  transactiondate: "transactionDate",
  tanggal: "transactionDate",
  date: "transactionDate",
  accountcode: "accountCode",
  kodeakun: "accountCode",
  categorycode: "categoryCode",
  kodekategori: "categoryCode",
  type: "type",
  tipe: "type",
  amount: "amount",
  nominal: "amount",
  description: "description",
  deskripsi: "description",
  externalreference: "externalReference",
  referensi: "externalReference",
};

function extractRowsFromCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const records: string[][] = [];
  let current: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      current.push(field);
      field = "";
    } else if (char === "\n") {
      current.push(field);
      records.push(current);
      current = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  current.push(field);
  if (current.some((value) => value.trim() !== "")) records.push(current);

  const [headerRow = [], ...dataRows] = records;
  const headers = headerRow.map((header) => HEADER_ALIASES[normalizeHeader(header)] ?? header.trim());
  const rows = dataRows
    .filter((row) => row.some((value) => value.trim() !== ""))
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""])));
  return { headers, rows };
}

async function extractRowsFromXlsx(buffer: Buffer): Promise<{ headers: string[]; rows: Record<string, unknown>[] }> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as never);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new ApiError(422, "FIN_IMPORT_HEADER_INVALID", "Spreadsheet tidak memiliki worksheet.");
  }
  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell((cell, colNumber) => {
    const raw = String(cell.value ?? "").trim();
    headers[colNumber] = HEADER_ALIASES[normalizeHeader(raw)] ?? raw;
  });
  const rows: Record<string, unknown>[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const record: Record<string, unknown> = {};
    for (let col = 1; col < headers.length; col += 1) {
      const header = headers[col];
      if (!header) continue;
      record[header] = row.getCell(col).value;
    }
    if (Object.values(record).some((value) => value !== null && value !== undefined && String(value).trim() !== "")) {
      rows.push(record);
    }
  });
  return { headers: headers.filter(Boolean), rows };
}

function normalizeDate(value: unknown): string | null {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value ?? "").trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const local = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (local) {
    return `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}`;
  }
  return null;
}

function normalizeAmount(value: unknown): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null;
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) ? amount : null;
}

export async function previewImport(
  actor: AuthSession,
  file: File,
  requestId: string | null,
) {
  requirePermission(actor, "finance.import");
  await enforceFinanceRateLimit(actor, "import-preview", 10, 3600);
  const fileName = file.name.slice(0, 255);
  const lower = fileName.toLowerCase();
  const fileType = lower.endsWith(".csv") ? "CSV" : lower.endsWith(".xlsx") ? "XLSX" : null;
  if (!fileType) {
    throw new ApiError(422, "FIN_IMPORT_TYPE_NOT_ALLOWED", "File harus CSV atau XLSX.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new ApiError(422, "FIN_IMPORT_TOO_LARGE", "Ukuran file maksimal 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const parsed =
    fileType === "CSV"
      ? extractRowsFromCsv(buffer.toString("utf8"))
      : await extractRowsFromXlsx(buffer);

  const missing = REQUIRED_HEADERS.filter((header) => !parsed.headers.includes(header));
  if (missing.length > 0) {
    throw new ApiError(422, "FIN_IMPORT_HEADER_INVALID", `Header wajib tidak ditemukan: ${missing.join(", ")}.`);
  }
  if (parsed.rows.length > 1_000) {
    throw new ApiError(422, "FIN_IMPORT_TOO_MANY_ROWS", "Maksimal 1.000 baris per import.");
  }

  const accounts = await prisma.financialAccount.findMany({ include: { coaAccount: true } });
  const categories = await prisma.transactionCategory.findMany();
  const accountByCode = new Map(accounts.map((account) => [account.code.toUpperCase(), account]));
  const categoryByCode = new Map(categories.map((category) => [category.code.toUpperCase(), category]));
  const seenReferences = new Set<string>();
  const rows: PreviewRow[] = [];

  for (let index = 0; index < parsed.rows.length; index += 1) {
    const raw = parsed.rows[index];
    const errors: ImportError[] = [];
    const transactionDate = normalizeDate(raw.transactionDate);
    const accountCode = String(raw.accountCode ?? "").trim() || null;
    const categoryCode = String(raw.categoryCode ?? "").trim() || null;
    const type = String(raw.type ?? "").trim().toUpperCase() || null;
    const amount = normalizeAmount(raw.amount);
    const description = String(raw.description ?? "").trim() || null;
    const externalReference = String(raw.externalReference ?? "").trim() || null;
    const account = accountCode ? accountByCode.get(accountCode.toUpperCase()) : undefined;
    const category = categoryCode ? categoryByCode.get(categoryCode.toUpperCase()) : undefined;

    if (!transactionDate) errors.push({ code: "VALIDATION_ERROR", message: "Tanggal tidak valid." });
    else if (transactionDate > todayWibDate()) errors.push({ code: "FIN_DATE_FUTURE", message: "Tanggal tidak boleh masa depan." });
    else {
      const period = await prisma.financialPeriod.findUnique({
        where: {
          periodYear_periodMonth: {
            periodYear: Number(transactionDate.slice(0, 4)),
            periodMonth: Number(transactionDate.slice(5, 7)),
          },
        },
        select: { status: true },
      });
      if (period?.status === "CLOSED") errors.push({ code: "FIN_PERIOD_CLOSED", message: "Periode sudah ditutup." });
    }
    if (!account) errors.push({ code: "FIN_ACCOUNT_NOT_FOUND", message: "Kode akun tidak ditemukan." });
    if (!category) errors.push({ code: "FIN_CATEGORY_NOT_FOUND", message: "Kode kategori tidak ditemukan." });
    if (type !== "INCOME" && type !== "EXPENSE") errors.push({ code: "VALIDATION_ERROR", message: "Tipe harus INCOME atau EXPENSE." });
    if (amount === null || amount < 1 || amount > 999_999_999_999) errors.push({ code: "FIN_AMOUNT_INVALID", message: "Nominal tidak valid." });
    if (!description || description.length < 5 || description.length > 500) errors.push({ code: "VALIDATION_ERROR", message: "Deskripsi 5–500 karakter." });

    if (account) {
      try {
        assertScopeForAccount(actor, account);
      } catch {
        errors.push({ code: "FIN_SCOPE_DENIED", message: "Anda tidak memiliki akses ke akun komisi ini." });
      }
      if (!account.isActive) errors.push({ code: "FIN_ACCOUNT_INACTIVE", message: "Akun tidak aktif." });
    }
    if (category && type && category.type !== type) {
      errors.push({ code: "FIN_CATEGORY_TYPE_MISMATCH", message: "Tipe kategori tidak cocok." });
    }
    if (account && externalReference) {
      const key = `${account.id}:${externalReference}`;
      if (seenReferences.has(key)) {
        errors.push({ code: "FIN_REFERENCE_DUPLICATE", message: "Referensi duplikat di file." });
      }
      seenReferences.add(key);
    }

    rows.push({
      row: index + 2,
      transactionDate,
      accountCode,
      categoryCode,
      type,
      amount,
      description,
      externalReference,
      accountId: account?.id ?? null,
      categoryId: category?.id ?? null,
      valid: errors.length === 0,
      errors,
    });
  }

  const validRows = rows.filter((row) => row.valid).length;
  const batch = await prisma.financialImportBatch.create({
    data: {
      fileName,
      fileType,
      fileSize: file.size,
      status: "PREVIEWED",
      totalRows: rows.length,
      validRows,
      invalidRows: rows.length - validRows,
      previewPayload: { rows, headers: parsed.headers } as unknown as object,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      createdBy: actor.user.id,
    },
  });
  await auditFinance(actor, requestId, "FINANCE_IMPORT_PREVIEWED", {
    entityType: "financial_import_batch",
    entityId: batch.id,
    metadata: {
      importBatchId: batch.id,
      fileName,
      fileType,
      totalRows: rows.length,
      validRows,
      invalidRows: rows.length - validRows,
    },
  });
  return {
    id: batch.id,
    fileName: batch.fileName,
    fileType: batch.fileType,
    status: batch.status,
    totalRows: batch.totalRows,
    validRows: batch.validRows,
    invalidRows: batch.invalidRows,
    expiresAt: batch.expiresAt.toISOString(),
    updatedAt: batch.createdAt.toISOString(),
    rows,
  };
}

export async function getImportBatch(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.import");
  await enforceFinanceRateLimit(actor, "import-commit", 20, 3600);
  const batch = await prisma.financialImportBatch.findUnique({ where: { id } });
  if (!batch) throw new ApiError(404, "FIN_IMPORT_NOT_FOUND", "Batch import tidak ditemukan.");
  const payload = batch.previewPayload as unknown as PreviewPayload;
  return {
    id: batch.id,
    fileName: batch.fileName,
    fileType: batch.fileType,
    status: batch.status,
    totalRows: batch.totalRows,
    validRows: batch.validRows,
    invalidRows: batch.invalidRows,
    expiresAt: batch.expiresAt.toISOString(),
    committedAt: batch.committedAt?.toISOString() ?? null,
    updatedAt: batch.createdAt.toISOString(),
    rows: payload.rows ?? [],
  };
}

export async function commitImport(
  actor: AuthSession,
  id: string,
  expectedUpdatedAt: string,
  requestId: string | null,
) {
  requirePermission(actor, "finance.import");
  await enforceFinanceRateLimit(actor, "import-commit", 20, 3600);
  const batch = await prisma.financialImportBatch.findUnique({ where: { id } });
  if (!batch) throw new ApiError(404, "FIN_IMPORT_NOT_FOUND", "Batch import tidak ditemukan.");
  if (batch.status === "COMMITTED") {
    throw new ApiError(409, "FIN_IMPORT_ALREADY_COMMITTED", "Batch import sudah dikomit.");
  }
  if (batch.status !== "PREVIEWED") {
    throw new ApiError(409, "FIN_IMPORT_ALREADY_COMMITTED", "Batch import tidak dalam status preview.");
  }
  if (batch.expiresAt.getTime() < Date.now()) {
    throw new ApiError(409, "FIN_IMPORT_PREVIEW_EXPIRED", "Preview import sudah kedaluwarsa.");
  }
  assertStaleData(expectedUpdatedAt, batch.createdAt);
  const payload = batch.previewPayload as unknown as PreviewPayload;
  if ((payload.rows ?? []).some((row) => !row.valid)) {
    throw new ApiError(422, "FIN_IMPORT_HAS_ERRORS", "Masih ada baris tidak valid pada preview.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const ids: string[] = [];
    for (const row of payload.rows) {
      if (!row.accountId || !row.categoryId || !row.transactionDate || !row.type || !row.amount || !row.description) {
        throw new ApiError(422, "FIN_IMPORT_HAS_ERRORS", "Data baris tidak lengkap.");
      }
      const account = await tx.financialAccount.findUnique({ where: { id: row.accountId } });
      const category = await tx.transactionCategory.findUnique({ where: { id: row.categoryId } });
      if (!account || !category) {
        throw new ApiError(422, "FIN_IMPORT_HAS_ERRORS", "Akun atau kategori baris tidak ditemukan.");
      }
      assertScopeForAccount(actor, account);
      await assertPeriodOpen(tx, dateOnlyToUtc(row.transactionDate));
      const transactionNumber = await nextFinanceNumber(tx, "financial_transaction_number_seq", "TRX");
      try {
        const created = await tx.financialTransaction.create({
          data: {
            transactionNumber,
            type: row.type,
            kind: "NORMAL",
            accountId: row.accountId,
            categoryId: row.categoryId,
            transactionDate: dateOnlyToUtc(row.transactionDate),
            amount: BigInt(row.amount),
            description: row.description,
            externalReference: row.externalReference,
            status: "DRAFT",
            importBatchId: batch.id,
            createdBy: actor.user.id,
          },
        });
        ids.push(created.id);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ApiError(409, "FIN_REFERENCE_DUPLICATE", "Referensi eksternal sudah digunakan.");
        }
        throw error;
      }
    }
    await tx.financialImportBatch.update({
      where: { id },
      data: { status: "COMMITTED", committedAt: new Date() },
    });
    return ids;
  });

  await auditFinance(actor, requestId, "FINANCE_IMPORT_COMMITTED", {
    entityType: "financial_import_batch",
    entityId: id,
    metadata: {
      importBatchId: id,
      fileName: batch.fileName,
      validRows: result.length,
      totalRows: batch.totalRows,
    },
  });
  return { id, status: "COMMITTED", createdTransactions: result.length, transactionIds: result };
}
