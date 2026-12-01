import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type AccountTokenType = "ACTIVATION" | "PASSWORD_RESET";

export const ACTIVATION_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export function generateAccountToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashAccountToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createAccountToken(input: {
  userId: string;
  type: AccountTokenType;
  ttlMs: number;
  createdById?: string | null;
}): Promise<string> {
  const token = generateAccountToken();
  const expiresAt = new Date(Date.now() + input.ttlMs);

  await prisma.$transaction(async (tx) => {
    await tx.accountToken.deleteMany({
      where: {
        userId: input.userId,
        type: input.type,
        usedAt: null,
      },
    });

    await tx.accountToken.create({
      data: {
        userId: input.userId,
        type: input.type,
        tokenHash: hashAccountToken(token),
        expiresAt,
        createdById: input.createdById ?? null,
      },
    });
  });

  return token;
}

export async function findAccountToken(token: string, type: AccountTokenType) {
  const record = await prisma.accountToken.findUnique({
    where: { tokenHash: hashAccountToken(token) },
    include: { user: true },
  });

  if (!record || record.type !== type) {
    return { state: "invalid" as const };
  }

  if (record.usedAt) {
    return { state: "used" as const, record };
  }

  if (record.expiresAt <= new Date()) {
    return { state: "expired" as const, record };
  }

  return { state: "valid" as const, record };
}

export async function markAccountTokenUsed(id: string): Promise<void> {
  await prisma.accountToken.update({
    where: { id },
    data: { usedAt: new Date() },
  });
}
