import { describe, expect, it } from "vitest";
import {
  worshipAttendanceCreateSchema,
  worshipAttendanceUpdateSchema,
  worshipCategoryCreateSchema,
  worshipCategoryUpdateSchema,
  worshipOfficerCreateSchema,
  worshipPublicQuerySchema,
  worshipReportExportQuerySchema,
  worshipScheduleCreateSchema,
  worshipScheduleUpdateSchema,
} from "./schemas";

describe("worship category schemas", () => {
  it("accepts a valid category", () => {
    const result = worshipCategoryCreateSchema.safeParse({
      code: "IBADAH_MINGGU",
      name: "Ibadah Minggu",
      description: "Ibadah umum hari Minggu.",
      defaultDay: 7,
      defaultTime: "07:00",
      sortOrder: 10,
    });

    expect(result.success).toBe(true);
  });

  it("rejects lowercase category code", () => {
    const result = worshipCategoryCreateSchema.safeParse({
      code: "ibadah_minggu",
      name: "Ibadah Minggu",
    });

    expect(result.success).toBe(false);
  });

  it("rejects empty category update", () => {
    const result = worshipCategoryUpdateSchema.safeParse({});

    expect(result.success).toBe(false);
  });
});

describe("worship schedule schemas", () => {
  it("accepts a valid schedule", () => {
    const result = worshipScheduleCreateSchema.safeParse({
      categoryId: "00000000-0000-4000-8000-000000000001",
      serviceDate: "2026-12-06",
      startTime: "07:00",
      endTime: "09:00",
      location: "Gereja GKJW Mulyorejo",
      theme: "Hidup dalam kasih",
      notes: "Latihan pukul 06.30.",
    });

    expect(result.success).toBe(true);
  });

  it("allows an end time after 21:00 when the start time is valid", () => {
    const result = worshipScheduleCreateSchema.safeParse({
      categoryId: "00000000-0000-4000-8000-000000000001",
      serviceDate: "2026-12-06",
      startTime: "20:00",
      endTime: "22:00",
      location: "Gereja",
      theme: "Hidup dalam kasih",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an invalid calendar date", () => {
    const result = worshipScheduleCreateSchema.safeParse({
      categoryId: "00000000-0000-4000-8000-000000000001",
      serviceDate: "2026-02-30",
      startTime: "07:00",
      endTime: "09:00",
      location: "Gereja",
      theme: "Hidup dalam kasih",
    });

    expect(result.success).toBe(false);
  });

  it("requires expectedUpdatedAt and a change on update", () => {
    expect(
      worshipScheduleUpdateSchema.safeParse({
        expectedUpdatedAt: "2026-12-03T00:00:00.000Z",
      }).success,
    ).toBe(false);

    expect(
      worshipScheduleUpdateSchema.safeParse({
        theme: "Tema baru",
      }).success,
    ).toBe(false);

    expect(
      worshipScheduleUpdateSchema.safeParse({
        theme: "Tema baru",
        expectedUpdatedAt: "2026-12-03T00:00:00.000Z",
      }).success,
    ).toBe(true);
  });
});

describe("worship officer schema", () => {
  it("accepts an external officer with reason", () => {
    const result = worshipOfficerCreateSchema.safeParse({
      role: "PENGKHOTBAH",
      externalName: "Pdt. Tamu",
      externalOrigin: "GKJW Surabaya",
      externalContact: "+6281234567890",
      reason: "Pengganti pengkhotbah berhalangan.",
    });

    expect(result.success).toBe(true);
  });

  it("accepts an internal officer", () => {
    const result = worshipOfficerCreateSchema.safeParse({
      role: "LITURGI",
      memberId: "00000000-0000-4000-8000-000000000001",
    });

    expect(result.success).toBe(true);
  });
});

describe("worship attendance schemas", () => {
  it("accepts zero attendance", () => {
    const result = worshipAttendanceCreateSchema.safeParse({
      memberCount: 0,
      guestCount: 0,
    });

    expect(result.success).toBe(true);
  });

  it("rejects negative attendance", () => {
    const result = worshipAttendanceCreateSchema.safeParse({
      memberCount: -1,
      guestCount: 0,
    });

    expect(result.success).toBe(false);
  });

  it("requires expectedUpdatedAt on update", () => {
    const result = worshipAttendanceUpdateSchema.safeParse({
      memberCount: 10,
    });

    expect(result.success).toBe(false);
  });
});

describe("worship report and public schemas", () => {
  it("defaults report export to CSV", () => {
    const result = worshipReportExportQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    expect(result.data?.format).toBe("CSV");
  });

  it("rejects unsupported export format", () => {
    const result = worshipReportExportQuerySchema.safeParse({
      format: "DOCX",
    });

    expect(result.success).toBe(false);
  });

  it("limits public schedule results to 50", () => {
    const result = worshipPublicQuerySchema.safeParse({ limit: "51" });

    expect(result.success).toBe(false);
  });
});
