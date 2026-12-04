import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import type { AuthSession } from "@/modules/auth/types";
import { requirePermission } from "@/modules/auth/session";
import { prisma } from "@/lib/prisma";
import { journalDetailInclude, journalListInclude } from "./includes";
import { toJournalDetail, toJournalSummary } from "./serializers";
import { getFinanceScope } from "./scope";
import { dateOnlyToUtc } from "./common";

export async function listJournals(
  actor: AuthSession,
  query: {
    dateFrom?: string;
    dateTo?: string;
    sourceType?: string;
    accountId?: string;
    search?: string;
    page: number;
    limit: number;
  },
) {
  requirePermission(actor, "finance.read");
  const scope = getFinanceScope(actor);
  if (!scope.all && scope.commissionIds.length === 0) {
    throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda belum memiliki scope komisi.");
  }
  const pagination = getPagination(query);
  const where: import("@/generated/prisma/client").Prisma.JournalWhereInput = {
    ...(query.dateFrom || query.dateTo
      ? {
          journalDate: {
            ...(query.dateFrom ? { gte: dateOnlyToUtc(query.dateFrom) } : {}),
            ...(query.dateTo ? { lte: dateOnlyToUtc(query.dateTo) } : {}),
          },
        }
      : {}),
    ...(query.sourceType ? { sourceType: query.sourceType } : {}),
    ...(query.search
      ? {
          OR: [
            { journalNumber: { contains: query.search, mode: "insensitive" as const } },
            { description: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(!scope.all
      ? {
          lines: {
            some: {
              coaAccount: {
                financialAccounts: {
                  some: {
                    ministryId: { in: scope.commissionIds },
                    ...(query.accountId ? { id: query.accountId } : {}),
                  },
                },
              },
            },
          },
        }
      : query.accountId
        ? {
            lines: {
              some: {
                coaAccount: { financialAccounts: { some: { id: query.accountId } } },
              },
            },
          }
        : {}),
  };
  const [records, total] = await Promise.all([
    prisma.journal.findMany({
      where,
      include: journalListInclude,
      orderBy: [{ journalDate: "desc" }, { postedAt: "desc" }],
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.journal.count({ where }),
  ]);
  return {
    data: records.map(toJournalSummary),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getJournal(actor: AuthSession, id: string) {
  requirePermission(actor, "finance.read");
  const record = await prisma.journal.findUnique({
    where: { id },
    include: journalDetailInclude,
  });
  if (!record) {
    throw new ApiError(404, "FIN_JOURNAL_NOT_FOUND", "Jurnal tidak ditemukan.");
  }
  const scope = getFinanceScope(actor);
  if (!scope.all) {
    const coaIds = record.lines.map((line) => line.coaAccountId);
    const allowed = await prisma.financialAccount.count({
      where: { coaAccountId: { in: coaIds }, ministryId: { in: scope.commissionIds } },
    });
    if (allowed === 0) {
      throw new ApiError(403, "FIN_SCOPE_DENIED", "Anda tidak memiliki akses ke jurnal ini.");
    }
  }
  return toJournalDetail(record);
}
