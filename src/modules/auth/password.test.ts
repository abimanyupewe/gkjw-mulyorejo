import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("menghasilkan hash Argon2id dan memverifikasi password", async () => {
    const password = "RahasiaPanjang123";
    const passwordHash = await hashPassword(password);

    expect(passwordHash).toMatch(/^\$argon2id\$/);
    expect(passwordHash).not.toContain(password);
    await expect(verifyPassword(passwordHash, password)).resolves.toBe(true);
    await expect(verifyPassword(passwordHash, "PasswordLain123")).resolves.toBe(false);
  });

  it("menolak password saat hash tidak tersedia", async () => {
    await expect(verifyPassword(null, "RahasiaPanjang123")).resolves.toBe(false);
  });
});
