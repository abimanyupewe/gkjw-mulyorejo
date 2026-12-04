import { ApiError } from "@/lib/api/errors";
import type { AuthSession } from "@/modules/auth/types";

export type FinanceScope = {
  all: boolean;
  commissionIds: string[];
};

export function getFinanceScope(session: AuthSession): FinanceScope {
  const all = session.user.scopes.some((scope) => scope.type === "ALL");
  const commissionIds = [
    ...new Set(
      session.user.scopes
        .filter((scope) => scope.type === "COMMISSION" && scope.commissionId)
        .map((scope) => scope.commissionId as string),
    ),
  ];

  return { all, commissionIds };
}

export function isSuperAdmin(session: AuthSession): boolean {
  return session.user.roles.includes("super_admin");
}

export function hasRole(session: AuthSession, role: string): boolean {
  return session.user.roles.includes(role);
}

export function assertScopeForMinistry(
  session: AuthSession,
  ministryId: string | null,
): void {
  const scope = getFinanceScope(session);

  if (scope.all) {
    return;
  }

  if (!ministryId || !scope.commissionIds.includes(ministryId)) {
    throw new ApiError(
      403,
      "FIN_SCOPE_DENIED",
      "Anda tidak memiliki akses ke akun komisi ini.",
    );
  }
}

export function assertScopeForAccount(
  session: AuthSession,
  account: { ministryId: string | null },
): void {
  assertScopeForMinistry(session, account.ministryId);
}

export function ministryScopeFilter(session: AuthSession): string[] | null {
  const scope = getFinanceScope(session);
  return scope.all ? null : scope.commissionIds;
}

export function assertAnyFinanceScope(session: AuthSession): void {
  const scope = getFinanceScope(session);
  if (!scope.all && scope.commissionIds.length === 0) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda belum memiliki scope komisi.");
  }
}
