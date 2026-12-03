import { describe, expect, it } from "vitest";
import {
  assignmentCreateSchema,
  assignmentListQuerySchema,
  pastorCreateSchema,
  periodCreateSchema,
  periodListQuerySchema,
  periodPublishSchema,
  positionCreateSchema,
  positionListQuerySchema,
  positionUpdateSchema,
} from "./schemas";

const uuid = "0193f2c4-0000-7000-8000-000000000123";

describe("organization schemas", () => {
  it("menerima posisi valid dengan default kapasitas dan status publik", () => {
    const result = positionCreateSchema.safeParse({
      code: "KETUA_MAJELIS",
      name: "Ketua Majelis",
      level: "MAJELIS",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.maxHolders).toBe(1);
      expect(result.data.isPublic).toBe(false);
      expect(result.data.sortOrder).toBe(0);
    }
  });

  it("menolak kode posisi huruf kecil dan field tidak dikenal", () => {
    expect(
      positionCreateSchema.safeParse({
        code: "ketua majelis",
        name: "Ketua Majelis",
        level: "MAJELIS",
      }).success,
    ).toBe(false);

    expect(
      positionCreateSchema.safeParse({
        code: "KETUA_MAJELIS",
        name: "Ketua Majelis",
        level: "MAJELIS",
        unknown: true,
      }).success,
    ).toBe(false);
  });

  it("mewajibkan expectedUpdatedAt dan minimal satu perubahan posisi", () => {
    expect(positionUpdateSchema.safeParse({}).success).toBe(false);
    expect(
      positionUpdateSchema.safeParse({
        name: "Koordinator Musik",
        expectedUpdatedAt: "2026-12-02T08:00:00.000Z",
      }).success,
    ).toBe(true);
  });

  it("menerima periode valid dan menolak tanggal berformat salah", () => {
    expect(
      periodCreateSchema.safeParse({
        name: "Periode 2025–2030",
        startDate: "2025-01-01",
        endDate: "2030-12-31",
      }).success,
    ).toBe(true);

    expect(
      periodCreateSchema.safeParse({
        name: "Periode 2025–2030",
        startDate: "2025-02-30",
        endDate: "2030-12-31",
      }).success,
    ).toBe(false);
  });

  it("default publikasi belum dikonfirmasi", () => {
    const result = periodPublishSchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.confirmStructureReviewed).toBe(false);
    }
  });

  it("mengubah query boolean dan default pagination", () => {
    const result = positionListQuerySchema.safeParse({
      isActive: "false",
      level: "MAJELIS",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isActive).toBe(false);
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
      expect(result.data.sort).toBe("sortOrder");
    }

    const periods = periodListQuerySchema.safeParse({ year: "2026" });

    expect(periods.success).toBe(true);
    if (periods.success) {
      expect(periods.data.year).toBe(2026);
    }
  });

  it("menerima penugasan dan default filter aktif", () => {
    expect(
      assignmentCreateSchema.safeParse({
        periodId: uuid,
        positionId: uuid,
        memberId: uuid,
        startDate: "2026-01-01",
      }).success,
    ).toBe(true);

    const list = assignmentListQuerySchema.safeParse({});

    expect(list.success).toBe(true);
    if (list.success) {
      expect(list.data.isActive).toBe(true);
      expect(list.data.page).toBe(1);
    }
  });

  it("menerima pendeta tanpa memberId dan menolak field tidak dikenal", () => {
    expect(
      pastorCreateSchema.safeParse({
        pastorName: "Pdt. Yohanes Widodo",
        type: "PENDETA_JEMAAT",
        startDate: "2024-07-01",
      }).success,
    ).toBe(true);

    expect(
      pastorCreateSchema.safeParse({
        pastorName: "Pdt. Yohanes Widodo",
        type: "PENDETA_JEMAAT",
        startDate: "2024-07-01",
        memberId: uuid,
        isActive: true,
      }).success,
    ).toBe(false);
  });
});
