import { describe, expect, it } from "vitest";
import {
  ministryAssignmentCreateSchema,
  ministryAssignmentEndSchema,
  ministryCategoryCreateSchema,
  ministryCategoryListQuerySchema,
  ministryCategoryUpdateSchema,
  ministryCreateSchema,
  ministryListQuerySchema,
  ministryMemberCreateSchema,
  ministryMemberRemoveSchema,
  ministryPeriodActivateSchema,
  ministryPeriodCreateSchema,
  ministryPositionCreateSchema,
  ministryUpdateSchema,
} from "./schemas";

const uuid = "0193f2c4-0000-7000-8000-000000000123";

describe("ministries schemas", () => {
  it("menerima kategori valid dengan default aktif dan urutan", () => {
    const result = ministryCategoryCreateSchema.safeParse({
      code: "MUSIK",
      name: "Musik",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.sortOrder).toBe(0);
      expect(result.data.description).toBeUndefined();
    }
  });

  it("menolak kode kategori huruf kecil, terlalu pendek, dan field asing", () => {
    expect(
      ministryCategoryCreateSchema.safeParse({ code: "musik", name: "Musik" })
        .success,
    ).toBe(false);
    expect(
      ministryCategoryCreateSchema.safeParse({ code: "M", name: "Musik" })
        .success,
    ).toBe(false);
    expect(
      ministryCategoryCreateSchema.safeParse({
        code: "MUSIK",
        name: "Musik",
        isActive: false,
      }).success,
    ).toBe(false);
  });

  it("meneruskan kode kategori ke service agar ditolak sebagai immutable", () => {
    expect(
      ministryCategoryUpdateSchema.safeParse({ code: "MUSIK2" }).success,
    ).toBe(true);
    expect(ministryCategoryUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("memfilter kategori dan komisi dengan default pagination", () => {
    const categories = ministryCategoryListQuerySchema.safeParse({
      isActive: "false",
    });

    expect(categories.success).toBe(true);
    if (categories.success) {
      expect(categories.data.isActive).toBe(false);
      expect(categories.data.page).toBe(1);
      expect(categories.data.limit).toBe(20);
    }

    const ministries = ministryListQuerySchema.safeParse({});

    expect(ministries.success).toBe(true);
    if (ministries.success) {
      expect(ministries.data.status).toBe("ACTIVE");
      expect(ministries.data.sort).toBe("name");
      expect(ministries.data.order).toBe("asc");
    }
  });

  it("menerima komisi valid dan menolak tanggal tidak valid", () => {
    expect(
      ministryCreateSchema.safeParse({
        code: "MUSIK",
        name: "Komisi Musik",
        categoryId: uuid,
        establishedDate: "2015-06-01",
      }).success,
    ).toBe(true);

    expect(
      ministryCreateSchema.safeParse({
        code: "MUSIK",
        name: "Komisi Musik",
        categoryId: uuid,
        establishedDate: "2015-02-30",
      }).success,
    ).toBe(false);
  });

  it("mewajibkan expectedUpdatedAt saat mengubah komisi", () => {
    expect(
      ministryUpdateSchema.safeParse({ name: "Komisi Musik Baru" }).success,
    ).toBe(false);
    expect(
      ministryUpdateSchema.safeParse({
        name: "Komisi Musik Baru",
        expectedUpdatedAt: "2026-12-03T08:00:00.000Z",
      }).success,
    ).toBe(true);
  });

  it("menerima periode dan default deactivateCurrent false", () => {
    expect(
      ministryPeriodCreateSchema.safeParse({
        name: "Periode 2025–2028",
        startDate: "2025-01-01",
        endDate: "2028-12-31",
      }).success,
    ).toBe(true);

    const activation = ministryPeriodActivateSchema.safeParse({});

    expect(activation.success).toBe(true);
    if (activation.success) {
      expect(activation.data.deactivateCurrent).toBe(false);
    }
  });

  it("menerima jabatan valid dan default kapasitas satu", () => {
    const result = ministryPositionCreateSchema.safeParse({
      code: "KETUA",
      name: "Ketua Komisi",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.maxHolders).toBe(1);
      expect(result.data.sortOrder).toBe(0);
    }
  });

  it("menerima keanggotaan dan default catatan kosong", () => {
    const result = ministryMemberCreateSchema.safeParse({
      memberId: uuid,
      periodId: uuid,
      joinedAt: "2025-02-01",
      notes: "",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.notes).toBeNull();
    }

    expect(
      ministryMemberRemoveSchema.safeParse({
        leftAt: "2026-11-26",
        reason: "Pindah domisili.",
      }).success,
    ).toBe(true);
  });

  it("menerima penugasan dan menolak alasan akhir yang terlalu pendek", () => {
    expect(
      ministryAssignmentCreateSchema.safeParse({
        membershipId: uuid,
        positionId: uuid,
        startDate: "2025-02-01",
      }).success,
    ).toBe(true);

    expect(
      ministryAssignmentEndSchema.safeParse({
        endDate: "2026-11-26",
        reason: "Selesai",
      }).success,
    ).toBe(false);
  });
});
