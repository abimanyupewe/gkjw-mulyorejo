import { describe, expect, it } from "vitest";
import {
  categoryCreateSchema,
  coaCreateSchema,
  financialAccountCreateSchema,
  financialAccountUpdateSchema,
  openingBalanceCreateSchema,
  periodListQuerySchema,
  periodReopenSchema,
  reportExportQuerySchema,
  reportSummaryQuerySchema,
  reversalCreateSchema,
  transactionApproveSchema,
  transactionCreateSchema,
  transactionListQuerySchema,
  transactionVerifySchema,
  journalListQuerySchema,
  transferCreateSchema,
  expectedVersionSchema,
} from "./schemas";

const UUID = "018f0000-0000-7000-8000-000000000001";

describe("finance account schemas", () => {
  it("menerima akun bank lengkap", () => {
    const result = financialAccountCreateSchema.safeParse({
      code: "KAS-MUSIK",
      name: "Kas Komisi Musik",
      coaAccountId: UUID,
      type: "BANK",
      bankName: "BCA",
      bankAccountNumber: "1234567890",
    });
    expect(result.success).toBe(true);
    expect(result.data?.isActive).toBe(true);
  });

  it("menerima update dengan expectedUpdatedAt", () => {
    const result = financialAccountUpdateSchema.safeParse({
      name: "Kas Umum Baru",
      expectedUpdatedAt: "2026-11-27T09:30:00.000Z",
    });
    expect(result.success).toBe(true);
    expect(result.data?.bankName).toBeUndefined();
    expect(result.data?.ministryId).toBeUndefined();
  });
});

describe("finance COA and category schemas", () => {
  it("menerima COA postable", () => {
    const result = coaCreateSchema.safeParse({
      code: "4-3000",
      name: "Pendapatan Khusus",
      accountType: "REVENUE",
      normalBalance: "CREDIT",
      parentId: UUID,
      isPostable: true,
    });
    expect(result.success).toBe(true);
  });

  it("menolak kategori dengan tipe tidak dikenal", () => {
    const result = categoryCreateSchema.safeParse({
      code: "LAIN",
      name: "Kategori Lain",
      type: "TRANSFER",
      coaAccountId: UUID,
    });
    expect(result.success).toBe(false);
  });
});

describe("finance transaction schemas", () => {
  it("menerima transaksi valid dan menolak nominal nol", () => {
    const valid = transactionCreateSchema.safeParse({
      type: "INCOME",
      accountId: UUID,
      categoryId: UUID,
      transactionDate: "2026-11-24",
      amount: 1500000,
      description: "Persembahan Minggu IV",
    });
    const invalid = transactionCreateSchema.safeParse({
      type: "INCOME",
      accountId: UUID,
      categoryId: UUID,
      transactionDate: "2026-11-24",
      amount: 0,
      description: "Persembahan Minggu IV",
    });
    expect(valid.success).toBe(true);
    expect(invalid.success).toBe(false);
  });

  it("menolak nominal di atas batas", () => {
    const result = transactionCreateSchema.safeParse({
      type: "EXPENSE",
      accountId: UUID,
      categoryId: UUID,
      transactionDate: "2026-11-24",
      amount: 1_000_000_000_000,
      description: "Beban operasional",
    });
    expect(result.success).toBe(false);
  });

  it("mengubah daftar status multi-nilai menjadi array", () => {
    const result = transactionListQuerySchema.safeParse({
      status: "DRAFT,SUBMITTED",
      page: "2",
      limit: "50",
    });
    expect(result.success).toBe(true);
    expect(result.data?.status).toEqual(["DRAFT", "SUBMITTED"]);
  });

  it("mewajibkan catatan pada return verifikasi", () => {
    const result = transactionVerifySchema.safeParse({
      decision: "RETURNED",
      notes: "pendek",
      expectedUpdatedAt: "2026-11-24T10:05:00.000Z",
    });
    expect(result.success).toBe(false);
  });

  it("menerima approval transaksi dengan catatan", () => {
    const result = transactionApproveSchema.safeParse({
      decision: "APPROVED",
      notes: null,
      expectedUpdatedAt: "2026-11-24T10:05:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("menerima reversal dengan deskripsi dan tanggal", () => {
    const result = reversalCreateSchema.safeParse({
      transactionDate: "2026-11-27",
      description: "Reversal transaksi salah input",
    });
    expect(result.success).toBe(true);
  });

  it("mewajibkan expectedUpdatedAt pada aksi status", () => {
    expect(expectedVersionSchema.safeParse({}).success).toBe(false);
  });
});

describe("finance transfer, opening, period, report schemas", () => {
  it("menerima transfer valid", () => {
    const result = transferCreateSchema.safeParse({
      fromAccountId: UUID,
      toAccountId: "018f0000-0000-7000-8000-000000000002",
      transferDate: "2026-11-27",
      amount: 2000000,
      description: "Transfer kas umum ke kas musik",
    });
    expect(result.success).toBe(true);
  });

  it("menerima saldo awal nol", () => {
    const result = openingBalanceCreateSchema.safeParse({
      accountId: UUID,
      periodId: UUID,
      amount: 0,
      notes: null,
    });
    expect(result.success).toBe(true);
  });

  it("menerima status periode REOPENED dan sumber jurnal ADJUSTMENT", () => {
    expect(periodListQuerySchema.safeParse({ status: "REOPENED" }).success).toBe(true);
    expect(journalListQuerySchema.safeParse({ sourceType: "ADJUSTMENT" }).success).toBe(true);
  });

  it("mewajibkan alasan reopen minimal 20 karakter", () => {
    expect(
      periodReopenSchema.safeParse({
        reason: "terlalu pendek",
        expectedUpdatedAt: "2026-11-27T09:30:00.000Z",
      }).success,
    ).toBe(false);
  });

  it("menerima filter laporan dan export", () => {
    expect(
      reportSummaryQuerySchema.safeParse({
        dateFrom: "2026-01-01",
        dateTo: "2026-12-31",
      }).success,
    ).toBe(true);
    expect(
      reportExportQuerySchema.safeParse({
        dateFrom: "2026-01-01",
        dateTo: "2026-12-31",
        report: "balances",
        format: "xlsx",
      }).success,
    ).toBe(true);
  });
});
