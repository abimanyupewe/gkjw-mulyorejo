import { z } from "zod";
import { dateSchema } from "@/modules/members/schemas";

const nullableText = (max: number, message: string) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(max, message).nullable().optional(),
  );

const booleanQuery = (defaultValue?: boolean) =>
  z.preprocess(
    (value) => {
      if (value === "true" || value === true) {
        return true;
      }

      if (value === "false" || value === false) {
        return false;
      }

      return value;
    },
    defaultValue === undefined
      ? z.boolean().optional()
      : z.boolean().default(defaultValue),
  );

const positionCodeSchema = z
  .string()
  .trim()
  .regex(
    /^[A-Z][A-Z0-9_]{1,29}$/,
    "Kode posisi 2–30 karakter huruf kapital, angka, atau garis bawah.",
  );

const positionNameSchema = z
  .string()
  .trim()
  .min(2, "Nama posisi wajib diisi.")
  .max(100, "Nama posisi maksimal 100 karakter.");

const positionDescriptionSchema = nullableText(
  255,
  "Deskripsi maksimal 255 karakter.",
);

const levelSchema = z.enum(["MAJELIS", "PENGURUS", "PELAYANAN", "LAINNYA"], {
  message: "Tingkat posisi wajib dipilih.",
});

const maxHoldersSchema = z.coerce
  .number()
  .int()
  .min(1, "Jumlah pemegang harus 1–20 orang.")
  .max(20, "Jumlah pemegang harus 1–20 orang.");

const sortOrderSchema = z.coerce
  .number()
  .int()
  .min(0, "Urutan tampilan 0–999.")
  .max(999, "Urutan tampilan 0–999.");

const reasonSchema = z
  .string()
  .trim()
  .min(10, "Alasan wajib diisi, 10–200 karakter.")
  .max(200, "Alasan wajib diisi, 10–200 karakter.");

export const positionCreateSchema = z
  .object({
    code: positionCodeSchema,
    name: positionNameSchema,
    description: positionDescriptionSchema,
    level: levelSchema,
    maxHolders: maxHoldersSchema.default(1),
    isPublic: z.boolean().default(false),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict();

export const positionUpdateSchema = z
  .object({
    code: positionCodeSchema.optional(),
    name: positionNameSchema.optional(),
    description: positionDescriptionSchema,
    level: levelSchema.optional(),
    maxHolders: maxHoldersSchema.optional(),
    isActive: z.boolean().optional(),
    isPublic: z.boolean().optional(),
    sortOrder: sortOrderSchema.optional(),
    expectedUpdatedAt: z
      .string()
      .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." }),
  })
  .strict()
  .refine(
    (value) =>
      value.code !== undefined ||
      value.name !== undefined ||
      value.description !== undefined ||
      value.level !== undefined ||
      value.maxHolders !== undefined ||
      value.isActive !== undefined ||
      value.isPublic !== undefined ||
      value.sortOrder !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const positionDeactivateSchema = z
  .object({
    reason: reasonSchema,
  })
  .strict();

export const positionListQuerySchema = z
  .object({
    isActive: booleanQuery(true),
    level: levelSchema.optional(),
    search: z.string().trim().max(100, "Kata kunci maksimal 100 karakter.").optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["sortOrder", "name", "code"], { message: "Pengurutan tidak didukung." })
      .default("sortOrder"),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict();

const periodNameSchema = z
  .string()
  .trim()
  .min(4, "Nama periode wajib diisi (4–100 karakter).")
  .max(100, "Nama periode wajib diisi (4–100 karakter).");

export const periodCreateSchema = z
  .object({
    name: periodNameSchema,
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .strict();

export const periodUpdateSchema = z
  .object({
    name: periodNameSchema.optional(),
    startDate: dateSchema.optional(),
    endDate: dateSchema.optional(),
    expectedUpdatedAt: z
      .string()
      .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." }),
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.startDate !== undefined ||
      value.endDate !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const periodActivateSchema = z
  .object({
    deactivateCurrent: z.boolean().default(false),
  })
  .strict();

export const periodPublishSchema = z
  .object({
    confirmStructureReviewed: z.boolean().default(false),
  })
  .strict();

export const periodListQuerySchema = z
  .object({
    isActive: booleanQuery(),
    isPublished: booleanQuery(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

const decreeNumberSchema = nullableText(50, "Nomor SK maksimal 50 karakter.");
const notesSchema = nullableText(500, "Catatan maksimal 500 karakter.");

export const assignmentCreateSchema = z
  .object({
    periodId: z.string().uuid("Periode wajib dipilih."),
    positionId: z.string().uuid("Posisi wajib dipilih."),
    memberId: z.string().uuid("Anggota wajib dipilih."),
    startDate: dateSchema,
    endDate: dateSchema.nullable().optional(),
    decreeNumber: decreeNumberSchema,
    notes: notesSchema,
  })
  .strict();

export const assignmentListQuerySchema = z
  .object({
    periodId: z.string().uuid("periodId tidak valid.").optional(),
    positionId: z.string().uuid("positionId tidak valid.").optional(),
    memberId: z.string().uuid("memberId tidak valid.").optional(),
    isActive: booleanQuery(true),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const assignmentEndSchema = z
  .object({
    endDate: dateSchema,
    reason: reasonSchema,
  })
  .strict();

const pastorNameSchema = z
  .string()
  .trim()
  .min(2, "Nama pendeta wajib diisi.")
  .max(100, "Nama pendeta maksimal 100 karakter.");

const pastorTypeSchema = z.enum(
  ["PENDETA_JEMAAT", "PENDETA_PEMBANTU", "PENDETA_TAMU"],
  { message: "Jenis penugasan wajib dipilih." },
);

export const pastorCreateSchema = z
  .object({
    pastorName: pastorNameSchema,
    type: pastorTypeSchema,
    memberId: z.string().uuid("Anggota tidak ditemukan.").nullable().optional(),
    startDate: dateSchema,
    endDate: dateSchema.nullable().optional(),
    decreeNumber: decreeNumberSchema,
    notes: notesSchema,
  })
  .strict();

export const pastorUpdateSchema = z
  .object({
    pastorName: pastorNameSchema.optional(),
    type: pastorTypeSchema.optional(),
    memberId: z.string().uuid("Anggota tidak ditemukan.").nullable().optional(),
    startDate: dateSchema.optional(),
    endDate: dateSchema.nullable().optional(),
    decreeNumber: decreeNumberSchema,
    notes: notesSchema,
    expectedUpdatedAt: z
      .string()
      .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." }),
  })
  .strict()
  .refine(
    (value) =>
      value.pastorName !== undefined ||
      value.type !== undefined ||
      value.memberId !== undefined ||
      value.startDate !== undefined ||
      value.endDate !== undefined ||
      value.decreeNumber !== undefined ||
      value.notes !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const pastorEndSchema = z
  .object({
    endDate: dateSchema,
    reason: reasonSchema,
  })
  .strict();

export const pastorListQuerySchema = z
  .object({
    isActive: booleanQuery(true),
    type: pastorTypeSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type PositionCreateInput = z.infer<typeof positionCreateSchema>;
export type PositionUpdateInput = z.infer<typeof positionUpdateSchema>;
export type PositionDeactivateInput = z.infer<typeof positionDeactivateSchema>;
export type PositionListQuery = z.infer<typeof positionListQuerySchema>;
export type PeriodCreateInput = z.infer<typeof periodCreateSchema>;
export type PeriodUpdateInput = z.infer<typeof periodUpdateSchema>;
export type PeriodActivateInput = z.infer<typeof periodActivateSchema>;
export type PeriodPublishInput = z.infer<typeof periodPublishSchema>;
export type PeriodListQuery = z.infer<typeof periodListQuerySchema>;
export type AssignmentCreateInput = z.infer<typeof assignmentCreateSchema>;
export type AssignmentListQuery = z.infer<typeof assignmentListQuerySchema>;
export type AssignmentEndInput = z.infer<typeof assignmentEndSchema>;
export type PastorCreateInput = z.infer<typeof pastorCreateSchema>;
export type PastorUpdateInput = z.infer<typeof pastorUpdateSchema>;
export type PastorEndInput = z.infer<typeof pastorEndSchema>;
export type PastorListQuery = z.infer<typeof pastorListQuerySchema>;
