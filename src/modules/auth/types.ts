export type AuthScope = {
  type: "ALL" | "COMMISSION" | "OWN";
  commissionId: string | null;
};

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  status: "PENDING_ACTIVATION" | "ACTIVE" | "INACTIVE";
  roles: string[];
  permissions: string[];
  scopes: AuthScope[];
};

export type AuthSession = {
  id: string;
  tokenHash: string;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  lastActiveAt: Date;
  createdAt: Date;
  ip: string | null;
  userAgent: string | null;
  user: AuthUser;
};

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: "PENDING_ACTIVATION" | "ACTIVE" | "INACTIVE";
  roles: string[];
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PublicRole = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions?: string[];
  userCount?: number;
};
