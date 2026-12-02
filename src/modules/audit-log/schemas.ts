import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

const auditFilterShape = {
  dateFrom: dateSchema.optional(),
  dateTo: dateSchema.optional(),
  actorUserId: z.string().uuid("actorUserId tidak valid.").optional(),
  action: z.string().trim().max(80).optional(),
  module: z.string().trim().max(40).optional(),
  entityType: z.string().trim().max(50).optional(),
  entityId: z.string().trim().max(100).optional(),
  outcome: z.enum(["SUCCESS", "FAILURE"]).optional(),
  requestId: z.string().trim().max(100).optional(),
};

export const auditListQuerySchema = z
  .object({
    ...auditFilterShape,
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const auditAccessQuerySchema = z
  .object({
    accessType: z.enum(["VIEW", "EXPORT"]).optional(),
    actorUserId: z.string().uuid("actorUserId tidak valid.").optional(),
    dateFrom: dateSchema.optional(),
    dateTo: dateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const auditExportQuerySchema = z
  .object({
    ...auditFilterShape,
    format: z
      .enum(["CSV", "XLSX", "csv", "xlsx"])
      .transform((value) => value.toUpperCase() as "CSV" | "XLSX"),
  })
  .strict();

export type AuditListQuery = z.infer<typeof auditListQuerySchema>;
export type AuditAccessQuery = z.infer<typeof auditAccessQuerySchema>;
export type AuditExportQuery = z.infer<typeof auditExportQuerySchema>;
