import ExcelJS from "exceljs";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/errors";
import { getPagination, paginationMeta } from "@/lib/api/pagination";
import { getClientIp, getUserAgent } from "@/lib/api/request";
import { getRequestId } from "@/lib/api/responses";
import {
  getRateLimit,
  rateLimitHeaders,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import { hashValue } from "@/lib/security/hash";
import type { AuthSession } from "@/modules/auth/types";
import { isAuditAction } from "./actions";
import {
  hashFilter,
  sanitizeActorLabel,
  sanitizeChanges,
  sanitizeDescription,
  sanitizeMetadata,
} from "./sanitize";
import type {
  AuditAccessQuery,
  AuditExportQuery,
  AuditListQuery,
} from "./schemas";
import type {
  AuditDateRange,
  AuditExportFormat,
  AuditOutcome,
  RecordAuditInput,
} from "./types";

type AuditDb = Prisma.TransactionClient;

const DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DATETIME_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function wibDate(date: Date): string {
  return DATE_FORMATTER.format(date);
}

function startOfWibDay(value: string): Date {
  return new Date(`${value}T00:00:00+07:00`);
}

function endOfWibDay(value: string): Date {
  return new Date(`${value}T23:59:59.999+07:00`);
}

function resolveDateRange(input: {
  dateFrom?: string;
  dateTo?: string;
}): AuditDateRange {
  const today = wibDate(new Date());
  const sevenDaysAgo = wibDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  const dateFrom = input.dateFrom ?? sevenDaysAgo;
  const dateTo = input.dateTo ?? today;
  const from = startOfWibDay(dateFrom);
  const to = endOfWibDay(dateTo);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    throw new ApiError(422, "AUDIT_FILTER_INVALID", "Filter tanggal audit tidak valid.");
  }

  if (to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000) {
    throw new ApiError(422, "AUDIT_RANGE_INVALID", "Rentang audit maksimal satu tahun.");
  }

  return { from, to };
}

function actorRole(actor: AuthSession): string | null {
  return actor.user.roles.length > 0 ? actor.user.roles.join(",") : null;
}

function requireAuditPermission(actor: AuthSession, permission: string): void {
  if (!actor.user.permissions.includes(permission)) {
    throw new ApiError(403, "AUDIT_ACCESS_DENIED", "Anda tidak memiliki akses ke audit log.");
  }
}

async function enforceAuditRateLimit(
  actor: AuthSession,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const key = `audit:${scope}:${hashValue(actor.user.id)}`;
  const state = await getRateLimit(key, limit);

  if (!state.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak permintaan audit. Coba lagi nanti.",
      undefined,
      rateLimitHeaders(state),
    );
  }

  await recordRateLimitFailure(key, windowSeconds);
}

function filterForHash(query: Record<string, unknown>): string {
  const filter: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && key !== "page" && key !== "limit") {
      filter[key] = value;
    }
  }

  return hashFilter(filter);
}

function toAuditLogWhere(
  range: AuditDateRange,
  query: AuditListQuery | AuditExportQuery,
) {
  return {
    createdAt: { gte: range.from, lte: range.to },
    ...(query.actorUserId ? { actorUserId: query.actorUserId } : {}),
    ...(query.action ? { action: query.action } : {}),
    ...(query.module ? { module: query.module } : {}),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.entityId ? { entityId: query.entityId } : {}),
    ...(query.outcome ? { outcome: query.outcome } : {}),
    ...(query.requestId ? { requestId: query.requestId } : {}),
  };
}

function serializeAuditLog(item: {
  id: string;
  createdAt: Date;
  requestId: string | null;
  actorUserId: string | null;
  actorLabel: string;
  actorRole: string | null;
  action: string;
  module: string;
  entityType: string | null;
  entityId: string | null;
  outcome: string;
  description: string | null;
}) {
  return {
    id: item.id,
    createdAt: item.createdAt.toISOString(),
    actor: {
      userId: item.actorUserId,
      label: item.actorLabel,
      role: item.actorRole,
    },
    action: item.action,
    module: item.module,
    entityType: item.entityType,
    entityId: item.entityId,
    outcome: item.outcome,
    description: item.description,
    requestId: item.requestId,
  };
}

function serializeChange(change: {
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  isSensitive: boolean;
  valueType: string | null;
}) {
  return {
    field: change.fieldName,
    oldValue: change.oldValue,
    newValue: change.newValue,
    sensitive: change.isSensitive,
    valueType: change.valueType,
  };
}

async function writeAuditLog(
  db: AuditDb,
  data: {
    requestId: string | null;
    actorUserId: string | null;
    actorLabel: string;
    actorRole: string | null;
    action: string;
    module: string;
    entityType: string | null;
    entityId: string | null;
    outcome: AuditOutcome;
    description: string | null;
    ipHash: string | null;
    userAgent: string | null;
    metadata: Record<string, string | number | boolean | null>;
    metadataTruncated: boolean;
    changes: ReturnType<typeof sanitizeChanges>;
    createdAt: Date;
  },
) {
  const log = await db.auditLog.create({
    data: {
      createdAt: data.createdAt,
      requestId: data.requestId,
      actorUserId: data.actorUserId,
      actorLabel: data.actorLabel,
      actorRole: data.actorRole,
      action: data.action,
      module: data.module,
      entityType: data.entityType,
      entityId: data.entityId,
      outcome: data.outcome,
      description: data.description,
      ipHash: data.ipHash,
      userAgent: data.userAgent,
      metadata: data.metadata as Prisma.InputJsonValue,
      metadataTruncated: data.metadataTruncated,
    },
  });

  if (data.changes.length > 0) {
    await db.auditLogChange.createMany({
      data: data.changes.map((change) => ({
        auditLogId: log.id,
        auditLogCreatedAt: log.createdAt,
        fieldName: change.fieldName,
        oldValue: change.oldValue,
        newValue: change.newValue,
        isSensitive: change.isSensitive,
        valueType: change.valueType,
        valueHash: change.valueHash,
      })),
    });
  }

  return log;
}

export async function recordAudit(
  input: RecordAuditInput,
  tx?: Prisma.TransactionClient,
) {
  if (!isAuditAction(input.action)) {
    throw new Error(`Action audit tidak dikenal: ${input.action}`);
  }

  if (!/^[a-z][a-z0-9_]{1,39}$/.test(input.module)) {
    throw new Error(`Module audit tidak valid: ${input.module}`);
  }

  const actor =
    input.actor === undefined || input.actor === "SYSTEM"
      ? { userId: null, label: "Sistem", role: null }
      : input.actor;
  const metadata = sanitizeMetadata(input.metadata);
  const changes = sanitizeChanges(input.changes);
  const createdAt = new Date();

  const data = {
    requestId: input.requestId?.slice(0, 100) ?? null,
    actorUserId: actor.userId ?? null,
    actorLabel: sanitizeActorLabel(actor.label),
    actorRole: actor.role?.slice(0, 100) ?? null,
    action: input.action,
    module: input.module,
    entityType: input.entityType?.slice(0, 50) ?? null,
    entityId: input.entityId?.slice(0, 100) ?? null,
    outcome: input.outcome ?? "SUCCESS",
    description: sanitizeDescription(input.description),
    ipHash: input.ip ? hashValue(input.ip) : null,
    userAgent: input.userAgent?.slice(0, 500) ?? null,
    metadata: metadata.metadata,
    metadataTruncated: metadata.truncated,
    changes,
    createdAt,
  };

  if (tx) {
    return writeAuditLog(tx, data);
  }

  return prisma.$transaction((transaction) => writeAuditLog(transaction, data));
}

export async function recordAuditBestEffort(input: RecordAuditInput): Promise<void> {
  try {
    await recordAudit(input);
  } catch (error) {
    console.error("AUDIT_WRITE_FAILED", {
      action: input.action,
      module: input.module,
      requestId: input.requestId,
      error,
    });
  }
}

async function recordAccess(
  db: AuditDb | typeof prisma,
  input: {
    requestId: string | null;
    actor: AuthSession;
    accessType: "VIEW" | "EXPORT";
    filterHash: string;
    rowCount: number;
    format?: AuditExportFormat | null;
  },
): Promise<void> {
  await db.auditLogAccess.create({
    data: {
      requestId: input.requestId?.slice(0, 100) ?? null,
      actorUserId: input.actor.user.id,
      actorLabel: input.actor.user.fullName.slice(0, 200),
      actorRole: actorRole(input.actor)?.slice(0, 100) ?? null,
      accessType: input.accessType,
      filterHash: input.filterHash,
      rowCount: Math.min(Math.max(input.rowCount, 0), 10_000),
      format: input.format ?? null,
    },
  });
}

export async function listAuditLogs(
  actor: AuthSession,
  query: AuditListQuery,
  request: Request,
) {
  requireAuditPermission(actor, "audit_log.read");
  await enforceAuditRateLimit(actor, "read", 120, 60);

  const range = resolveDateRange(query);
  const pagination = getPagination(query);
  const where = toAuditLogWhere(range, query);
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.auditLog.count({ where }),
  ]);

  if (items.length > 0) {
    await recordAccess(prisma, {
      requestId: getRequestId(request),
      actor,
      accessType: "VIEW",
      filterHash: filterForHash(query),
      rowCount: items.length,
    });
  }

  return {
    data: items.map(serializeAuditLog),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getAuditLog(
  actor: AuthSession,
  id: string,
  request: Request,
) {
  requireAuditPermission(actor, "audit_log.read");
  await enforceAuditRateLimit(actor, "read", 120, 60);

  const item = await prisma.auditLog.findFirst({
    where: { id },
    include: {
      changes: { orderBy: { fieldName: "asc" } },
    },
  });

  if (!item) {
    throw new ApiError(404, "AUDIT_LOG_NOT_FOUND", "Audit log tidak ditemukan.");
  }

  await recordAccess(prisma, {
    requestId: getRequestId(request),
    actor,
    accessType: "VIEW",
    filterHash: hashFilter({ id }),
    rowCount: 1,
  });

  return {
    ...serializeAuditLog(item),
    ipHash: item.ipHash,
    userAgent: item.userAgent,
    metadata: item.metadata,
    metadataTruncated: item.metadataTruncated,
    changes: item.changes.map(serializeChange),
  };
}

export async function listAuditAccesses(
  actor: AuthSession,
  query: AuditAccessQuery,
) {
  requireAuditPermission(actor, "audit_log.read");
  await enforceAuditRateLimit(actor, "access", 60, 60);

  const range = resolveDateRange(query);
  const pagination = getPagination(query);
  const where = {
    createdAt: { gte: range.from, lte: range.to },
    ...(query.accessType ? { accessType: query.accessType } : {}),
    ...(query.actorUserId ? { actorUserId: query.actorUserId } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.auditLogAccess.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.auditLogAccess.count({ where }),
  ]);

  return {
    data: items.map((item) => ({
      id: item.id,
      createdAt: item.createdAt.toISOString(),
      actor: {
        userId: item.actorUserId,
        label: item.actorLabel,
        role: item.actorRole,
      },
      accessType: item.accessType,
      rowCount: item.rowCount,
      format: item.format,
      filterHash: item.filterHash,
    })),
    meta: paginationMeta(pagination.page, pagination.limit, total),
  };
}

function safeSpreadsheetCell(value: string | null | undefined): string {
  const text = value ?? "";

  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }

  return text;
}

function csvCell(value: string | null | undefined): string {
  return `"${safeSpreadsheetCell(value).replace(/"/g, '""')}"`;
}

function buildCsv(
  rows: Array<{
    createdAt: Date;
    actorLabel: string;
    actorRole: string | null;
    action: string;
    module: string;
    entityType: string | null;
    entityId: string | null;
    outcome: string;
    description: string | null;
  }>,
): Buffer {
  const header = [
    "waktu",
    "aktor",
    "role",
    "action",
    "module",
    "entitas",
    "outcome",
    "deskripsi",
  ];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((row) =>
      [
        row.createdAt.toISOString(),
        row.actorLabel,
        row.actorRole,
        row.action,
        row.module,
        row.entityType && row.entityId
          ? `${row.entityType}:${row.entityId}`
          : (row.entityType ?? row.entityId),
        row.outcome,
        row.description,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];

  return Buffer.from(`\uFEFF${lines.join("\r\n")}`, "utf8");
}

async function buildXlsx(
  rows: Array<{
    createdAt: Date;
    actorLabel: string;
    actorRole: string | null;
    action: string;
    module: string;
    entityType: string | null;
    entityId: string | null;
    outcome: string;
    description: string | null;
  }>,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Audit Log");

  sheet.columns = [
    { header: "waktu", key: "createdAt", width: 26 },
    { header: "aktor", key: "actorLabel", width: 28 },
    { header: "role", key: "actorRole", width: 20 },
    { header: "action", key: "action", width: 30 },
    { header: "module", key: "module", width: 16 },
    { header: "entitas", key: "entity", width: 28 },
    { header: "outcome", key: "outcome", width: 12 },
    { header: "deskripsi", key: "description", width: 42 },
  ];

  for (const row of rows) {
    sheet.addRow({
      createdAt: row.createdAt.toISOString(),
      actorLabel: safeSpreadsheetCell(row.actorLabel),
      actorRole: safeSpreadsheetCell(row.actorRole),
      action: safeSpreadsheetCell(row.action),
      module: safeSpreadsheetCell(row.module),
      entity: safeSpreadsheetCell(
        row.entityType && row.entityId
          ? `${row.entityType}:${row.entityId}`
          : (row.entityType ?? row.entityId),
      ),
      outcome: row.outcome,
      description: safeSpreadsheetCell(row.description),
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();

  return Buffer.from(buffer);
}

function exportFilename(format: AuditExportFormat): string {
  const parts = DATETIME_FORMATTER.format(new Date()).replace(",", "").split(" ");
  const date = parts[0] ?? wibDate(new Date()).replaceAll("-", "");
  const time = (parts[1] ?? "0000").replace(":", "");

  return `audit-log-${date.replaceAll("-", "")}-${time}.${format.toLowerCase()}`;
}

export async function exportAuditLogs(
  actor: AuthSession,
  query: AuditExportQuery,
  request: Request,
) {
  requireAuditPermission(actor, "audit_log.export");
  await enforceAuditRateLimit(actor, "export", 5, 60 * 60);

  const range = resolveDateRange(query);
  const where = toAuditLogWhere(range, query);
  const total = await prisma.auditLog.count({ where });

  if (total > 10_000) {
    throw new ApiError(
      422,
      "AUDIT_EXPORT_TOO_LARGE",
      "Export audit melebihi 10.000 baris. Persempit filter.",
    );
  }

  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 10_000,
  });
  const format = query.format;
  const buffer =
    format === "CSV" ? buildCsv(rows) : await buildXlsx(rows);
  const filename = exportFilename(format);

  await prisma.$transaction(async (tx) => {
    await recordAccess(tx, {
      requestId: getRequestId(request),
      actor,
      accessType: "EXPORT",
      filterHash: filterForHash(query),
      rowCount: rows.length,
      format,
    });

    await recordAudit(
      {
        requestId: getRequestId(request),
        actor: {
          userId: actor.user.id,
          label: actor.user.fullName,
          role: actorRole(actor),
        },
        action: "AUDIT_LOG_EXPORTED",
        module: "audit_log",
        entityType: "audit_log",
        outcome: "SUCCESS",
        description: "Export audit log",
        ip: getClientIp(request),
        userAgent: getUserAgent(request),
        metadata: { rowCount: rows.length, format },
      },
      tx,
    );
  });

  return {
    buffer,
    filename,
    contentType:
      format === "CSV"
        ? "text/csv; charset=utf-8"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}
