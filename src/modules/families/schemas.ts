import { z } from "zod";
import { addressSchema, dateSchema, phoneSchema } from "@/modules/members/schemas";

const familyNameSchema = z
  .preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string()
      .trim()
      .min(2, "Nama keluarga minimal 2 karakter.")
      .max(1_000, "Nama keluarga maksimal 100 karakter.")
      .optional(),
  );

const updateFamilyNameSchema = z
  .string()
  .trim()
  .min(2, "Nama keluarga minimal 2 karakter.")
  .max(1_000, "Nama keluarga maksimal 100 karakter.")
  .optional();

const reasonSchema = z.string().trim().max(200).optional();

export const familyCreateSchema = z
  .object({
    headMemberId: z.string().uuid("Kepala keluarga wajib dipilih."),
    name: familyNameSchema,
    address: addressSchema.nullable().optional(),
    phone: phoneSchema,
  })
  .strict();

export const familyUpdateSchema = z
  .object({
    name: updateFamilyNameSchema,
    address: addressSchema.nullable().optional(),
    phone: phoneSchema,
    expectedUpdatedAt: z
      .string()
      .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." }),
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.address !== undefined ||
      value.phone !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const familyMemberAssignSchema = z
  .object({
    memberId: z.string().uuid("Anggota tidak ditemukan."),
    role: z.enum(["HEAD", "SPOUSE", "CHILD", "OTHER"], {
      message: "Peran dalam keluarga tidak valid.",
    }),
    joinedAt: dateSchema,
  })
  .strict();

export const familyMemberRemoveSchema = z
  .object({
    leftAt: dateSchema,
    reason: reasonSchema,
  })
  .strict();

export const familyHeadChangeSchema = z
  .object({
    headMemberId: z.string().uuid("Kepala keluarga wajib dipilih."),
    previousHeadRole: z.enum(["SPOUSE", "CHILD", "OTHER"], {
      message: "Peran kepala lama tidak valid.",
    }),
    reason: reasonSchema,
  })
  .strict();

export const familyStatusChangeSchema = z
  .object({
    reason: reasonSchema,
  })
  .strict();

const familyFilterShape = {
  search: z
    .string()
    .trim()
    .max(100, "Kata kunci maksimal 100 karakter.")
    .optional(),
  status: z.enum(["ACTIVE", "INACTIVE"], { message: "Status tidak valid." }).optional(),
  city: z.string().trim().max(100, "Kota maksimal 100 karakter.").optional(),
  minMembers: z.coerce.number().int().min(0).max(10_000).optional(),
};

export const familyListQuerySchema = z
  .object({
    ...familyFilterShape,
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["name", "familyNumber", "createdAt"], {
        message: "Pengurutan tidak didukung.",
      })
      .default("name"),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict();

export const familyExportQuerySchema = z
  .object({
    ...familyFilterShape,
    format: z.preprocess(
      (value) => (typeof value === "string" ? value.toLowerCase() : value),
      z
        .enum(["csv", "xlsx", "pdf"], { message: "Format export tidak didukung." })
        .transform((value) => value.toUpperCase() as "CSV" | "XLSX" | "PDF"),
    ),
  })
  .strict();

export type FamilyCreateInput = z.infer<typeof familyCreateSchema>;
export type FamilyUpdateInput = z.infer<typeof familyUpdateSchema>;
export type FamilyMemberAssignInput = z.infer<typeof familyMemberAssignSchema>;
export type FamilyMemberRemoveInput = z.infer<typeof familyMemberRemoveSchema>;
export type FamilyHeadChangeInput = z.infer<typeof familyHeadChangeSchema>;
export type FamilyStatusChangeInput = z.infer<typeof familyStatusChangeSchema>;
export type FamilyListQuery = z.infer<typeof familyListQuerySchema>;
export type FamilyExportQuery = z.infer<typeof familyExportQuerySchema>;
