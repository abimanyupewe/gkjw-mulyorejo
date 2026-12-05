import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { MAX_RECIPIENTS, type NotificationRecipientType } from "./constants";

export type NotificationRecipientSnapshot = {
  /**
   * ID pengguna untuk penerima CMS. Untuk penerima eksternal, nilai ini adalah
   * kunci stabil dan `userId` harus diisi null.
   */
  id: string;
  userId?: string | null;
  label: string;
  email: string | null;
};

export function externalRecipientSnapshot(input: {
  id: string;
  label: string;
  email: string | null;
}): NotificationRecipientSnapshot {
  return {
    id: `external:${input.id}`,
    userId: null,
    label: input.label.slice(0, 100),
    email: input.email ? input.email.trim().toLowerCase() : null,
  };
}

export function notificationRecipientKey(
  recipient: Pick<NotificationRecipientSnapshot, "id" | "userId" | "email">,
): string {
  if (recipient.userId === null) {
    return recipient.email
      ? `email:${recipient.email.toLowerCase()}`
      : `external:${recipient.id}`;
  }

  return `user:${recipient.userId ?? recipient.id}`;
}

type RecipientInput = {
  recipientType: NotificationRecipientType;
  roleCodes?: string[];
  userIds?: string[];
  explicitUserIds?: string[];
  includeMandatory?: boolean;
  strict?: boolean;
};

type Db = Prisma.TransactionClient | typeof prisma;

const ACTIVE = "ACTIVE" as const;
const MANDATORY_ROLES = ["super_admin", "admin_gereja"];

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

async function activeUsersByIds(
  db: Db,
  ids: string[],
  strict: boolean,
): Promise<NotificationRecipientSnapshot[]> {
  const wanted = unique(ids);

  if (wanted.length === 0) {
    return [];
  }

  const users = await db.user.findMany({
    where: { id: { in: wanted }, status: ACTIVE },
    select: { id: true, fullName: true, email: true },
  });

  if (strict && users.length !== wanted.length) {
    throw new ApiError(
      422,
      "NOTIFICATION_USER_INVALID",
      "Pengguna penerima tidak valid.",
    );
  }

  return users.map((user) => ({
    id: user.id,
    label: user.fullName,
    email: user.email,
  }));
}

async function usersByRole(
  db: Db,
  roleCodes: string[],
  strict: boolean,
): Promise<NotificationRecipientSnapshot[]> {
  const codes = unique(roleCodes);

  if (codes.length === 0) {
    if (strict) {
      throw new ApiError(
        422,
        "NOTIFICATION_ROLE_INVALID",
        "Pilih minimal satu role.",
      );
    }

    return [];
  }

  const roles = await db.role.findMany({
    where: { code: { in: codes } },
    select: { code: true },
  });

  if (strict && roles.length !== codes.length) {
    throw new ApiError(
      422,
      "NOTIFICATION_ROLE_INVALID",
      "Role penerima tidak valid.",
    );
  }

  const validCodes = roles.map((role) => role.code);

  if (validCodes.length === 0) {
    return [];
  }

  const users = await db.user.findMany({
    where: {
      status: ACTIVE,
      roles: { some: { role: { code: { in: validCodes } } } },
    },
    select: { id: true, fullName: true, email: true },
  });

  return users.map((user) => ({
    id: user.id,
    label: user.fullName,
    email: user.email,
  }));
}

async function allCmsUsers(db: Db): Promise<NotificationRecipientSnapshot[]> {
  const users = await db.user.findMany({
    where: { status: ACTIVE },
    select: { id: true, fullName: true, email: true },
  });

  return users.map((user) => ({
    id: user.id,
    label: user.fullName,
    email: user.email,
  }));
}

export async function resolveNotificationRecipients(
  input: RecipientInput,
  db: Db = prisma,
): Promise<NotificationRecipientSnapshot[]> {
  const strict = input.strict ?? false;
  const collected: NotificationRecipientSnapshot[] = [];

  if (input.explicitUserIds && input.explicitUserIds.length > 0) {
    collected.push(
      ...(await activeUsersByIds(db, input.explicitUserIds, strict)),
    );
  }

  if (!input.explicitUserIds || input.explicitUserIds.length === 0) {
    if (input.recipientType === "ALL_CMS") {
      collected.push(...(await allCmsUsers(db)));
    } else if (input.recipientType === "ROLE") {
      collected.push(
        ...(await usersByRole(db, input.roleCodes ?? [], strict)),
      );
    } else if (input.recipientType === "USERS") {
      collected.push(
        ...(await activeUsersByIds(db, input.userIds ?? [], strict)),
      );
    } else if (input.recipientType === "MANDATORY") {
      collected.push(...(await usersByRole(db, MANDATORY_ROLES, false)));
    }
  }

  if (input.includeMandatory) {
    collected.push(...(await usersByRole(db, MANDATORY_ROLES, false)));
  }

  const byId = new Map<string, NotificationRecipientSnapshot>();

  for (const recipient of collected) {
    byId.set(recipient.id, recipient);
  }

  const recipients = [...byId.values()];

  if (recipients.length > MAX_RECIPIENTS) {
    throw new ApiError(
      422,
      "NOTIFICATION_RECIPIENT_LIMIT",
      "Maksimal 500 penerima per notifikasi.",
    );
  }

  if (strict && recipients.length === 0) {
    throw new ApiError(
      422,
      "NOTIFICATION_USER_INVALID",
      "Tidak ada penerima aktif.",
    );
  }

  return recipients;
}
