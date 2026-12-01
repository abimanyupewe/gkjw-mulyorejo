import { hash, verify } from "@node-rs/argon2";

const ARGON_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

// Hash tetap untuk menyamakan biaya verifikasi saat akun tidak ditemukan.
const DUMMY_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$Z71V8kfQxFTxwBOp5tWtDg$8v24833iRW40bmNvHEz0v+e7Tewd+z8NGBOlKQFj/Cc";

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON_OPTIONS);
}

export async function verifyPassword(
  passwordHash: string | null,
  password: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash ?? DUMMY_HASH, password, ARGON_OPTIONS);
  } catch {
    return false;
  }
}
