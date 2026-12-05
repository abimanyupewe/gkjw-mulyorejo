import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import { requirePermission } from "@/modules/auth/session";
import { recordAuditBestEffort } from "@/modules/audit-log/service";
import { dispatchNotificationBestEffort } from "@/modules/notifications/dispatch";
import { toPublicRole, toPublicUser } from "@/modules/auth/serializers";
import { generateUniqueUsername } from "@/modules/auth/username";
import {
  listLoginHistory,
  sendActivationInvitation,
} from "@/modules/auth/service";
import type { AuthSession } from "@/modules/auth/types";
import type {
  AssignRolesInput,
  DeactivateUserInput,
  LoginHistoryQuery,
  RoleCreateInput,
  RoleUpdateInput,
  UserCreateInput,
  UserListQuery,
  UserUpdateInput,
} from "@/modules/auth/schemas";

function normalizePhone(input: string | undefined): string | null {
  if (!input) {
    return null;
  }

  const digits = input.replace(/\D/g, "");
  let normalized: string;

  if (digits.startsWith("62")) {
    normalized = digits;
  } else if (digits.startsWith("0")) {
    normalized = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    normalized = `62${digits}`;
  } else {
    return null;
  }

  const national = normalized.slice(2);

  if (national.length < 9 || national.length > 15) {
    return null;
  }

  return `+${normalized}`;
}

function invalidPhone(): never {
  throw new ApiError(422, "VALIDATION_ERROR", "Nomor telepon tidak valid.", [
    {
      field: "phone",
      code: "INVALID_PHONE",
      message: "Nomor telepon harus 9–15 digit dan boleh diawali +62.",
    },
  ]);
}

function assertStaleData(expectedUpdatedAt: string | undefined, actual: Date): void {
  if (!expectedUpdatedAt) {
    return;
  }

  if (Math.abs(new Date(expectedUpdatedAt).getTime() - actual.getTime()) > 1_000) {
    throw new ApiError(
      409,
      "STALE_DATA",
      "Data sudah diubah pengguna lain. Muat ulang halaman.",
    );
  }
}

function userIdsFromRoles(roles: Array<{ id: string }>): string[] {
  return roles.map((role) => role.id);
}

async function getRolesByIds(roleIds: string[]) {
  const uniqueIds = [...new Set(roleIds)];
  const roles = await prisma.role.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, code: true, name: true },
  });

  if (roles.length !== uniqueIds.length) {
    throw new ApiError(422, "USER_ROLE_NOT_FOUND", "Role tidak ditemukan.");
  }

  return roles;
}

function assertCanManageSuperAdmin(
  actor: AuthSession,
  roleCodes: string[],
): void {
  if (actor.user.roles.includes("super_admin")) {
    return;
  }

  if (roleCodes.includes("super_admin")) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Hanya Super Admin yang dapat memberikan role Super Admin.",
    );
  }
}

async function activeSuperAdminCount(): Promise<number> {
  return prisma.user.count({
    where: {
      status: "ACTIVE",
      roles: {
        some: {
          role: { code: "super_admin" },
        },
      },
    },
  });
}

export async function listUsers(actor: AuthSession, query: UserListQuery) {
  requirePermission(actor, "users.read");

  const pagination = getPagination(query);
  const orderBy =
    query.sort === "fullName"
      ? { fullName: query.order }
      : query.sort === "username"
        ? { username: query.order }
        : query.sort === "lastLoginAt"
          ? { lastLoginAt: query.order }
          : { createdAt: query.order };
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { fullName: { contains: query.search, mode: "insensitive" as const } },
            { username: { contains: query.search, mode: "insensitive" as const } },
            { email: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(query.roleCode
      ? {
          roles: {
            some: {
              role: { code: query.roleCode },
            },
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { roles: { include: { role: true } } },
      orderBy,
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: items.map(toPublicUser),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getUser(actor: AuthSession, id: string) {
  requirePermission(actor, "users.read");

  const user = await prisma.user.findUnique({
    where: { id },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  const roleHistory = await prisma.userRoleHistory.findMany({
    where: { userId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      role: { select: { code: true, name: true } },
      actor: { select: { id: true, fullName: true, username: true } },
    },
  });

  return {
    ...toPublicUser(user),
    roleHistory: roleHistory.map((item) => ({
      id: item.id,
      action: item.action,
      reason: item.reason,
      role: item.role,
      actor: item.actor,
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

export async function createUser(
  actor: AuthSession,
  input: UserCreateInput,
  requestId: string,
) {
  requirePermission(actor, "users.create");

  if (input.roleIds.length > 5) {
    throw new ApiError(422, "USER_ROLE_LIMIT_EXCEEDED", "Maksimal 5 role per akun.");
  }

  const roles = await getRolesByIds(input.roleIds);
  assertCanManageSuperAdmin(actor, roles.map((role) => role.code));

  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(
      409,
      "USER_EMAIL_DUPLICATE",
      "Email sudah terdaftar pada akun lain.",
    );
  }

  const phone = input.phone ? normalizePhone(input.phone) : null;

  if (input.phone && !phone) {
    invalidPhone();
  }

  const username = await generateUniqueUsername(input.fullName);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        username,
        email: input.email,
        fullName: input.fullName,
        phone,
        status: "PENDING_ACTIVATION",
        roles: {
          create: roles.map((role) => ({
            roleId: role.id,
            assignedById: actor.user.id,
          })),
        },
      },
      include: { roles: { include: { role: true } } },
    });

    await tx.userRoleHistory.createMany({
      data: roles.map((role) => ({
        userId: created.id,
        roleId: role.id,
        action: "GRANTED" as const,
        reason: "Pembuatan akun",
        actorId: actor.user.id,
      })),
    });

    return created;
  });

  let invitationStatus: "SENT" | "FAILED" = "FAILED";

  try {
    invitationStatus = await sendActivationInvitation(
      user.email,
      user.fullName,
      user.id,
      actor.user.id,
    );
  } catch (error) {
    console.error("Invitation failed", { userId: user.id, error });
  }

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
    },
    action: "USER_INVITED",
    module: "access",
    entityType: "user",
    entityId: user.id,
    description: "Mengundang akun baru",
    metadata: { recipientCount: 1 },
  });

  return {
    ...toPublicUser(user),
    roles: user.roles.map(({ role }) => ({
      id: role.id,
      code: role.code,
      name: role.name,
    })),
    invitation: {
      status: invitationStatus,
      sentAt: invitationStatus === "SENT" ? new Date().toISOString() : null,
    },
  };
}

export async function updateUser(
  actor: AuthSession,
  id: string,
  input: UserUpdateInput,
) {
  requirePermission(actor, "users.update");

  const user = await prisma.user.findUnique({
    where: { id },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  assertStaleData(input.expectedUpdatedAt, user.updatedAt);

  if (input.email && input.email !== user.email) {
    const duplicate = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "USER_EMAIL_DUPLICATE",
        "Email sudah terdaftar pada akun lain.",
      );
    }
  }

  const phone =
    input.phone === undefined
      ? undefined
      : input.phone
        ? normalizePhone(input.phone)
        : null;

  if (input.phone && !phone) {
    invalidPhone();
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(phone !== undefined ? { phone } : {}),
    },
    include: { roles: { include: { role: true } } },
  });

  return toPublicUser(updated);
}

export async function activateUser(actor: AuthSession, id: string) {
  requirePermission(actor, "users.activate");

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, status: true, activatedAt: true },
  });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  if (user.status === "PENDING_ACTIVATION") {
    throw new ApiError(
      422,
      "BUSINESS_RULE_VIOLATION",
      "Akun belum diaktivasi. Kirim ulang undangan terlebih dahulu.",
    );
  }

  if (user.status === "ACTIVE") {
    return { id: user.id, status: "ACTIVE", activatedAt: user.activatedAt?.toISOString() ?? null };
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      status: "ACTIVE",
      activatedAt: user.activatedAt ?? new Date(),
      deactivatedAt: null,
      deactivationReason: null,
    },
  });

  return {
    id: updated.id,
    status: updated.status,
    activatedAt: updated.activatedAt?.toISOString() ?? null,
  };
}

export async function deactivateUser(
  actor: AuthSession,
  id: string,
  input: DeactivateUserInput,
) {
  requirePermission(actor, "users.deactivate");

  if (actor.user.id === id) {
    throw new ApiError(
      422,
      "USER_CANNOT_DEACTIVATE_SELF",
      "Anda tidak dapat menonaktifkan akun sendiri.",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  if (user.status === "INACTIVE") {
    throw new ApiError(409, "USER_ALREADY_INACTIVE", "Akun sudah nonaktif.");
  }

  const hasSuperAdmin = user.roles.some((role) => role.role.code === "super_admin");

  if (hasSuperAdmin && (await activeSuperAdminCount()) <= 1) {
    throw new ApiError(
      422,
      "USER_LAST_SUPER_ADMIN",
      "Tidak dapat menonaktifkan Super Admin terakhir.",
    );
  }

  const deactivatedAt = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deactivatedAt,
        deactivationReason: input.reason,
      },
    }),
    prisma.session.deleteMany({ where: { userId: id } }),
  ]);

  return {
    id,
    status: "INACTIVE",
    deactivatedAt: deactivatedAt.toISOString(),
  };
}

export async function resendInvitation(
  actor: AuthSession,
  id: string,
  requestId: string,
) {
  requirePermission(actor, "users.create");

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, fullName: true, status: true },
  });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  if (user.status !== "PENDING_ACTIVATION") {
    throw new ApiError(
      422,
      "BUSINESS_RULE_VIOLATION",
      "Undangan hanya dapat dikirim ulang untuk akun yang belum diaktivasi.",
    );
  }

  const status = await sendActivationInvitation(
    user.email,
    user.fullName,
    user.id,
    actor.user.id,
  );

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
    },
    action: "USER_INVITED",
    module: "access",
    entityType: "user",
    entityId: id,
    description: "Mengirim ulang undangan akun",
    metadata: { recipientCount: 1 },
  });

  return { status };
}

export async function listUserLoginHistory(
  actor: AuthSession,
  id: string,
  query: LoginHistoryQuery,
) {
  requirePermission(actor, "users.login_history.read");

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  return listLoginHistory(id, query);
}

export async function assignRoles(
  actor: AuthSession,
  id: string,
  input: AssignRolesInput,
  requestId: string,
) {
  requirePermission(actor, "users.role.assign");

  const user = await prisma.user.findUnique({
    where: { id },
    include: { roles: { include: { role: true } } },
  });

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "Akun tidak ditemukan.");
  }

  assertStaleData(input.expectedUpdatedAt, user.updatedAt);

  const roles = await getRolesByIds(input.roleIds);
  const currentIds = new Set(user.roles.map((item) => item.roleId));
  const nextIds = new Set(roles.map((role) => role.id));

  if (nextIds.size === 0) {
    throw new ApiError(422, "USER_ROLE_REQUIRED", "Akun harus memiliki minimal satu role.");
  }

  const currentCodes = user.roles.map((item) => item.role.code);
  const nextCodes = roles.map((role) => role.code);

  assertCanManageSuperAdmin(actor, [...currentCodes, ...nextCodes]);

  if (currentCodes.includes("super_admin") && !nextCodes.includes("super_admin")) {
    if ((await activeSuperAdminCount()) <= 1) {
      throw new ApiError(
        422,
        "USER_LAST_SUPER_ADMIN",
        "Tidak dapat menghapus Super Admin terakhir.",
      );
    }
  }

  const granted = roles.filter((role) => !currentIds.has(role.id));
  const revoked = user.roles
    .filter((item) => !nextIds.has(item.roleId))
    .map((item) => item.role);

  await prisma.$transaction(async (tx) => {
    if (revoked.length > 0) {
      await tx.userRole.deleteMany({
        where: {
          userId: id,
          roleId: { in: userIdsFromRoles(revoked) },
        },
      });
    }

    if (granted.length > 0) {
      await tx.userRole.createMany({
        data: granted.map((role) => ({
          userId: id,
          roleId: role.id,
          assignedById: actor.user.id,
        })),
        skipDuplicates: true,
      });
    }

    const histories = [
      ...granted.map((role) => ({
        userId: id,
        roleId: role.id,
        action: "GRANTED" as const,
        reason: input.reason,
        actorId: actor.user.id,
      })),
      ...revoked.map((role) => ({
        userId: id,
        roleId: role.id,
        action: "REVOKED" as const,
        reason: input.reason,
        actorId: actor.user.id,
      })),
    ];

    if (histories.length > 0) {
      await tx.userRoleHistory.createMany({ data: histories });
    }

    await tx.user.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
  });

  if (granted.length > 0 || revoked.length > 0) {
    await recordAuditBestEffort({
      requestId,
      actor: {
        userId: actor.user.id,
        label: actor.user.fullName,
        role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
      },
      action: "ROLE_CHANGED",
      module: "access",
      entityType: "user",
      entityId: id,
      description: "Mengubah role akun",
      metadata: {
        reason: input.reason,
        changedFieldCount: granted.length + revoked.length,
      },
      changes: [
        {
          fieldName: "roles",
          oldValue: currentCodes.sort().join(","),
          newValue: nextCodes.sort().join(","),
        },
      ],
    });

    await dispatchNotificationBestEffort({
      eventType: "ROLE_CHANGED",
      module: "access",
      entityType: "user",
      entityId: id,
      recipientSnapshots: [
        { id, label: user.fullName, email: user.email },
      ],
      includeMandatoryRecipients: true,
      variables: {
        recipientName: user.fullName,
        actorName: actor.user.fullName,
        entityName: "Akun CMS",
        action: "Role akun berubah",
        link: "/cms/users",
      },
    });
  }

  return { roles: nextCodes.sort() };
}

export async function listRoles(actor: AuthSession) {
  requirePermission(actor, "roles.read");

  const roles = await prisma.role.findMany({
    include: {
      rolePermissions: { include: { permission: true } },
      _count: { select: { userRoles: true } },
    },
    orderBy: { code: "asc" },
  });

  return roles.map(toPublicRole);
}

export async function createRole(
  actor: AuthSession,
  input: RoleCreateInput,
  requestId: string,
) {
  requirePermission(actor, "roles.manage");

  const existing = await prisma.role.findUnique({
    where: { code: input.code },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(409, "CONFLICT", "Kode role sudah digunakan.");
  }

  const permissions = await prisma.permission.findMany({
    where: { code: { in: [...new Set(input.permissionCodes)] } },
    select: { id: true, code: true },
  });

  if (permissions.length !== new Set(input.permissionCodes).size) {
    throw new ApiError(422, "PERMISSION_NOT_FOUND", "Permission tidak ditemukan.");
  }

  const role = await prisma.role.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      isSystem: false,
      rolePermissions: {
        create: permissions.map((permission) => ({
          permissionId: permission.id,
        })),
      },
    },
    include: {
      rolePermissions: { include: { permission: true } },
      _count: { select: { userRoles: true } },
    },
  });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
    },
    action: "PERMISSION_CHANGED",
    module: "access",
    entityType: "role",
    entityId: role.id,
    description: "Membuat role dan menetapkan permission",
    metadata: { changedFieldCount: permissions.length },
  });

  return toPublicRole(role);
}

export async function updateRole(
  actor: AuthSession,
  id: string,
  input: RoleUpdateInput,
  requestId: string,
) {
  requirePermission(actor, "roles.manage");

  const role = await prisma.role.findUnique({
    where: { id },
    include: { rolePermissions: { include: { permission: true } } },
  });

  if (!role) {
    throw new ApiError(404, "NOT_FOUND", "Role tidak ditemukan.");
  }

  if (role.isSystem) {
    throw new ApiError(422, "ROLE_SYSTEM_PROTECTED", "Role sistem tidak dapat diubah.");
  }

  assertStaleData(input.expectedUpdatedAt, role.updatedAt);

  const permissions =
    input.permissionCodes === undefined
      ? null
      : await prisma.permission.findMany({
          where: { code: { in: [...new Set(input.permissionCodes)] } },
          select: { id: true },
        });

  if (
    permissions &&
    input.permissionCodes &&
    permissions.length !== new Set(input.permissionCodes).size
  ) {
    throw new ApiError(422, "PERMISSION_NOT_FOUND", "Permission tidak ditemukan.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.role.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
      },
    });

    if (permissions) {
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: id,
            permissionId: permission.id,
          })),
        });
      }
    }

    return tx.role.findUniqueOrThrow({
      where: { id },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
    });
  });

  const actorContext = {
    userId: actor.user.id,
    label: actor.user.fullName,
    role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
  };
  const changes = [
    ...(input.name !== undefined && input.name !== role.name
      ? [{ fieldName: "name", oldValue: role.name, newValue: input.name }]
      : []),
    ...(input.description !== undefined && input.description !== role.description
      ? [
          {
            fieldName: "description",
            oldValue: role.description,
            newValue: input.description,
          },
        ]
      : []),
  ];

  if (changes.length > 0) {
    await recordAuditBestEffort({
      requestId,
      actor: actorContext,
      action: "ROLE_CHANGED",
      module: "access",
      entityType: "role",
      entityId: id,
      description: "Mengubah data role",
      changes,
    });
  }

  const currentPermissionCodes = new Set(
    role.rolePermissions.map((item) => item.permission.code),
  );
  const permissionCodesChanged =
    input.permissionCodes !== undefined &&
    (input.permissionCodes.length !== currentPermissionCodes.size ||
      input.permissionCodes.some((code) => !currentPermissionCodes.has(code)));

  if (permissions && permissionCodesChanged) {
    await recordAuditBestEffort({
      requestId,
      actor: actorContext,
      action: "PERMISSION_CHANGED",
      module: "access",
      entityType: "role",
      entityId: id,
      description: "Mengubah permission role",
      metadata: { changedFieldCount: permissions.length },
    });
  }

  return toPublicRole(updated);
}

export async function deleteRole(
  actor: AuthSession,
  id: string,
  requestId: string,
) {
  requirePermission(actor, "roles.manage");

  const role = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { userRoles: true } } },
  });

  if (!role) {
    throw new ApiError(404, "NOT_FOUND", "Role tidak ditemukan.");
  }

  if (role.isSystem) {
    throw new ApiError(422, "ROLE_SYSTEM_PROTECTED", "Role sistem tidak dapat dihapus.");
  }

  if (role._count.userRoles > 0) {
    throw new ApiError(
      409,
      "ROLE_IN_USE",
      `Role masih dipakai oleh ${role._count.userRoles} pengguna.`,
      { userCount: role._count.userRoles },
    );
  }

  await prisma.role.delete({ where: { id } });

  await recordAuditBestEffort({
    requestId,
    actor: {
      userId: actor.user.id,
      label: actor.user.fullName,
      role: actor.user.roles.length > 0 ? actor.user.roles.join(",") : null,
    },
    action: "ROLE_CHANGED",
    module: "access",
    entityType: "role",
    entityId: id,
    description: `Menghapus role ${role.code}`,
  });

  return { id };
}

export async function listPermissions(actor: AuthSession) {
  requirePermission(actor, "roles.read");

  return prisma.permission.findMany({
    orderBy: [{ module: "asc" }, { action: "asc" }],
    select: {
      id: true,
      code: true,
      module: true,
      action: true,
      description: true,
    },
  });
}
