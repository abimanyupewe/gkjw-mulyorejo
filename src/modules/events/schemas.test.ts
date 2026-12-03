import { describe, expect, it } from "vitest";
import {
  eventCancelSchema,
  eventCreateSchema,
  eventListQuerySchema,
  eventParticipantCreateSchema,
  eventPublicRegistrationSchema,
  eventRegistrationUpdateSchema,
  eventScheduleCreateSchema,
  eventScheduleUpdateSchema,
  eventUpdateSchema,
} from "./schemas";

describe("event schemas", () => {
  it("accepts a valid event draft", () => {
    const result = eventCreateSchema.safeParse({
      title: "Retret Pemuda 2026",
      category: "PENDIDIKAN",
      description: "Retret tahunan pemuda jemaat.",
      coverImageUrl: "https://cdn.example/events/retret-2026.jpg",
    });

    expect(result.success).toBe(true);
    expect(result.data?.isPublic).toBe(true);
  });

  it("rejects an invalid slug", () => {
    const result = eventCreateSchema.safeParse({
      title: "Retret Pemuda 2026",
      slug: "Retret Pemuda",
      category: "PENDIDIKAN",
    });

    expect(result.success).toBe(false);
  });

  it("requires expectedUpdatedAt and a change on update", () => {
    expect(
      eventUpdateSchema.safeParse({
        title: "Retret Pemuda 2026",
      }).success,
    ).toBe(false);

    expect(
      eventUpdateSchema.safeParse({
        expectedUpdatedAt: "2026-12-03T00:00:00.000Z",
      }).success,
    ).toBe(false);

    expect(
      eventUpdateSchema.safeParse({
        title: "Retret Pemuda 2027",
        expectedUpdatedAt: "2026-12-03T00:00:00.000Z",
      }).success,
    ).toBe(true);
  });

  it("requires a cancellation reason", () => {
    expect(eventCancelSchema.safeParse({ reason: "pendek" }).success).toBe(
      false,
    );

    expect(
      eventCancelSchema.safeParse({
        reason: "Lokasi tidak tersedia dan panitia membatalkan kegiatan.",
      }).success,
    ).toBe(true);
  });
});

describe("event schedule schemas", () => {
  it("accepts a valid schedule", () => {
    const result = eventScheduleCreateSchema.safeParse({
      title: "Sesi Pembukaan",
      scheduleDate: "2026-12-18",
      startTime: "16:00",
      endTime: "20:00",
      location: "Wisma Retret Malang",
      notes: "Peserta berkumpul 15:30.",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an invalid calendar date", () => {
    const result = eventScheduleCreateSchema.safeParse({
      scheduleDate: "2026-02-30",
      startTime: "16:00",
      endTime: "20:00",
      location: "Wisma Retret Malang",
    });

    expect(result.success).toBe(false);
  });

  it("requires expectedUpdatedAt on schedule update", () => {
    const result = eventScheduleUpdateSchema.safeParse({
      startTime: "17:00",
    });

    expect(result.success).toBe(false);
  });
});

describe("event registration schemas", () => {
  it("accepts a timezone-aware registration period", () => {
    const result = eventRegistrationUpdateSchema.safeParse({
      opensAt: "2026-11-27T08:00:00+07:00",
      closesAt: "2026-12-15T23:59:00+07:00",
      quota: 60,
    });

    expect(result.success).toBe(true);
    expect(result.data?.quota).toBe(60);
  });

  it("treats an empty quota as unlimited", () => {
    const result = eventRegistrationUpdateSchema.safeParse({
      opensAt: "2026-11-27T08:00:00+07:00",
      closesAt: "2026-12-15T23:59:00+07:00",
      quota: "",
    });

    expect(result.success).toBe(true);
    expect(result.data?.quota).toBeNull();
  });
});

describe("event participant schemas", () => {
  it("accepts a member participant", () => {
    const result = eventParticipantCreateSchema.safeParse({
      memberId: "00000000-0000-4000-8000-000000000001",
      status: "CONFIRMED",
    });

    expect(result.success).toBe(true);
  });

  it("requires consent for public registration", () => {
    const result = eventPublicRegistrationSchema.safeParse({
      fullName: "Yohana Putri",
      email: "yohana@example.com",
      consent: false,
    });

    expect(result.success).toBe(false);
  });
});

describe("event list query", () => {
  it("accepts supported filters", () => {
    const result = eventListQuerySchema.safeParse({
      status: "PUBLISHED",
      category: "SOSIAL",
      from: "2026-12-01",
      to: "2026-12-31",
      sort: "firstScheduleDate",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an inverted date range", () => {
    const result = eventListQuerySchema.safeParse({
      from: "2026-12-31",
      to: "2026-12-01",
    });

    expect(result.success).toBe(false);
  });
});
