import { describe, expect, it } from "vitest";
import {
  familyCreateSchema,
  familyExportQuerySchema,
  familyHeadChangeSchema,
  familyListQuerySchema,
  familyMemberAssignSchema,
  familyUpdateSchema,
} from "./schemas";

const headMemberId = "0193f2c4-0000-7000-8000-000000000123";

describe("families schemas", () => {
  it("menerima keluarga valid dan mengosongkan nama untuk default server", () => {
    const result = familyCreateSchema.safeParse({
      headMemberId,
      name: "   ",
      address: {
        street: "Jl. Mulyorejo No. 10",
        rt: "004",
        rw: "002",
        city: "Surabaya",
        province: "Jawa Timur",
        postalCode: "60112",
      },
      phone: "0315999999",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBeUndefined();
    }
  });

  it("menolak alamat parsial tanpa jalan", () => {
    const result = familyCreateSchema.safeParse({
      headMemberId,
      address: { city: "Surabaya", province: "Jawa Timur" },
    });

    expect(result.success).toBe(false);
  });

  it("mewajibkan expectedUpdatedAt dan minimal satu field pada update", () => {
    expect(familyUpdateSchema.safeParse({}).success).toBe(false);
    expect(
      familyUpdateSchema.safeParse({
        name: "Keluarga Baru",
        expectedUpdatedAt: "2026-12-02T08:00:00.000Z",
      }).success,
    ).toBe(true);
  });

  it("menerima role HEAD agar service dapat menolak lewat kode domain", () => {
    const result = familyMemberAssignSchema.safeParse({
      memberId: headMemberId,
      role: "HEAD",
      joinedAt: "2026-12-02",
    });

    expect(result.success).toBe(true);
  });

  it("menerima alasan opsional pada perubahan kepala", () => {
    const result = familyHeadChangeSchema.safeParse({
      headMemberId,
      previousHeadRole: "SPOUSE",
    });

    expect(result.success).toBe(true);
  });

  it("memakai default pagination dan pengurutan daftar", () => {
    const result = familyListQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
      expect(result.data.sort).toBe("name");
      expect(result.data.order).toBe("asc");
    }
  });

  it("menormalkan format export menjadi huruf kapital", () => {
    const result = familyExportQuerySchema.safeParse({ format: "xlsx" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.format).toBe("XLSX");
    }
  });

  it("menolak field yang tidak dikenal", () => {
    const result = familyUpdateSchema.safeParse({
      name: "Keluarga Baru",
      expectedUpdatedAt: "2026-12-02T08:00:00.000Z",
      headMemberId,
    });

    expect(result.success).toBe(false);
  });
});
