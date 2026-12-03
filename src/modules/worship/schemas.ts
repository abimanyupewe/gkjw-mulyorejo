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

const codeSchema = z
  .string()
  .trim()
  .min(2, "Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.")
  .max(30, "Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.")
  .regex(
    /^[A-Z][A-Z0-9_]{1,29}$/,
    "Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.",
  );

const categoryNameSchema = z
  .string()
  .trim()
  .min(2, "Nama kategori wajib diisi.")
  .max(100, "Nama kategori maksimal 100 karakter.");

const locationSchema = z
  .string()
  .trim()
  .min(2, "Lokasi wajib diisi.")
  .max(150, "Lokasi maksimal 150 karakter.");

const themeSchema = z
  .string()
  .trim()
  .min(3, "Tema wajib diisi (3–200 karakter).")
  .max(200, "Tema maksimal 200 karakter.");

const reasonSchema = z
  .string()
  .trim()
  .min(10, "Alasan wajib diisi, 10–200 karakter.")
  .max(200, "Alasan wajib diisi, 10–200 karakter.");

const optionalReasonSchema = z.preprocess(
  (value) => (value === "" ? undefined : value),
  reasonSchema.optional(),
);

const sortOrderSchema = z.coerce
  .number()
  .int()
  .min(0, "Urutan tampilan 0–999.")
  .max(999, "Urutan tampilan 0–999.");

const defaultDaySchema = z.preprocess(
  (value) => (value === "" || value === null ? null : value),
  z.coerce.number().int().min(1, "Hari default tidak valid.").max(7, "Hari default tidak valid.").nullable().optional(),
);

const timeFormatSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam harus berformat HH:MM.");

const startTimeSchema = timeFormatSchema.refine(
  (value) => value >= "04:00" && value <= "21:00",
  "Jam tidak valid.",
);

const defaultTimeSchema = z.preprocess(
  (value) => (value === "" || value === null ? null : value),
  startTimeSchema.nullable().optional(),
);

const expectedUpdatedAtSchema = z
  .string()
  .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." });

const memberCountSchema = z.coerce
  .number()
  .int("Jumlah kehadiran harus bilangan bulat.")
  .min(0, "Jumlah kehadiran tidak boleh negatif.")
  .max(1_000_000, "Jumlah kehadiran melebihi batas.");

export const worshipCategoryListQuerySchema = z
  .object({
    isActive: booleanQuery(true),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const worshipCategoryCreateSchema = z
  .object({
    code: codeSchema,
    name: categoryNameSchema,
    description: nullableText(255, "Deskripsi maksimal 255 karakter."),
    defaultDay: defaultDaySchema,
    defaultTime: defaultTimeSchema,
    sortOrder: sortOrderSchema.default(0),
  })
  .strict();

export const worshipCategoryUpdateSchema = z
  .object({
    code: codeSchema.optional(),
    name: categoryNameSchema.optional(),
    description: nullableText(255, "Deskripsi maksimal 255 karakter."),
    defaultDay: defaultDaySchema,
    defaultTime: defaultTimeSchema,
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
      value.defaultDay !== undefined ||
      value.defaultTime !== undefined ||
      value.isActive !== undefined ||
      value.sortOrder !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const worshipCategoryDeactivateSchema = z
  .object({
    reason: reasonSchema,
  })
  .strict();

export const worshipScheduleCreateSchema = z
  .object({
    categoryId: z.string().uuid("Kategori ibadah wajib dipilih."),
    serviceDate: dateSchema,
    startTime: startTimeSchema,
    endTime: timeFormatSchema,
    location: locationSchema,
    theme: themeSchema,
    notes: nullableText(1000, "Catatan maksimal 1000 karakter."),
  })
  .strict();

export const worshipScheduleUpdateSchema = z
  .object({
    categoryId: z.string().uuid("Kategori ibadah wajib dipilih.").optional(),
    serviceDate: dateSchema.optional(),
    startTime: startTimeSchema.optional(),
    endTime: timeFormatSchema.optional(),
    location: locationSchema.optional(),
    theme: themeSchema.optional(),
    notes: nullableText(1000, "Catatan maksimal 1000 karakter."),
    reason: optionalReasonSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.categoryId !== undefined ||
      value.serviceDate !== undefined ||
      value.startTime !== undefined ||
      value.endTime !== undefined ||
      value.location !== undefined ||
      value.theme !== undefined ||
      value.notes !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const worshipScheduleListQuerySchema = z
  .object({
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    categoryId: z.string().uuid("categoryId tidak valid.").optional(),
    status: z
      .enum(["DRAFT", "PUBLISHED", "COMPLETED", "CANCELLED"], {
        message: "Status jadwal tidak valid.",
      })
      .optional(),
    hasAttendance: booleanQuery(),
    preacherMemberId: z.string().uuid("preacherMemberId tidak valid.").optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["serviceDate", "createdAt"], {
        message: "Pengurutan tidak didukung.",
      })
      .default("serviceDate"),
    order: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export const worshipCompleteSchema = z
  .object({
    completedAt: z
      .string()
      .datetime({ message: "completedAt harus berupa tanggal ISO 8601." })
      .optional(),
  })
  .strict();

export const worshipCancelSchema = z
  .object({
    reason: optionalReasonSchema,
  })
  .strict();

export const worshipOfficerCreateSchema = z
  .object({
    role: z.enum(
      [
        "PENGKHOTBAH",
        "LITURGI",
        "DOA",
        "PEMBACAAN_ALKITAB",
        "PUJIAN",
        "MULTIMEDIA",
        "USHER",
        "LAINNYA",
      ],
      { message: "Peran petugas wajib dipilih." },
    ),
    memberId: z.string().uuid("Anggota tidak valid.").nullable().optional(),
    externalName: nullableText(100, "Nama petugas maksimal 100 karakter."),
    externalOrigin: nullableText(100, "Asal petugas maksimal 100 karakter."),
    externalContact: nullableText(50, "Kontak petugas maksimal 50 karakter."),
    note: nullableText(200, "Keterangan maksimal 200 karakter."),
    sortOrder: sortOrderSchema.default(0),
    reason: optionalReasonSchema,
  })
  .strict();

export const worshipOfficerUpdateSchema = z
  .object({
    role: z
      .enum(
        [
          "PENGKHOTBAH",
          "LITURGI",
          "DOA",
          "PEMBACAAN_ALKITAB",
          "PUJIAN",
          "MULTIMEDIA",
          "USHER",
          "LAINNYA",
        ],
        { message: "Peran petugas wajib dipilih." },
      )
      .optional(),
    memberId: z.string().uuid("Anggota tidak valid.").nullable().optional(),
    externalName: nullableText(100, "Nama petugas maksimal 100 karakter."),
    externalOrigin: nullableText(100, "Asal petugas maksimal 100 karakter."),
    externalContact: nullableText(50, "Kontak petugas maksimal 50 karakter."),
    note: nullableText(200, "Keterangan maksimal 200 karakter."),
    sortOrder: sortOrderSchema.optional(),
    reason: optionalReasonSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.role !== undefined ||
      value.memberId !== undefined ||
      value.externalName !== undefined ||
      value.externalOrigin !== undefined ||
      value.externalContact !== undefined ||
      value.note !== undefined ||
      value.sortOrder !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const worshipOfficerDeleteQuerySchema = z
  .object({
    reason: optionalReasonSchema,
  })
  .strict();

export const worshipRevisionListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const worshipAttendanceCreateSchema = z
  .object({
    memberCount: memberCountSchema,
    guestCount: memberCountSchema,
    notes: nullableText(500, "Catatan maksimal 500 karakter."),
  })
  .strict();

export const worshipAttendanceUpdateSchema = z
  .object({
    memberCount: memberCountSchema.optional(),
    guestCount: memberCountSchema.optional(),
    notes: nullableText(500, "Catatan maksimal 500 karakter."),
    reason: optionalReasonSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.memberCount !== undefined ||
      value.guestCount !== undefined ||
      value.notes !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const worshipReportQuerySchema = z
  .object({
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    categoryId: z.string().uuid("categoryId tidak valid.").optional(),
    groupBy: z
      .enum(["MONTH", "CATEGORY", "LOCATION"], {
        message: "Pengelompokan tidak didukung.",
      })
      .default("MONTH"),
  })
  .strict();

export const worshipReportExportQuerySchema = worshipReportQuerySchema.extend({
  format: z
    .enum(["CSV", "XLSX", "PDF"], { message: "Format export tidak didukung." })
    .default("CSV"),
});

export const worshipPublicQuerySchema = z
  .object({
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    categoryCode: z
      .string()
      .trim()
      .regex(/^[A-Z][A-Z0-9_]{1,29}$/, "Kode kategori tidak valid.")
      .optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export type WorshipCategoryCreateInput = z.infer<typeof worshipCategoryCreateSchema>;
export type WorshipCategoryUpdateInput = z.infer<typeof worshipCategoryUpdateSchema>;
export type WorshipCategoryListQuery = z.infer<typeof worshipCategoryListQuerySchema>;
export type WorshipCategoryDeactivateInput = z.infer<typeof worshipCategoryDeactivateSchema>;
export type WorshipScheduleCreateInput = z.infer<typeof worshipScheduleCreateSchema>;
export type WorshipScheduleUpdateInput = z.infer<typeof worshipScheduleUpdateSchema>;
export type WorshipScheduleListQuery = z.infer<typeof worshipScheduleListQuerySchema>;
export type WorshipCompleteInput = z.infer<typeof worshipCompleteSchema>;
export type WorshipCancelInput = z.infer<typeof worshipCancelSchema>;
export type WorshipOfficerCreateInput = z.infer<typeof worshipOfficerCreateSchema>;
export type WorshipOfficerUpdateInput = z.infer<typeof worshipOfficerUpdateSchema>;
export type WorshipOfficerDeleteQuery = z.infer<typeof worshipOfficerDeleteQuerySchema>;
export type WorshipRevisionListQuery = z.infer<typeof worshipRevisionListQuerySchema>;
export type WorshipAttendanceCreateInput = z.infer<typeof worshipAttendanceCreateSchema>;
export type WorshipAttendanceUpdateInput = z.infer<typeof worshipAttendanceUpdateSchema>;
export type WorshipReportQuery = z.infer<typeof worshipReportQuerySchema>;
export type WorshipReportExportQuery = z.infer<typeof worshipReportExportQuerySchema>;
export type WorshipPublicQuery = z.infer<typeof worshipPublicQuerySchema>;
