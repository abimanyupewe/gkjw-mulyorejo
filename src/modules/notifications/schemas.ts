import { z } from "zod";
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_DELIVERY_STATUSES,
  NOTIFICATION_EVENT_TYPES,
  NOTIFICATION_RECIPIENT_TYPES,
} from "./constants";

const uuidSchema = z.string().uuid("ID tidak valid.");
const expectedUpdatedAtSchema = z
  .string()
  .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." });

const booleanQuery = z.preprocess((value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean().optional());

const paginationShape = {
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
};

const linkSchema = z
  .string()
  .trim()
  .max(1000, "Tautan notifikasi maksimal 1.000 karakter.")
  .refine(
    (value) =>
      (value.startsWith("/") && !value.startsWith("//")) ||
      value.startsWith("https://"),
    "Tautan notifikasi tidak valid.",
  );

const optionalLink = z.preprocess(
  (value) => (value === "" || value === null ? null : value),
  linkSchema.nullable().optional(),
);

const optionalText = (max: number, message: string) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().trim().max(max, message).nullable().optional(),
  );

export const notificationListQuerySchema = z
  .object({
    unreadOnly: booleanQuery.default(false),
    eventType: z.enum(NOTIFICATION_EVENT_TYPES).optional(),
    ...paginationShape,
    sort: z.literal("createdAt").optional().default("createdAt"),
    order: z.enum(["asc", "desc"]).optional().default("desc"),
  })
  .strict();

export const notificationPreferencesUpdateSchema = z
  .object({
    preferences: z
      .array(
        z
          .object({
            eventType: z
              .string()
              .trim()
              .min(3, "Event notifikasi tidak valid.")
              .max(50, "Event notifikasi tidak valid."),
            inAppEnabled: z.boolean(),
            emailEnabled: z.boolean(),
          })
          .strict(),
      )
      .min(1, "Pilih minimal satu preferensi.")
      .max(100, "Maksimal 100 preferensi per permintaan."),
  })
  .strict();

export const manualNotificationSendSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Judul notifikasi wajib diisi (3–150 karakter).")
      .max(150, "Judul notifikasi wajib diisi (3–150 karakter)."),
    body: z
      .string()
      .trim()
      .min(10, "Isi notifikasi wajib diisi (10–2.000 karakter).")
      .max(2_000, "Isi notifikasi wajib diisi (10–2.000 karakter)."),
    linkUrl: optionalLink,
    channels: z
      .array(z.enum(NOTIFICATION_CHANNELS))
      .min(1, "Pilih minimal satu kanal.")
      .max(2, "Pilih minimal satu kanal.")
      .refine((values) => new Set(values).size === values.length, {
        message: "Kanal tidak boleh duplikat.",
      }),
    recipientType: z.enum(["ALL_CMS", "ROLE", "USERS"] as const, {
      message: "Tipe penerima tidak valid.",
    }),
    roleCodes: z
      .array(z.string().trim().min(1).max(50))
      .max(12, "Maksimal 12 role.")
      .optional()
      .default([]),
    userIds: z
      .array(uuidSchema)
      .max(50, "Maksimal 50 pengguna.")
      .optional()
      .default([]),
    confirmText: z
      .preprocess(
        (value) => (value === "" || value === null ? null : value),
        z.string().trim().max(10).nullable().optional(),
      )
      .optional()
      .default(null),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.recipientType === "ROLE" && value.roleCodes.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["roleCodes"],
        message: "Pilih minimal satu role.",
      });
    }

    if (value.recipientType === "USERS" && value.userIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["userIds"],
        message: "Pilih minimal satu pengguna.",
      });
    }
  });

const templateCodeSchema = z
  .string()
  .trim()
  .min(3, "Kode template tidak valid atau sudah dipakai.")
  .max(50, "Kode template tidak valid atau sudah dipakai.")
  .regex(/^[A-Z][A-Z0-9_]{2,49}$/, "Kode template tidak valid atau sudah dipakai.");

export const notificationTemplateCreateSchema = z
  .object({
    code: templateCodeSchema,
    channel: z.enum(NOTIFICATION_CHANNELS, {
      message: "Kanal template tidak valid.",
    }),
    name: z
      .string()
      .trim()
      .min(3, "Nama template wajib diisi (3–100 karakter).")
      .max(100, "Nama template wajib diisi (3–100 karakter)."),
    subject: optionalText(150, "Subjek template wajib diisi (3–150 karakter)."),
    body: z
      .string()
      .trim()
      .min(10, "Isi template wajib diisi (10–5.000 karakter).")
      .max(5_000, "Isi template wajib diisi (10–5.000 karakter)."),
    isActive: z.boolean().optional().default(true),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      value.channel === "EMAIL" &&
      (!value.subject || value.subject.length < 3)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["subject"],
        message: "Subjek template wajib diisi (3–150 karakter).",
      });
    }
  });

export const notificationTemplateUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Nama template wajib diisi (3–100 karakter).")
      .max(100, "Nama template wajib diisi (3–100 karakter).")
      .optional(),
    subject: optionalText(150, "Subjek template wajib diisi (3–150 karakter)."),
    body: z
      .string()
      .trim()
      .min(10, "Isi template wajib diisi (10–5.000 karakter).")
      .max(5_000, "Isi template wajib diisi (10–5.000 karakter).")
      .optional(),
    isActive: z.boolean().optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.subject !== undefined ||
      value.body !== undefined ||
      value.isActive !== undefined,
    {
      message: "Tidak ada data yang diubah.",
      path: ["_root"],
    },
  );

export const notificationTemplatePreviewSchema = z
  .object({
    variables: z
      .record(
        z.string().trim().min(1).max(50),
        z.string().max(2_000).nullable(),
      )
      .optional()
      .default({}),
  })
  .strict();

export const notificationTemplateTestSchema = z
  .object({
    email: z.preprocess(
      (value) => (value === "" || value === null ? undefined : value),
      z.string().trim().email("Email tidak valid.").max(254).optional(),
    ),
  })
  .strict()
  .optional()
  .default({});

export const notificationTemplateListQuerySchema = z
  .object({
    channel: z.enum(NOTIFICATION_CHANNELS).optional(),
    isActive: booleanQuery,
    search: z.string().trim().max(100).optional(),
    ...paginationShape,
  })
  .strict();

export const notificationRuleListQuerySchema = z
  .object({
    isActive: booleanQuery,
    ...paginationShape,
  })
  .strict();

export const notificationRuleUpdateSchema = z
  .object({
    isActive: z.boolean().optional(),
    channels: z
      .array(z.enum(NOTIFICATION_CHANNELS))
      .min(1, "Pilih minimal satu kanal.")
      .max(2, "Pilih minimal satu kanal.")
      .refine((values) => new Set(values).size === values.length, {
        message: "Kanal tidak boleh duplikat.",
      })
      .optional(),
    recipientType: z
      .enum(NOTIFICATION_RECIPIENT_TYPES, {
        message: "Tipe penerima tidak valid.",
      })
      .optional(),
    roleCodes: z
      .array(z.string().trim().min(1).max(50))
      .max(12, "Maksimal 12 role.")
      .optional(),
    userIds: z.array(uuidSchema).max(50, "Maksimal 50 pengguna.").optional(),
    conditions: z
      .record(z.string(), z.unknown())
      .refine((value) => JSON.stringify(value).length <= 1_024, {
        message: "Kondisi rule tidak valid.",
      })
      .optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.isActive !== undefined ||
      value.channels !== undefined ||
      value.recipientType !== undefined ||
      value.roleCodes !== undefined ||
      value.userIds !== undefined ||
      value.conditions !== undefined,
    {
      message: "Tidak ada data yang diubah.",
      path: ["_root"],
    },
  );

export const notificationDeliveryLogQuerySchema = z
  .object({
    channel: z.enum(NOTIFICATION_CHANNELS).optional(),
    status: z.enum(NOTIFICATION_DELIVERY_STATUSES).optional(),
    eventType: z.enum(NOTIFICATION_EVENT_TYPES).optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    ...paginationShape,
  })
  .strict()
  .refine(
    (value) =>
      !value.dateFrom ||
      !value.dateTo ||
      value.dateFrom <= value.dateTo,
    {
      message: "Rentang tanggal tidak valid.",
      path: ["dateTo"],
    },
  );

export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;
export type NotificationPreferencesUpdateInput = z.infer<
  typeof notificationPreferencesUpdateSchema
>;
export type ManualNotificationSendInput = z.infer<
  typeof manualNotificationSendSchema
>;
export type NotificationTemplateCreateInput = z.infer<
  typeof notificationTemplateCreateSchema
>;
export type NotificationTemplateUpdateInput = z.infer<
  typeof notificationTemplateUpdateSchema
>;
export type NotificationTemplatePreviewInput = z.infer<
  typeof notificationTemplatePreviewSchema
>;
export type NotificationTemplateTestInput = z.infer<
  typeof notificationTemplateTestSchema
>;
export type NotificationTemplateListQuery = z.infer<
  typeof notificationTemplateListQuerySchema
>;
export type NotificationRuleListQuery = z.infer<
  typeof notificationRuleListQuerySchema
>;
export type NotificationRuleUpdateInput = z.infer<
  typeof notificationRuleUpdateSchema
>;
export type NotificationDeliveryLogQuery = z.infer<
  typeof notificationDeliveryLogQuerySchema
>;
