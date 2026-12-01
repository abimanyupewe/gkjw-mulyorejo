import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api/errors";
import { getClientIp, getUserAgent } from "@/lib/api/request";
import type { AuthSession, AuthUser } from "./types";

export const SESSION_COOKIE = "gkjw_session";

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const ABSOLUTE_TIMEOUT_MS = 8 * 60 * 60 * 1000;
const ABSOLUTE_TIMEOUT_SECONDS = ABSOLUTE_TIMEOUT_MS / 1000;
const TOUCH_INTERVAL_MS = 60 * 1000;

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function secureCookie(): boolean {
  return env.NODE_ENV === "production";
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: ABSOLUTE_TIMEOUT_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function createSession(
  userId: string,
  request: Request,
): Promise<{ token: string; expiresAt: Date; absoluteExpiresAt: Date }> {
  const token = generateSessionToken();
  const now = new Date();
  const absoluteExpiresAt = new Date(now.getTime() + ABSOLUTE_TIMEOUT_MS);
  const expiresAt = new Date(
    Math.min(now.getTime() + IDLE_TIMEOUT_MS, absoluteExpiresAt.getTime()),
  );

  await prisma.$transaction([
    prisma.session.create({
      data: {
        userId,
        sessionToken: hashSessionToken(token),
        ip: getClientIp(request),
        userAgent: getUserAgent(request),
        lastActiveAt: now,
        expiresAt,
        absoluteExpiresAt,
      },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: now },
    }),
  ]);

  return { token, expiresAt, absoluteExpiresAt };
}

export async function loadSessionByToken(token: string): Promise<AuthSession | null> {
  const record = await prisma.session.findUnique({
    where: { sessionToken: hashSessionToken(token) },
    include: {
      user: {
        include: {
          roles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
          scopes: true,
        },
      },
    },
  });

  if (!record) {
    return null;
  }

  const now = new Date();

  if (record.expiresAt <= now || record.absoluteExpiresAt <= now) {
    await prisma.session.delete({ where: { id: record.id } }).catch(() => undefined);
    return null;
  }

  if (record.user.status !== "ACTIVE") {
    await prisma.session.deleteMany({ where: { userId: record.userId } });
    return null;
  }

  if (now.getTime() - record.lastActiveAt.getTime() > TOUCH_INTERVAL_MS) {
    const nextExpiresAt = new Date(
      Math.min(now.getTime() + IDLE_TIMEOUT_MS, record.absoluteExpiresAt.getTime()),
    );

    await prisma.session.update({
      where: { id: record.id },
      data: {
        lastActiveAt: now,
        expiresAt: nextExpiresAt,
      },
    });

    record.lastActiveAt = now;
    record.expiresAt = nextExpiresAt;
  }

  const roles = record.user.roles.map((userRole) => userRole.role.code);
  const permissions = new Set<string>();

  for (const userRole of record.user.roles) {
    for (const rolePermission of userRole.role.rolePermissions) {
      permissions.add(rolePermission.permission.code);
    }
  }

  if (roles.includes("super_admin")) {
    const allPermissions = await prisma.permission.findMany({
      select: { code: true },
    });

    for (const permission of allPermissions) {
      permissions.add(permission.code);
    }
  }

  const user: AuthUser = {
    id: record.user.id,
    username: record.user.username,
    email: record.user.email,
    fullName: record.user.fullName,
    status: record.user.status,
    roles,
    permissions: [...permissions].sort(),
    scopes: record.user.scopes.map((scope) => ({
      type: scope.scopeType,
      commissionId: scope.commissionId,
    })),
  };

  return {
    id: record.id,
    tokenHash: record.sessionToken,
    expiresAt: record.expiresAt,
    absoluteExpiresAt: record.absoluteExpiresAt,
    lastActiveAt: record.lastActiveAt,
    createdAt: record.createdAt,
    ip: record.ip,
    userAgent: record.userAgent,
    user,
  };
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return loadSessionByToken(token);
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getCurrentSession();

  if (!session) {
    throw new ApiError(401, "UNAUTHENTICATED", "Sesi tidak valid atau sudah berakhir.");
  }

  return session;
}

export function requirePermission(session: AuthSession, permission: string): void {
  if (!session.user.permissions.includes(permission)) {
    throw new ApiError(403, "FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini.");
  }
}

export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { id: sessionId } });
}

export async function revokeOtherSessions(
  userId: string,
  currentSessionId: string,
): Promise<void> {
  await prisma.session.deleteMany({
    where: {
      userId,
      id: { not: currentSessionId },
    },
  });
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}
