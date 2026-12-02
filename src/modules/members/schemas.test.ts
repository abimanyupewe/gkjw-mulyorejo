import { describe, expect, it } from "vitest";
import {
  memberCreateSchema,
  memberListQuerySchema,
  memberUpdateSchema,
} from "./schemas";

const categoryId = "0193f2c4-0000-7000-8000-000000000010";

describe("members schemas", () => {
  it("menerima anggota valid dan menormalkan email", () => {
    const result = memberCreateSchema.safeParse({
      fullName: "Budi Santoso",
      gender: "MALE",
      categoryId,
      email: "BUDI@Example.com",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("budi@example.com");
      expect(result.data.duplicateAcknowledged).toBe(false);
    }
  });

  it("menolak NIK yang bukan 16 digit", () => {
    const result = memberCreateSchema.safeParse({
      fullName: "Budi Santoso",
      gender: "MALE",
      categoryId,
      nik: "357801234567000",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("NIK harus 16 digit angka.");
    }
  });

  it("menolak nama yang memuat angka", () => {
    const result = memberCreateSchema.safeParse({
      fullName: "Budi 2",
      gender: "MALE",
      categoryId,
    });

    expect(result.success).toBe(false);
  });

  it("mewajibkan alamat lengkap bila salah satu field alamat diisi", () => {
    const result = memberCreateSchema.safeParse({
      fullName: "Budi Santoso",
      gender: "MALE",
      categoryId,
      address: { city: "Surabaya" },
    });

    expect(result.success).toBe(false);
  });

  it("mewajibkan expectedUpdatedAt pada update", () => {
    const result = memberUpdateSchema.safeParse({ fullName: "Budi Santoso" });
    expect(result.success).toBe(false);
  });

  it("mengurai status daftar yang dipisah koma", () => {
    const result = memberListQuerySchema.safeParse({ status: "ACTIVE,DECEASED" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toEqual(["ACTIVE", "DECEASED"]);
    }
  });
});
