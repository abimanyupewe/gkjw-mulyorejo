import { z } from "zod";

export const MEMBER_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "TRANSFERRED",
  "DECEASED",
] as const;

const genderSchema = z.enum(["MALE", "FEMALE"], {
  message: "Jenis kelamin wajib dipilih.",
});

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, "Tanggal tidak valid.");

const nullableText = (max: number, message: string) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(max, message).nullable().optional(),
  );

const fullNameSchema = z
  .string()
  .trim()
  .min(1, "Nama lengkap wajib diisi.")
  .min(2, "Nama lengkap 2–100 karakter dan tidak boleh memuat angka.")
  .max(100, "Nama lengkap 2–100 karakter dan tidak boleh memuat angka.")
  .regex(
    /^[\p{L}\p{M} .,'’-]+$/u,
    "Nama lengkap hanya boleh memuat huruf, spasi, titik, koma, apostrof, dan tanda hubung.",
  )
  .refine(
    (value) => (value.match(/\p{L}/gu)?.length ?? 0) >= 2,
    "Nama lengkap minimal memuat 2 huruf.",
  );

const birthPlaceSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .max(100, "Tempat lahir maksimal 100 karakter dan tidak boleh memuat angka.")
    .regex(
      /^[\p{L}\p{M} .,'’-]+$/u,
      "Tempat lahir maksimal 100 karakter dan tidak boleh memuat angka.",
    )
    .nullable()
    .optional(),
);

const nikSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .regex(/^\d{16}$/, "NIK harus 16 digit angka.")
    .nullable()
    .optional(),
);

export const phoneSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .max(20, "Nomor telepon maksimal 20 karakter.")
    .refine(
      (value) => /^[+0-9 -]+$/.test(value),
      "Nomor telepon harus 9–15 digit, boleh diawali +62.",
    )
    .nullable()
    .optional(),
);

const emailSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .max(254, "Email maksimal 254 karakter.")
    .email("Format email tidak valid.")
    .transform((value) => value.toLowerCase())
    .nullable()
    .optional(),
);

export const addressSchema = z
  .object({
    street: nullableText(200, "Alamat maksimal 200 karakter."),
    rt: z.preprocess(
      (value) => (value === "" ? null : value),
      z
        .string()
        .regex(/^\d{1,3}$/, "RT/RW harus 1–3 digit angka.")
        .nullable()
        .optional(),
    ),
    rw: z.preprocess(
      (value) => (value === "" ? null : value),
      z
        .string()
        .regex(/^\d{1,3}$/, "RT/RW harus 1–3 digit angka.")
        .nullable()
        .optional(),
    ),
    village: nullableText(100, "Kelurahan/desa maksimal 100 karakter."),
    district: nullableText(100, "Kecamatan maksimal 100 karakter."),
    city: nullableText(100, "Kota/kabupaten maksimal 100 karakter."),
    province: nullableText(100, "Provinsi maksimal 100 karakter."),
    postalCode: z.preprocess(
      (value) => (value === "" ? null : value),
      z
        .string()
        .regex(/^\d{5}$/, "Kode pos harus 5 digit angka.")
        .nullable()
        .optional(),
    ),
  })
  .strict()
  .superRefine((value, ctx) => {
    const hasAny = Object.values(value).some(
      (item) => item !== null && item !== undefined,
    );

    if (!hasAny) {
      return;
    }

    if (!value.street) {
      ctx.addIssue({
        code: "custom",
        path: ["street"],
        message: "Alamat wajib diisi bila mengisi kota atau kode pos.",
      });
    }

    if (!value.city) {
      ctx.addIssue({
        code: "custom",
        path: ["city"],
        message: "Kota/kabupaten wajib diisi.",
      });
    }

    if (!value.province) {
      ctx.addIssue({
        code: "custom",
        path: ["province"],
        message: "Provinsi wajib diisi.",
      });
    }
  });

const notesSchema = nullableText(500, "Catatan maksimal 500 karakter.");

export const memberCreateSchema = z
  .object({
    fullName: fullNameSchema,
    gender: genderSchema,
    birthPlace: birthPlaceSchema,
    birthDate: dateSchema.nullable().optional(),
    nik: nikSchema,
    categoryId: z.string().uuid("Kategori anggota wajib dipilih."),
    phone: phoneSchema,
    email: emailSchema,
    address: addressSchema.nullable().optional(),
    notes: notesSchema,
    duplicateAcknowledged: z.boolean().default(false),
    duplicateReason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const memberUpdateSchema = z
  .object({
    fullName: fullNameSchema.optional(),
    gender: genderSchema.optional(),
    birthPlace: birthPlaceSchema,
    birthDate: dateSchema.nullable().optional(),
    nik: nikSchema,
    categoryId: z.string().uuid("Kategori tidak valid.").optional(),
    phone: phoneSchema,
    email: emailSchema,
    address: addressSchema.nullable().optional(),
    notes: notesSchema,
    duplicateAcknowledged: z.boolean().optional(),
    duplicateReason: z.string().trim().max(500).nullable().optional(),
    expectedUpdatedAt: z
      .string()
      .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." }),
  })
  .strict()
  .refine(
    (value) =>
      value.fullName !== undefined ||
      value.gender !== undefined ||
      value.birthPlace !== undefined ||
      value.birthDate !== undefined ||
      value.nik !== undefined ||
      value.categoryId !== undefined ||
      value.phone !== undefined ||
      value.email !== undefined ||
      value.address !== undefined ||
      value.notes !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const memberDuplicateCheckSchema = z
  .object({
    fullName: fullNameSchema,
    birthDate: dateSchema.nullable().optional(),
    nik: nikSchema,
    excludeMemberId: z.string().uuid("excludeMemberId tidak valid.").nullable().optional(),
  })
  .strict();

export const memberStatusChangeSchema = z
  .object({
    toStatus: z.enum(MEMBER_STATUSES, {
      message: "Status tidak valid.",
    }),
    effectiveDate: dateSchema,
    reason: z
      .string()
      .trim()
      .min(10, "Alasan wajib diisi, 10–200 karakter.")
      .max(200, "Alasan wajib diisi, 10–200 karakter."),
    death: z
      .object({
        deathDate: dateSchema,
        deathPlace: nullableText(150, "Tempat meninggal maksimal 150 karakter."),
        cause: nullableText(150, "Penyebab maksimal 150 karakter."),
        documentNumber: nullableText(50, "Nomor dokumen maksimal 50 karakter."),
        notes: nullableText(500, "Catatan maksimal 500 karakter."),
      })
      .strict()
      .optional(),
  })
  .strict();

export const memberTransferSchema = z
  .object({
    direction: z.enum(["IN", "OUT"], {
      message: "Arah transfer tidak valid.",
    }),
    churchName: z
      .string()
      .trim()
      .min(2, "Nama gereja wajib diisi.")
      .max(150, "Nama gereja maksimal 150 karakter."),
    transferDate: dateSchema,
    letterNumber: nullableText(50, "Nomor surat maksimal 50 karakter."),
    notes: nullableText(500, "Catatan maksimal 500 karakter."),
  })
  .strict();

export const memberCategoryCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.")
      .max(30, "Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.")
      .regex(
        /^[A-Z][A-Z0-9_]{1,29}$/,
        "Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.",
      ),
    name: z
      .string()
      .trim()
      .min(2, "Nama kategori wajib diisi.")
      .max(100, "Nama kategori maksimal 100 karakter."),
    description: nullableText(255, "Deskripsi maksimal 255 karakter."),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(32767).default(0),
  })
  .strict();

export const memberCategoryUpdateSchema = z
  .object({
    code: z.string().optional(),
    name: z
      .string()
      .trim()
      .min(2, "Nama kategori wajib diisi.")
      .max(100, "Nama kategori maksimal 100 karakter.")
      .optional(),
    description: nullableText(255, "Deskripsi maksimal 255 karakter"),
    isActive: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(32767).optional(),
    expectedUpdatedAt: z
      .string()
      .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." })
      .optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.description !== undefined ||
      value.isActive !== undefined ||
      value.sortOrder !== undefined ||
      value.code !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

const statusQuerySchema = z.preprocess(
  (value) => {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== "string") {
      return value;
    }

    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  },
  z.array(z.enum(MEMBER_STATUSES, { message: "Status tidak valid." })).min(1).optional(),
);

const booleanQuerySchema = z.preprocess(
  (value) => {
    if (value === undefined) {
      return undefined;
    }

    if (value === "true") {
      return true;
    }

    if (value === "false") {
      return false;
    }

    return value;
  },
  z.boolean().optional(),
);

const memberFilterShape = {
  search: z
    .string()
    .trim()
    .max(100, "Kata kunci maksimal 100 karakter.")
    .optional(),
  status: statusQuerySchema,
  categoryId: z.string().uuid("Kategori tidak valid.").optional(),
  gender: z.enum(["MALE", "FEMALE"], { message: "Jenis kelamin tidak valid." }).optional(),
  hasFamily: booleanQuerySchema,
  ageMin: z.coerce.number().int().min(0).max(120).optional(),
  ageMax: z.coerce.number().int().min(0).max(120).optional(),
};

export const memberListQuerySchema = z
  .object({
    ...memberFilterShape,
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["fullName", "memberNumber", "birthDate", "updatedAt"], {
        message: "Pengurutan tidak didukung.",
      })
      .default("fullName"),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict()
  .refine(
    (value) =>
      value.ageMin === undefined ||
      value.ageMax === undefined ||
      value.ageMin <= value.ageMax,
    { message: "Rentang usia tidak valid.", path: ["ageMin"] },
  );

export const memberStatusHistoryQuerySchema = z
  .object({
    dateFrom: dateSchema.optional(),
    dateTo: dateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const memberExportQuerySchema = z
  .object({
    ...memberFilterShape,
    format: z.preprocess(
      (value) => (typeof value === "string" ? value.toLowerCase() : value),
      z
        .enum(["csv", "xlsx", "pdf"], { message: "Format export tidak didukung." })
        .transform((value) => value.toUpperCase() as "CSV" | "XLSX" | "PDF"),
    ),
    includeNik: booleanQuerySchema.default(false),
  })
  .strict()
  .refine(
    (value) =>
      value.ageMin === undefined ||
      value.ageMax === undefined ||
      value.ageMin <= value.ageMax,
    { message: "Rentang usia tidak valid.", path: ["ageMin"] },
  );

export type MemberCreateInput = z.infer<typeof memberCreateSchema>;
export type MemberUpdateInput = z.infer<typeof memberUpdateSchema>;
export type MemberDuplicateCheckInput = z.infer<typeof memberDuplicateCheckSchema>;
export type MemberStatusChangeInput = z.infer<typeof memberStatusChangeSchema>;
export type MemberTransferInput = z.infer<typeof memberTransferSchema>;
export type MemberCategoryCreateInput = z.infer<typeof memberCategoryCreateSchema>;
export type MemberCategoryUpdateInput = z.infer<typeof memberCategoryUpdateSchema>;
export type MemberListQuery = z.infer<typeof memberListQuerySchema>;
export type MemberStatusHistoryQuery = z.infer<typeof memberStatusHistoryQuerySchema>;
export type MemberExportQuery = z.infer<typeof memberExportQuerySchema>;
