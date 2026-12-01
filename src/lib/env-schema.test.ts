import { describe, expect, it } from "vitest";
import { envSchema } from "./env-schema";

const validEnv = {
  NODE_ENV: "test",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgresql://user:password@localhost:5432/gkjw",
  DIRECT_URL: "postgresql://user:password@localhost:5432/gkjw",
  AUTH_SECRET: "a".repeat(32),
  AUTH_URL: "http://localhost:3000",
  RESEND_API_KEY: "test-key",
  EMAIL_FROM: "noreply@example.com",
  EMAIL_REPLY_TO: "secretariat@example.com",
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-api-key",
  CLOUDINARY_API_SECRET: "test-api-secret",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "test-token",
  MONITORING_INGEST_TOKEN: "m".repeat(32),
  IP_HASH_SECRET: "f".repeat(64),
  BACKUP_ENABLED: "false",
  BACKUP_KEY_VERSION: "1",
};

const backupEnv = {
  ...validEnv,
  BACKUP_ENABLED: "true",
  BACKUP_ENCRYPTION_KEY: Buffer.alloc(32).toString("base64"),
  BACKUP_ARCHIVE_ENDPOINT: "https://archive.example.com",
  BACKUP_ARCHIVE_REGION: "auto",
  BACKUP_ARCHIVE_BUCKET: "gkjw-backups",
  BACKUP_ARCHIVE_ACCESS_KEY_ID: "access-key",
  BACKUP_ARCHIVE_SECRET_ACCESS_KEY: "secret-key",
};

describe("envSchema", () => {
  it("menerima konfigurasi backup nonaktif tanpa kredensial arsip", () => {
    const result = envSchema.safeParse(validEnv);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.BACKUP_ENABLED).toBe(false);
    }
  });

  it("menerima konfigurasi backup aktif yang lengkap", () => {
    const result = envSchema.safeParse(backupEnv);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.BACKUP_ENABLED).toBe(true);
    }
  });

  it("menolak backup aktif tanpa kredensial arsip", () => {
    const result = envSchema.safeParse({
      ...validEnv,
      BACKUP_ENABLED: "true",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("BACKUP_ENCRYPTION_KEY");
      expect(paths).toContain("BACKUP_ARCHIVE_ENDPOINT");
    }
  });
});
