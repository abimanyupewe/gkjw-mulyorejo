import { z } from "zod";
import { dateSchema } from "@/modules/members/schemas";

export const EVENT_CATEGORIES = [
  "IBADAH",
  "PELAYANAN",
  "PENDIDIKAN",
  "SOSIAL",
  "LAINNYA",
] as const;

export const EVENT_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "COMPLETED",
  "CANCELLED",
] as const;

export const EVENT_PARTICIPANT_STATUSES = [
  "REGISTERED",
  "CONFIRMED",
  "CANCELLED",
  "ATTENDED",
  "NO_SHOW",
] as const;

const nullableText = (max: number, message: string) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(max, message).nullable().optional(),
  );

const optionalUuid = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().uuid("ID tidak valid.").nullable().optional(),
);

const optionalEmail = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .max(150, "Email maksimal 150 karakter.")
    .nullable()
    .optional(),
);

const optionalPhone = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .max(20, "Nomor telepon maksimal 20 karakter.")
    .nullable()
    .optional(),
);

const slugSchema = z
  .string()
  .trim()
  .min(3, "Slug 3–160 karakter.")
  .max(160, "Slug 3–160 karakter.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug hanya huruf kecil, angka, dan tanda hubung.",
  );

const optionalSlug = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  slugSchema.optional(),
);

const titleSchema = z
  .string()
  .trim()
  .min(3, "Judul event wajib diisi (3–150 karakter).")
  .max(150, "Judul event wajib diisi (3–150 karakter).");

const categorySchema = z.enum(EVENT_CATEGORIES, {
  message: "Kategori event wajib dipilih.",
});

const descriptionSchema = nullableText(
  5_000,
  "Deskripsi maksimal 5.000 karakter.",
);

const coverImageUrlSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z
    .string()
    .trim()
    .url("Gambar sampul tidak valid.")
    .max(500, "Gambar sampul tidak valid.")
    .nullable()
    .optional(),
);

const expectedUpdatedAtSchema = z
  .string()
  .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." });

const reasonSchema = z
  .string()
  .trim()
  .min(10, "Alasan wajib diisi, 10–200 karakter.")
  .max(200, "Alasan wajib diisi, 10–200 karakter.");

const optionalReasonSchema = z.preprocess(
  (value) => (value === "" ? undefined : value),
  reasonSchema.optional(),
);

const timeFormatSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam harus berformat HH:MM.");

const scheduleDateSchema = dateSchema;

const scheduleTitleSchema = nullableText(
  100,
  "Judul sesi maksimal 100 karakter.",
);

const scheduleLocationSchema = z
  .string()
  .trim()
  .min(2, "Lokasi wajib diisi.")
  .max(200, "Lokasi maksimal 200 karakter.");

const scheduleNotesSchema = nullableText(
  500,
  "Catatan maksimal 500 karakter.",
);

const registrationAtSchema = z
  .string()
  .datetime({
    offset: true,
    message: "Waktu pendaftaran harus berupa tanggal ISO 8601 dengan zona waktu.",
  });

const quotaSchema = z.preprocess(
  (value) => (value === "" || value === null ? null : value),
  z.coerce.number().int("Kuota harus bilangan bulat.").nullable().optional(),
);

const sortOrderSchema = z.coerce.number().int().min(0).max(999);

export const eventListQuerySchema = z
  .object({
    status: z
      .enum(EVENT_STATUSES, { message: "Status event tidak valid." })
      .optional(),
    category: categorySchema.optional(),
    search: z
      .string()
      .trim()
      .max(100, "Pencarian maksimal 100 karakter.")
      .optional(),
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["firstScheduleDate", "createdAt", "title"], {
        message: "Pengurutan tidak didukung.",
      })
      .default("firstScheduleDate"),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict()
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "Rentang tanggal tidak valid.",
    path: ["to"],
  });

export const eventCreateSchema = z
  .object({
    title: titleSchema,
    slug: optionalSlug,
    category: categorySchema,
    description: descriptionSchema,
    coverImageUrl: coverImageUrlSchema,
    isPublic: z.boolean().optional().default(true),
  })
  .strict();

export const eventUpdateSchema = z
  .object({
    title: titleSchema.optional(),
    slug: optionalSlug,
    category: categorySchema.optional(),
    description: descriptionSchema,
    coverImageUrl: coverImageUrlSchema,
    isPublic: z.boolean().optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.title !== undefined ||
      value.slug !== undefined ||
      value.category !== undefined ||
      value.description !== undefined ||
      value.coverImageUrl !== undefined ||
      value.isPublic !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const eventPublishSchema = z
  .object({
    confirmScheduleReviewed: z.boolean().optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict();

export const eventCancelSchema = z
  .object({
    reason: z.preprocess(
      (value) => (value === "" || value === null ? undefined : value),
      reasonSchema.optional(),
    ),
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict();

export const eventScheduleCreateSchema = z
  .object({
    title: scheduleTitleSchema,
    scheduleDate: scheduleDateSchema,
    startTime: timeFormatSchema,
    endTime: timeFormatSchema,
    location: scheduleLocationSchema,
    notes: scheduleNotesSchema,
    sortOrder: sortOrderSchema.optional(),
  })
  .strict();

export const eventScheduleUpdateSchema = z
  .object({
    title: scheduleTitleSchema,
    scheduleDate: scheduleDateSchema.optional(),
    startTime: timeFormatSchema.optional(),
    endTime: timeFormatSchema.optional(),
    location: scheduleLocationSchema.optional(),
    notes: scheduleNotesSchema,
    sortOrder: sortOrderSchema.optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.title !== undefined ||
      value.scheduleDate !== undefined ||
      value.startTime !== undefined ||
      value.endTime !== undefined ||
      value.location !== undefined ||
      value.notes !== undefined ||
      value.sortOrder !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const eventRegistrationUpdateSchema = z
  .object({
    opensAt: registrationAtSchema,
    closesAt: registrationAtSchema,
    quota: quotaSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict();

export const eventRegistrationCloseSchema = z
  .object({
    reason: optionalReasonSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict();

export const eventRegistrationOpenSchema = z
  .object({
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict();

export const eventParticipantListQuerySchema = z
  .object({
    status: z
      .enum(EVENT_PARTICIPANT_STATUSES, {
        message: "Status peserta tidak valid.",
      })
      .optional(),
    search: z
      .string()
      .trim()
      .max(100, "Pencarian maksimal 100 karakter.")
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const eventParticipantCreateSchema = z
  .object({
    memberId: optionalUuid,
    externalName: z.preprocess(
      (value) => (value === "" ? null : value),
      z
        .string()
        .trim()
        .min(2, "Nama peserta wajib diisi.")
        .max(100, "Nama peserta maksimal 100 karakter.")
        .nullable()
        .optional(),
    ),
    externalEmail: optionalEmail,
    externalPhone: optionalPhone,
    externalOrigin: nullableText(
      100,
      "Asal peserta maksimal 100 karakter.",
    ),
    status: z
      .enum(["REGISTERED", "CONFIRMED"], {
        message: "Status awal peserta tidak valid.",
      })
      .optional(),
    notes: nullableText(500, "Catatan maksimal 500 karakter."),
  })
  .strict();

export const eventParticipantStatusUpdateSchema = z
  .object({
    status: z.enum(EVENT_PARTICIPANT_STATUSES, {
      message: "Status peserta tidak valid.",
    }),
    reason: optionalReasonSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema.optional(),
  })
  .strict();

export const eventPublicListQuerySchema = z
  .object({
    category: categorySchema.optional(),
    month: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Bulan harus berformat YYYY-MM.")
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(24).default(12),
  })
  .strict();

export const eventPublicRegistrationSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama lengkap wajib diisi (2–100 karakter).")
      .max(100, "Nama lengkap wajib diisi (2–100 karakter)."),
    email: optionalEmail,
    phone: optionalPhone,
    origin: nullableText(100, "Asal peserta maksimal 100 karakter."),
    memberNumber: z.preprocess(
      (value) => (value === "" || value === null ? null : value),
      z
        .string()
        .trim()
        .max(10, "Nomor anggota tidak valid.")
        .nullable()
        .optional(),
    ),
    notes: nullableText(500, "Catatan maksimal 500 karakter."),
    consent: z.literal(true, {
      message: "Persetujuan pemrosesan data wajib dicentang.",
    }),
  })
  .strict();

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type EventStatus = (typeof EVENT_STATUSES)[number];
export type EventParticipantStatus =
  (typeof EVENT_PARTICIPANT_STATUSES)[number];

export type EventListQuery = z.infer<typeof eventListQuerySchema>;
export type EventCreateInput = z.infer<typeof eventCreateSchema>;
export type EventUpdateInput = z.infer<typeof eventUpdateSchema>;
export type EventPublishInput = z.infer<typeof eventPublishSchema>;
export type EventCancelInput = z.infer<typeof eventCancelSchema>;
export type EventScheduleCreateInput = z.infer<
  typeof eventScheduleCreateSchema
>;
export type EventScheduleUpdateInput = z.infer<
  typeof eventScheduleUpdateSchema
>;
export type EventRegistrationUpdateInput = z.infer<
  typeof eventRegistrationUpdateSchema
>;
export type EventRegistrationCloseInput = z.infer<
  typeof eventRegistrationCloseSchema
>;
export type EventRegistrationOpenInput = z.infer<
  typeof eventRegistrationOpenSchema
>;
export type EventParticipantListQuery = z.infer<
  typeof eventParticipantListQuerySchema
>;
export type EventParticipantCreateInput = z.infer<
  typeof eventParticipantCreateSchema
>;
export type EventParticipantStatusUpdateInput = z.infer<
  typeof eventParticipantStatusUpdateSchema
>;
export type EventPublicListQuery = z.infer<typeof eventPublicListQuerySchema>;
export type EventPublicRegistrationInput = z.infer<
  typeof eventPublicRegistrationSchema
>;
