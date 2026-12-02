import { describe, expect, it } from "vitest";
import {
  hashFilter,
  maskIdentifier,
  sanitizeActorLabel,
  sanitizeChanges,
  sanitizeMetadata,
} from "./sanitize";

const HEX_64 = /^[a-f0-9]{64}$/;

describe("audit sanitizer", () => {
  it("menyamarkan field sensitif tanpa menyimpan nilai", () => {
    const [change] = sanitizeChanges([
      {
        fieldName: "nik",
        oldValue: "3578000000000001",
        newValue: "3578000000000002",
      },
    ]);

    expect(change).toMatchObject({
      fieldName: "nik",
      oldValue: null,
      newValue: null,
      isSensitive: true,
    });
    expect(change.valueHash).toMatch(HEX_64);
  });

  it("menyimpan ringkasan dan hash untuk nilai panjang", () => {
    const [change] = sanitizeChanges([
      {
        fieldName: "notes",
        oldValue: null,
        newValue: "x".repeat(2_500),
      },
    ]);

    expect(change.isSensitive).toBe(false);
    expect(change.newValue?.length).toBeLessThanOrEqual(501);
    expect(change.valueHash).toMatch(HEX_64);
  });

  it("membuang metadata di luar allowlist dan menandai pemotongan", () => {
    const result = sanitizeMetadata({
      reason: "uji",
      source: "unit-test",
      email: "budi@example.com",
      note: "x".repeat(5_000),
    });

    expect(result.metadata).toMatchObject({
      reason: "uji",
      source: "unit-test",
    });
    expect(result.metadata).not.toHaveProperty("email");
    expect(result.metadata).not.toHaveProperty("note");
    expect(result.truncated).toBe(true);
    expect(Buffer.byteLength(JSON.stringify(result.metadata), "utf8")).toBeLessThanOrEqual(
      4096,
    );
  });

  it("membuat hash filter yang stabil tanpa memedulikan urutan key", () => {
    expect(hashFilter({ action: "AUTH_LOGIN_SUCCESS", module: "auth" })).toBe(
      hashFilter({ module: "auth", action: "AUTH_LOGIN_SUCCESS" }),
    );
  });

  it("menyamarkan identifier dan memberi fallback label sistem", () => {
    expect(maskIdentifier("budi@example.com")).toBe("b***@example.com");
    expect(maskIdentifier("Budi Santoso")).toBe("Bu***");
    expect(sanitizeActorLabel("  ")).toBe("Sistem");
  });
});
