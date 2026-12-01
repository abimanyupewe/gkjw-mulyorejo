import { maskIp } from "@/lib/security/ip";
import { describeUserAgent } from "@/lib/security/user-agent";
import type { AuthSession, AuthUser, PublicRole, PublicUser } from "./types";

type UserWithRoles = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: "PENDING_ACTIVATION" | "ACTIVE" | "INACTIVE";
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  roles?: Array<{ role: { code: string } }>;
};

export function toPublicUser(user: UserWithRoles): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    status: user.status,
    roles: user.roles?.map((userRole) => userRole.role.code) ?? [],
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function serializeAuthUser(user: AuthUser): AuthUser {
  return {
    ...user,
    roles: [...user.roles].sort(),
    permissions: [...user.permissions].sort(),
  };
}

export function serializeSession(session: AuthSession, currentSessionId: string) {
  return {
    id: session.id,
    current: session.id === currentSessionId,
    device: describeUserAgent(session.userAgent),
    ipMasked: maskIp(session.ip),
    lastActiveAt: session.lastActiveAt.toISOString(),
    createdAt: session.createdAt.toISOString(),
  };
}

export function toPublicRole(role: {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  rolePermissions?: Array<{ permission: { code: string } }>;
  _count?: { userRoles: number };
}): PublicRole {
  return {
    id: role.id,
    code: role.code,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    permissions: role.rolePermissions?.map((item) => item.permission.code),
    userCount: role._count?.userRoles,
  };
}
