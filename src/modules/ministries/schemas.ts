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

const optionalSearch = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z
    .string()
    .trim()
    .min(2, "Kata kunci 2–100 karakter.")
    .max(100, "Kata kunci maksimal 100 karakter.")
    .optional(),
);

const ministryCodeSchema = z
  .string()
  .trim()
  .min(2, "Kode 2–30 karakter huruf kapital, angka, atau garis bawah.")
  .max(30, "Kode 2–30 karakter huruf kapital, angka, atau garis bawah.")
  .regex(
    /^[A-Z][A-Z0-9_]{1,29}$/,
    "Kode 2–30 karakter huruf kapital, angka, atau garis bawah.",
  );

const categoryNameSchema = z
  .string()
  .trim()
  .min(2, "Nama kategori wajib diisi.")
  .max(100, "Nama kategori maksimal 100 karakter.");

const ministryNameSchema = z
  .string()
  .trim()
  .min(2, "Nama komisi wajib diisi.")
  .max(100, "Nama komisi maksimal 100 karakter.");

const positionNameSchema = z
  .string()
  .trim()
  .min(2, "Nama jabatan wajib diisi.")
  .max(100, "Nama jabatan maksimal 100 karakter.");

const periodNameSchema = z
  .string()
  .trim()
  .min(4, "Nama periode wajib diisi (4–100 karakter).")
  .max(100, "Nama periode wajib diisi (4–100 karakter).");

const sortOrderSchema = z.coerce
  .number()
  .int()
  .min(0, "Urutan tampilan 0–999.")
  .max(999, "Urutan tampilan 0–999.");

const maxHoldersSchema = z.coerce
  .number()
  .int()
  .min(1, "Jumlah pemegang harus 1–20 orang.")
  .max(20, "Jumlah pemegang harus 1–20 orang.");

const reasonSchema = z
  .string()
  .trim()
  .min(10, "Alasan wajib diisi, 10–200 karakter.")
  .max(200, "Alasan wajib diisi, 10–200 karakter.");

const expectedUpdatedAtSchema = z
  .string()
  .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." });

export const ministryCategoryCreateSchema = z
  .object({
    code: ministryCodeSchema,
    name: categoryNameSchema,
    description: nullableText(255, "Deskripsi maksimal 255 karakter."),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict();

export const ministryCategoryUpdateSchema = z
  .object({
    code: z.string().optional(),
    name: categoryNameSchema.optional(),
    description: nullableText(255, "Deskripsi maksimal 255 karakter."),
    isActive: z.boolean().optional(),
    sortOrder: sortOrderSchema.optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.code !== undefined ||
      value.name !== undefined ||
      value.description !== undefined ||
      value.isActive !== undefined ||
      value.sortOrder !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const ministryCategoryListQuerySchema = z
  .object({
    isActive: booleanQuery(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const ministryCreateSchema = z
  .object({
    code: ministryCodeSchema,
    name: ministryNameSchema,
    categoryId: z.string().uuid("Kategori komisi wajib dipilih."),
    description: nullableText(500, "Deskripsi maksimal 500 karakter."),
    establishedDate: dateSchema.nullable().optional(),
    isPublic: z.boolean().default(true),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict();

export const ministryUpdateSchema = z
  .object({
    code: ministryCodeSchema.optional(),
    name: ministryNameSchema.optional(),
    categoryId: z.string().uuid("Kategori komisi wajib dipilih.").optional(),
    description: nullableText(500, "Deskripsi maksimal 500 karakter."),
    establishedDate: dateSchema.nullable().optional(),
    isPublic: z.boolean().optional(),
    sortOrder: sortOrderSchema.optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.code !== undefined ||
      value.name !== undefined ||
      value.categoryId !== undefined ||
      value.description !== undefined ||
      value.establishedDate !== undefined ||
      value.isPublic !== undefined ||
      value.sortOrder !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const ministryStatusChangeSchema = z
  .object({
    reason: reasonSchema,
  })
  .strict();

export const ministryListQuerySchema = z
  .object({
    search: optionalSearch,
    categoryId: z.string().uuid("categoryId tidak valid.").optional(),
    status: z
      .enum(["ACTIVE", "INACTIVE"], { message: "Status tidak valid." })
      .default("ACTIVE"),
    isPublic: booleanQuery(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["name", "code", "sortOrder", "createdAt"], {
        message: "Pengurutan tidak didukung.",
      })
      .default("name"),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict();

export const ministryPeriodCreateSchema = z
  .object({
    name: periodNameSchema,
    startDate: dateSchema,
    endDate: dateSchema,
  })
  .strict();

export const ministryPeriodActivateSchema = z
  .object({
    deactivateCurrent: z.boolean().default(false),
  })
  .strict();

export const ministryPositionCreateSchema = z
  .object({
    code: ministryCodeSchema,
    name: positionNameSchema,
    maxHolders: maxHoldersSchema.default(1),
    sortOrder: sortOrderSchema.default(0),
  })
  .strict();

export const ministryPositionUpdateSchema = z
  .object({
    code: ministryCodeSchema.optional(),
    name: positionNameSchema.optional(),
    maxHolders: maxHoldersSchema.optional(),
    sortOrder: sortOrderSchema.optional(),
    isActive: z.boolean().optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.code !== undefined ||
      value.name !== undefined ||
      value.maxHolders !== undefined ||
      value.sortOrder !== undefined ||
      value.isActive !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const ministryMemberCreateSchema = z
  .object({
    memberId: z.string().uuid("Anggota wajib dipilih."),
    periodId: z.string().uuid("Periode wajib dipilih."),
    joinedAt: dateSchema,
    notes: nullableText(500, "Catatan maksimal 500 karakter."),
  })
  .strict();

export const ministryMemberRemoveSchema = z
  .object({
    leftAt: dateSchema,
    reason: reasonSchema,
  })
  .strict();

export const ministryAssignmentCreateSchema = z
  .object({
    membershipId: z.string().uuid("Anggota komisi wajib dipilih."),
    positionId: z.string().uuid("Jabatan wajib dipilih."),
    startDate: dateSchema,
  })
  .strict();

export const ministryAssignmentEndSchema = z
  .object({
    endDate: dateSchema,
    reason: reasonSchema,
  })
  .strict();

export const ministryDetailQuerySchema = z
  .object({
    periodId: z.string().uuid("periodId tidak valid.").optional(),
  })
  .strict();

export const ministryIdParamsSchema = z
  .object({
    id: z.string().uuid("ID komisi tidak valid."),
  })
  .strict();

export type MinistryCategoryCreateInput = z.infer<typeof ministryCategoryCreateSchema>;
export type MinistryCategoryUpdateInput = z.infer<typeof ministryCategoryUpdateSchema>;
export type MinistryCategoryListQuery = z.infer<typeof ministryCategoryListQuerySchema>;
export type MinistryCreateInput = z.infer<typeof ministryCreateSchema>;
export type MinistryUpdateInput = z.infer<typeof ministryUpdateSchema>;
export type MinistryStatusChangeInput = z.infer<typeof ministryStatusChangeSchema>;
export type MinistryListQuery = z.infer<typeof ministryListQuerySchema>;
export type MinistryPeriodCreateInput = z.infer<typeof ministryPeriodCreateSchema>;
export type MinistryPeriodActivateInput = z.infer<typeof ministryPeriodActivateSchema>;
export type MinistryPositionCreateInput = z.infer<typeof ministryPositionCreateSchema>;
export type MinistryPositionUpdateInput = z.infer<typeof ministryPositionUpdateSchema>;
export type MinistryMemberCreateInput = z.infer<typeof ministryMemberCreateSchema>;
export type MinistryMemberRemoveInput = z.infer<typeof ministryMemberRemoveSchema>;
export type MinistryAssignmentCreateInput = z.infer<typeof ministryAssignmentCreateSchema>;
export type MinistryAssignmentEndInput = z.infer<typeof ministryAssignmentEndSchema>;
export type MinistryDetailQuery = z.infer<typeof ministryDetailQuerySchema>;
