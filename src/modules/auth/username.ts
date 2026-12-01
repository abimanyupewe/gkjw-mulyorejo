import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { usernameBase } from "./username-base";

async function usernameExists(username: string): Promise<boolean> {
  const existing = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  return Boolean(existing);
}

export async function generateUniqueUsername(fullName: string): Promise<string> {
  const base = usernameBase(fullName);

  if (!(await usernameExists(base))) {
    return base;
  }

  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const candidate = `${base}-${suffix}`.slice(0, 20);

    if (!(await usernameExists(candidate))) {
      return candidate;
    }
  }

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const randomSuffix = randomBytes(2).toString("hex");
    const candidate = `${base.slice(0, 15)}-${randomSuffix}`;

    if (!(await usernameExists(candidate))) {
      return candidate;
    }
  }

  throw new Error("Tidak dapat membuat username unik.");
}
