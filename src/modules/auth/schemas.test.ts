import { describe, expect, it } from "vitest";
import {
  activateSchema,
  loginSchema,
  roleCreateSchema,
  userCreateSchema,
  userUpdateSchema,
} from "./schemas";

describe("auth schemas", () => {
  it("menerima login yang valid", () => {
    const result = loginSchema.safeParse({
      identifier: "  Budi@Example.com ",
      password: "rahasia",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.identifier).toBe("Budi@Example.com");
    }
  });

  it("menolak password aktivasi yang lemah atau konfirmasi berbeda", () => {
    expect(
      activateSchema.safeParse({
        token: "token",
        password: "pendek1",
        passwordConfirmation: "pendek1",
      }).success,
    ).toBe(false);

    expect(
      activateSchema.safeParse({
        token: "token",
        password: "RahasiaPanjang123",
        passwordConfirmation: "RahasiaPanjang124",
      }).success,
    ).toBe(false);
  });

  it("menolak nama dengan angka dan role kosong", () => {
    expect(
      userCreateSchema.safeParse({
        fullName: "Budi 123",
        email: "budi@example.com",
        roleIds: ["550e8400-e29b-41d4-a716-446655440000"],
      }).success,
    ).toBe(false);

    expect(
      userCreateSchema.safeParse({
        fullName: "Budi Santoso",
        email: "budi@example.com",
        roleIds: [],
      }).success,
    ).toBe(false);
  });

  it("menolak update kosong", () => {
    expect(userUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("menolak kode role yang bukan snake_case", () => {
    expect(
      roleCreateSchema.safeParse({
        code: "Role Baru",
        name: "Role Baru",
        permissionCodes: ["users.read"],
      }).success,
    ).toBe(false);
  });
});
