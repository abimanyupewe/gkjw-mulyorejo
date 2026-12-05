import { z } from "zod";

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().url().optional(),
);

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

const optionalSecret = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(32).optional(),
);

const base64Key = z.string().refine(
  (value) => {
    try {
      return Buffer.from(value, "base64").length === 32;
    } catch {
      return false;
    }
  },
  "BACKUP_ENCRYPTION_KEY harus base64 dari 32 byte.",
);

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    NEXT_PUBLIC_APP_URL: z.string().url(),
    DATABASE_URL: z.string().url(),
    DIRECT_URL: optionalUrl,

    AUTH_SECRET: z.string().min(32),
    AUTH_URL: z.string().url(),

    RESEND_API_KEY: z.string().min(1),
    EMAIL_FROM: z.string().min(3),
    EMAIL_REPLY_TO: optionalString,

    CLOUDINARY_CLOUD_NAME: z.string().min(1),
    CLOUDINARY_API_KEY: z.string().min(1),
    CLOUDINARY_API_SECRET: z.string().min(1),

    UPSTASH_REDIS_REST_URL: z.string().url(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

    MONITORING_INGEST_TOKEN: z.string().min(32),
    CRON_SECRET: optionalSecret,
    IP_HASH_SECRET: z.string().regex(/^[a-f0-9]{64}$/i),

    SENTRY_DSN: optionalUrl,

    BACKUP_ENABLED: booleanString,
    BACKUP_ENCRYPTION_KEY: base64Key.optional(),
    BACKUP_KEY_VERSION: z.coerce.number().int().positive().default(1),
    BACKUP_ARCHIVE_ENDPOINT: optionalUrl,
    BACKUP_ARCHIVE_REGION: optionalString,
    BACKUP_ARCHIVE_BUCKET: optionalString,
    BACKUP_ARCHIVE_ACCESS_KEY_ID: optionalString,
    BACKUP_ARCHIVE_SECRET_ACCESS_KEY: optionalString,
  })
  .superRefine((value, ctx) => {
    if (!value.BACKUP_ENABLED) {
      return;
    }

    const requiredBackupFields = [
      "BACKUP_ENCRYPTION_KEY",
      "BACKUP_ARCHIVE_ENDPOINT",
      "BACKUP_ARCHIVE_REGION",
      "BACKUP_ARCHIVE_BUCKET",
      "BACKUP_ARCHIVE_ACCESS_KEY_ID",
      "BACKUP_ARCHIVE_SECRET_ACCESS_KEY",
    ] as const;

    for (const field of requiredBackupFields) {
      if (!value[field]) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${field} wajib diisi saat BACKUP_ENABLED=true.`,
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;
