import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api/errors";
import { getClientIp, getUserAgent } from "@/lib/api/request";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import { sendEmail } from "@/lib/email";
import {
  clearRateLimit,
  getRateLimit,
  rateLimitHeaders,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import { maskIp } from "@/lib/security/ip";
import { describeUserAgent } from "@/lib/security/user-agent";
import { maskIdentifier } from "@/modules/audit-log/sanitize";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import { hashPassword, verifyPassword } from "./password";
import {
  createSession,
  loadSessionByToken,
  revokeOtherSessions,
  revokeSession,
} from "./session";
import type { AuthSession, AuthUser } from "./types";
import type {
  ActivateInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginHistoryQuery,
  LoginInput,
  ResetPasswordInput,
} from "./schemas";
import {
  ACTIVATION_TOKEN_TTL_MS,
  RESET_TOKEN_TTL_MS,
  createAccountToken,
  findAccountToken,
} from "./tokens";

const LOGIN_IDENTIFIER_LIMIT = 5;
const LOGIN_IDENTIFIER_WINDOW_SECONDS = 15 * 60;
const LOGIN_IP_LIMIT = 20;
const LOGIN_IP_WINDOW_SECONDS = 15 * 60;
const LOGIN_COMBO_LIMIT = 10;
const LOGIN_COMBO_WINDOW_SECONDS = 60 * 60;
const RESET_LIMIT = 3;
const RESET_WINDOW_SECONDS = 60 * 60;

export type LoginResult = {
  token: string;
  expiresAt: Date;
  user: AuthUser;
};

function loginRateLimitKeys(identifier: string, ip: string | null) {
  return {
    identifierKey: `login:id:${hashValue(identifier)}`,
    ipKey: `login:ip:${hashValue(ip ?? "unknown")}`,
    comboKey: `login:combo:${hashValue(`${ip ?? "unknown"}|${identifier}`)}`,
  };
}

async function findUserByIdentifier(identifier: string) {
  return prisma.user.findFirst({
    where: {
      OR: [{ username: identifier }, { email: identifier }],
    },
  });
}

async function auditLoginFailure(input: {
  userId: string | null;
  identifier: string;
  ip: string | null;
  userAgent: string | null;
  reason: string;
  requestId: string;
}): Promise<void> {
  await recordAuditBestEffort({
    requestId: input.requestId,
    actor: {
      userId: input.userId,
      label: maskIdentifier(input.identifier),
      role: null,
    },
    action: "AUTH_LOGIN_FAILURE",
    module: "auth",
    outcome: "FAILURE",
    description: "Login gagal",
    ip: input.ip,
    userAgent: input.userAgent,
    metadata: {
      reason: input.reason,
      fingerprint: maskIdentifier(input.identifier),
    },
  });
}

async function recordLoginFailure(input: {
  userId: string | null;
  identifier: string;
  ip: string | null;
  userAgent: string | null;
  reason: string;
  requestId: string;
}): Promise<void> {
  const keys = loginRateLimitKeys(input.identifier, input.ip);

  await Promise.all([
    recordRateLimitFailure(keys.identifierKey, LOGIN_IDENTIFIER_WINDOW_SECONDS),
    recordRateLimitFailure(keys.ipKey, LOGIN_IP_WINDOW_SECONDS),
    recordRateLimitFailure(keys.comboKey, LOGIN_COMBO_WINDOW_SECONDS),
    prisma.loginHistory.create({
      data: {
        userId: input.userId,
        identifierAttempted: input.identifier,
        result: "FAILED",
        reason: input.reason,
        ip: input.ip,
        userAgent: input.userAgent,
      },
    }),
  ]);

  await auditLoginFailure(input);
}

export async function login(
  input: LoginInput,
  request: Request,
  requestId: string,
): Promise<LoginResult> {
  const identifier = input.identifier.trim().toLowerCase();
  const ip = getClientIp(request);
  const userAgent = getUserAgent(request);
  const user = await findUserByIdentifier(identifier);
  const keys = loginRateLimitKeys(identifier, ip);

  const [identifierState, ipState, comboState] = await Promise.all([
    getRateLimit(keys.identifierKey, LOGIN_IDENTIFIER_LIMIT),
    getRateLimit(keys.ipKey, LOGIN_IP_LIMIT),
    getRateLimit(keys.comboKey, LOGIN_COMBO_LIMIT),
  ]);

  const blocked = [identifierState, ipState, comboState].find((state) => !state.allowed);

  if (blocked) {
    await prisma.loginHistory.create({
      data: {
        userId: user?.id ?? null,
        identifierAttempted: identifier,
        result: "BLOCKED",
        reason: "RATE_LIMITED",
        ip,
        userAgent,
      },
    });

    await auditLoginFailure({
      userId: user?.id ?? null,
      identifier,
      ip,
      userAgent,
      reason: "RATE_LIMITED",
      requestId,
    });

    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak percobaan masuk. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(blocked),
    );
  }

  if (!user) {
    await verifyPassword(null, input.password);
    await recordLoginFailure({
      userId: null,
      identifier,
      ip,
      userAgent,
      reason: "NOT_FOUND",
      requestId,
    });

    throw new ApiError(401, "INVALID_CREDENTIALS", "Username/email atau password salah.");
  }

  const passwordMatches = await verifyPassword(user.passwordHash, input.password);

  if (!passwordMatches) {
    await recordLoginFailure({
      userId: user.id,
      identifier,
      ip,
      userAgent,
      reason: "INVALID_PASSWORD",
      requestId,
    });

    throw new ApiError(401, "INVALID_CREDENTIALS", "Username/email atau password salah.");
  }

  if (user.status === "PENDING_ACTIVATION") {
    await auditLoginFailure({
      userId: user.id,
      identifier,
      ip,
      userAgent,
      reason: "NOT_ACTIVATED",
      requestId,
    });

    throw new ApiError(
      403,
      "ACCOUNT_NOT_ACTIVATED",
      "Akun belum diaktivasi. Periksa email undangan Anda.",
    );
  }

  if (user.status === "INACTIVE") {
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        identifierAttempted: identifier,
        result: "FAILED",
        reason: "INACTIVE",
        ip,
        userAgent,
      },
    });

    await auditLoginFailure({
      userId: user.id,
      identifier,
      ip,
      userAgent,
      reason: "INACTIVE",
      requestId,
    });

    throw new ApiError(
      403,
      "ACCOUNT_INACTIVE",
      "Akun Anda dinonaktifkan. Hubungi Admin Gereja.",
    );
  }

  await clearRateLimit(keys.identifierKey).catch(() => undefined);

  const session = await createSession(user.id, request);

  await prisma.loginHistory.create({
    data: {
      userId: user.id,
      identifierAttempted: identifier,
      result: "SUCCESS",
      ip,
      userAgent,
    },
  });

  const authSession = await loadSessionByToken(session.token);

  if (!authSession) {
    throw new ApiError(500, "INTERNAL_ERROR", "Session gagal dibuat.");
  }

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: user.id,
      label: user.fullName,
      role: authSession.user.roles.length > 0 ? authSession.user.roles.join(",") : null,
    },
    action: "AUTH_LOGIN_SUCCESS",
    module: "auth",
    entityType: "user",
    entityId: user.id,
    description: "Login berhasil",
    ip,
    userAgent,
  });

  return {
    token: session.token,
    expiresAt: session.expiresAt,
    user: authSession.user,
  };
}

export async function logout(
  session: AuthSession,
  request: Request,
  requestId: string,
): Promise<void> {
  await revokeSession(session.id);

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: session.user.id,
      label: session.user.fullName,
      role: session.user.roles.length > 0 ? session.user.roles.join(",") : null,
    },
    action: "AUTH_LOGOUT",
    module: "auth",
    entityType: "session",
    description: "Logout",
    ip: getClientIp(request),
    userAgent: getUserAgent(request),
    metadata: { fingerprint: hashValue(session.id) },
  });
}

export async function activateAccount(
  input: ActivateInput,
  request: Request,
): Promise<LoginResult> {
  const ip = getClientIp(request);
  const rateLimitKey = `activation:ip:${hashValue(ip ?? "unknown")}`;
  const rateLimit = await getRateLimit(rateLimitKey, 10);

  if (!rateLimit.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak percobaan aktivasi. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(rateLimit),
    );
  }

  await recordRateLimitFailure(rateLimitKey, 60 * 60);

  const token = await findAccountToken(input.token, "ACTIVATION");

  if (token.state === "invalid") {
    throw new ApiError(400, "ACTIVATION_TOKEN_INVALID", "Tautan aktivasi tidak valid.");
  }

  if (token.state === "expired") {
    throw new ApiError(410, "ACTIVATION_TOKEN_EXPIRED", "Tautan aktivasi sudah kedaluwarsa.");
  }

  if (token.state === "used") {
    throw new ApiError(410, "ACTIVATION_TOKEN_USED", "Tautan aktivasi sudah digunakan.");
  }

  if (token.record.user.status !== "PENDING_ACTIVATION") {
    throw new ApiError(410, "ACTIVATION_TOKEN_USED", "Tautan aktivasi sudah digunakan.");
  }

  const passwordHash = await hashPassword(input.password);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: token.record.userId },
      data: {
        passwordHash,
        status: "ACTIVE",
        activatedAt: new Date(),
        deactivatedAt: null,
        deactivationReason: null,
      },
    });

    await tx.accountToken.update({
      where: { id: token.record.id },
      data: { usedAt: new Date() },
    });

    await tx.accountToken.deleteMany({
      where: {
        userId: token.record.userId,
        type: "ACTIVATION",
        id: { not: token.record.id },
      },
    });
  });

  const session = await createSession(token.record.userId, request);
  const authSession = await loadSessionByToken(session.token);

  if (!authSession) {
    throw new ApiError(500, "INTERNAL_ERROR", "Session gagal dibuat.");
  }

  return {
    token: session.token,
    expiresAt: session.expiresAt,
    user: authSession.user,
  };
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
  request: Request,
  requestId: string,
): Promise<{ message: string }> {
  const email = input.email.toLowerCase();
  const key = `reset:${hashValue(email)}`;
  const state = await getRateLimit(key, RESET_LIMIT);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan reset. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, RESET_WINDOW_SECONDS);

  const user = await prisma.user.findFirst({
    where: { email, status: "ACTIVE" },
    select: { id: true, email: true, fullName: true },
  });

  if (user) {
    const token = await createAccountToken({
      userId: user.id,
      type: "PASSWORD_RESET",
      ttlMs: RESET_TOKEN_TTL_MS,
    });
    const resetUrl = `${env.NEXT_PUBLIC_APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: "Reset password akun GKJW Mulyorejo",
      text: `Halo ${user.fullName}, buka tautan ini untuk reset password: ${resetUrl}. Tautan berlaku 60 menit.`,
      html: `<p>Halo ${user.fullName},</p><p>Buka tautan berikut untuk reset password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>Tautan berlaku 60 menit.</p>`,
    });

    if (!emailResult.ok) {
      console.error("Reset password email failed", { userId: user.id });
    }
  }

  await recordAuditBestEffort({
    requestId,
    actor: "SYSTEM",
    action: "AUTH_PASSWORD_RESET_REQUESTED",
    module: "auth",
    entityType: "user",
    entityId: user?.id ?? null,
    description: "Permintaan reset password",
    ip: getClientIp(request),
    userAgent: getUserAgent(request),
    metadata: { fingerprint: maskIdentifier(email) },
  });

  return {
    message: "Jika email terdaftar, kami telah mengirim tautan reset password.",
  };
}

export async function resetPassword(
  input: ResetPasswordInput,
  request: Request,
  requestId: string,
): Promise<{ message: string }> {
  const token = await findAccountToken(input.token, "PASSWORD_RESET");

  if (token.state === "invalid" || token.state === "expired") {
    throw new ApiError(
      410,
      "RESET_TOKEN_INVALID",
      "Tautan reset password tidak valid atau sudah kedaluwarsa.",
    );
  }

  if (token.state === "used") {
    throw new ApiError(410, "RESET_TOKEN_USED", "Tautan reset password sudah digunakan.");
  }

  if (token.record.user.status !== "ACTIVE") {
    throw new ApiError(
      410,
      "RESET_TOKEN_INVALID",
      "Tautan reset password tidak valid atau sudah kedaluwarsa.",
    );
  }

  const passwordHash = await hashPassword(input.password);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: token.record.userId },
      data: { passwordHash },
    });

    await tx.accountToken.update({
      where: { id: token.record.id },
      data: { usedAt: new Date() },
    });

    await tx.accountToken.deleteMany({
      where: {
        userId: token.record.userId,
        type: "PASSWORD_RESET",
        id: { not: token.record.id },
      },
    });

    await tx.session.deleteMany({ where: { userId: token.record.userId } });
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: token.record.user.id,
      label: token.record.user.fullName,
      role: null,
    },
    action: "AUTH_PASSWORD_RESET_COMPLETED",
    module: "auth",
    entityType: "user",
    entityId: token.record.user.id,
    description: "Reset password selesai",
    ip: getClientIp(request),
    userAgent: getUserAgent(request),
  });

  return { message: "Password berhasil diperbarui. Silakan masuk kembali." };
}

export async function changePassword(
  session: AuthSession,
  input: ChangePasswordInput,
  request: Request,
  requestId: string,
): Promise<{ message: string }> {
  const rateLimitKey = `change-password:user:${hashValue(session.user.id)}`;
  const rateLimit = await getRateLimit(rateLimitKey, 20);

  if (!rateLimit.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak percobaan ganti password. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(rateLimit),
    );
  }

  await recordRateLimitFailure(rateLimitKey, 60 * 60);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, passwordHash: true },
  });

  if (!user || !(await verifyPassword(user.passwordHash, input.currentPassword))) {
    throw new ApiError(422, "CURRENT_PASSWORD_INVALID", "Password saat ini salah.");
  }

  if (await verifyPassword(user.passwordHash, input.password)) {
    throw new ApiError(
      422,
      "PASSWORD_UNCHANGED",
      "Password baru harus berbeda dari password saat ini.",
    );
  }

  const passwordHash = await hashPassword(input.password);

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  await revokeOtherSessions(user.id, session.id);

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: session.user.id,
      label: session.user.fullName,
      role: session.user.roles.length > 0 ? session.user.roles.join(",") : null,
    },
    action: "AUTH_PASSWORD_RESET_COMPLETED",
    module: "auth",
    entityType: "user",
    entityId: session.user.id,
    description: "Password diubah dari pengaturan akun",
    ip: getClientIp(request),
    userAgent: getUserAgent(request),
  });

  return { message: "Password berhasil diperbarui." };
}

export async function listSessions(session: AuthSession) {
  const now = new Date();
  const sessions = await prisma.session.findMany({
    where: {
      userId: session.user.id,
      expiresAt: { gt: now },
      absoluteExpiresAt: { gt: now },
    },
    orderBy: { lastActiveAt: "desc" },
  });

  return sessions.map((item) => ({
    id: item.id,
    current: item.id === session.id,
    device: describeUserAgent(item.userAgent),
    ipMasked: maskIp(item.ip),
    lastActiveAt: item.lastActiveAt.toISOString(),
    createdAt: item.createdAt.toISOString(),
  }));
}

export async function revokeOwnSession(
  session: AuthSession,
  sessionId: string,
): Promise<{ current: boolean }> {
  const target = await prisma.session.findFirst({
    where: { id: sessionId, userId: session.user.id },
    select: { id: true },
  });

  if (!target) {
    throw new ApiError(404, "NOT_FOUND", "Session tidak ditemukan.");
  }

  await revokeSession(target.id);

  return { current: target.id === session.id };
}

export async function listLoginHistory(
  userId: string,
  query: LoginHistoryQuery,
) {
  const pagination = getPagination(query);
  const where = {
    userId,
    ...(query.result ? { result: query.result } : {}),
    ...(query.dateFrom || query.dateTo
      ? {
          createdAt: {
            ...(query.dateFrom
              ? { gte: new Date(`${query.dateFrom}T00:00:00+07:00`) }
              : {}),
            ...(query.dateTo
              ? { lte: new Date(`${query.dateTo}T23:59:59+07:00`) }
              : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.loginHistory.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.loginHistory.count({ where }),
  ]);

  return {
    data: items.map((item) => ({
      occurredAt: item.createdAt.toISOString(),
      result: item.result,
      ipMasked: maskIp(item.ip),
      device: describeUserAgent(item.userAgent),
    })),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export function buildActivationEmail(fullName: string, token: string) {
  const activationUrl = `${env.NEXT_PUBLIC_APP_URL}/activate?token=${encodeURIComponent(token)}`;

  return {
    subject: "Aktivasi akun CMS GKJW Mulyorejo",
    text: `Halo ${fullName}, buka tautan ini untuk mengaktifkan akun: ${activationUrl}. Tautan berlaku 7 hari.`,
    html: `<p>Halo ${fullName},</p><p>Buka tautan berikut untuk mengaktifkan akun CMS:</p><p><a href="${activationUrl}">${activationUrl}</a></p><p>Tautan berlaku 7 hari.</p>`,
  };
}

export async function sendActivationInvitation(
  email: string,
  fullName: string,
  userId: string,
  createdById: string,
): Promise<"SENT" | "FAILED"> {
  const token = await createAccountToken({
    userId,
    type: "ACTIVATION",
    ttlMs: ACTIVATION_TOKEN_TTL_MS,
    createdById,
  });
  const emailContent = buildActivationEmail(fullName, token);
  const result = await sendEmail({ to: email, ...emailContent });

  if (!result.ok) {
    console.error("Activation email failed", { userId });
    return "FAILED";
  }

  return "SENT";
}
