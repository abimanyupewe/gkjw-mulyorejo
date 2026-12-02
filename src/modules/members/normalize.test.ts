import { describe, expect, it } from "vitest";
import {
  calculateAge,
  formatDateOnly,
  isFutureDate,
  maskNik,
  normalizePersonName,
  normalizePhone,
} from "./normalize";

describe("members normalization", () => {
  it("menormalkan nama dengan menghapus gelar, diakritik, dan tanda baca", () => {
    expect(normalizePersonName("Pdt. Budí Santoso, S.Th.")).toBe("budi santoso s th");
    expect(normalizePersonName("Hj. Siti   Aminah")).toBe("siti aminah");
    expect(normalizePersonName("  Dr. Ir. Yohanes  ")).toBe("yohanes");
  });

  it("menormalkan nomor telepon Indonesia", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("+6281234567890");
    expect(normalizePhone("6281234567890")).toBe("+6281234567890");
    expect(normalizePhone("81234567890")).toBe("+6281234567890");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone(null)).toBeNull();
  });

  it("menyamarkan NIK dan menghitung usia", () => {
    expect(maskNik("3578012345670001")).toBe("••••••••••••0001");
    expect(maskNik(null)).toBeNull();
    expect(calculateAge(new Date("2000-01-01T00:00:00.000Z"), new Date("2026-12-02T00:00:00.000Z"))).toBe(26);
    expect(calculateAge(null)).toBeNull();
  });

  it("memformat tanggal dan membandingkan tanggal masa depan", () => {
    expect(formatDateOnly(new Date("2026-12-02T00:00:00.000Z"))).toBe("2026-12-02");
    expect(isFutureDate("2999-01-01")).toBe(true);
    expect(isFutureDate("2000-01-01")).toBe(false);
  });
});
