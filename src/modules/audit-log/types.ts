import type { AuditAction } from "./actions";

export type AuditOutcome = "SUCCESS" | "FAILURE";

export type AuditActor = {
  userId?: string | null;
  label: string;
  role?: string | null;
};

export type AuditChangeInput = {
  fieldName: string;
  oldValue?: unknown;
  newValue?: unknown;
  sensitive?: boolean;
  valueType?: "TEXT" | "NUMBER" | "DATE" | "BOOLEAN" | "JSON" | "NULL";
};

export type RecordAuditInput = {
  requestId?: string | null;
  actor?: AuditActor | "SYSTEM";
  action: AuditAction;
  module: string;
  entityType?: string | null;
  entityId?: string | null;
  outcome?: AuditOutcome;
  description?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
  changes?: AuditChangeInput[];
};

export type AuditDateRange = {
  from: Date;
  to: Date;
};

export type AuditExportFormat = "CSV" | "XLSX";
