import { describe, expect, it } from "vitest";
import {
  manualNotificationSendSchema,
  notificationDeliveryLogQuerySchema,
  notificationListQuerySchema,
  notificationPreferencesUpdateSchema,
  notificationRuleUpdateSchema,
  notificationTemplateCreateSchema,
  notificationTemplatePreviewSchema,
  notificationTemplateUpdateSchema,
} from "./schemas";

const UUID = "018f0000-0000-7000-8000-000000000001";

describe("notification list and preferences schemas", () => {
  it("menerima query daftar notifikasi dengan default", () => {
    const result = notificationListQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    expect(result.data?.page).toBe(1);
    expect(result.data?.limit).toBe(20);
    expect(result.data?.unreadOnly).toBe(false);
    expect(result.data?.order).toBe("desc");
  });

  it("menolak event tipe tidak dikenal", () => {
    const result = notificationListQuerySchema.safeParse({
      eventType: "UNKNOWN_EVENT",
    });

    expect(result.success).toBe(false);
  });

  it("menerima preferensi opsional", () => {
    const result = notificationPreferencesUpdateSchema.safeParse({
      preferences: [
        {
          eventType: "EVENT_SCHEDULE_UPDATED",
          inAppEnabled: true,
          emailEnabled: false,
        },
      ],
    });

    expect(result.success).toBe(true);
  });
});

describe("manual notification schema", () => {
  it("menerima notifikasi manual valid", () => {
    const result = manualNotificationSendSchema.safeParse({
      title: "Rapat majelis",
      body: "Rapat majelis digelar Jumat pukul 19.00 di ruang rapat.",
      linkUrl: "/cms/events/0193",
      channels: ["IN_APP", "EMAIL"],
      recipientType: "ROLE",
      roleCodes: ["admin_gereja"],
      userIds: [],
      confirmText: null,
    });

    expect(result.success).toBe(true);
  });

  it("menolak link javascript", () => {
    const result = manualNotificationSendSchema.safeParse({
      title: "Rapat majelis",
      body: "Rapat majelis digelar Jumat pukul 19.00.",
      linkUrl: "javascript:alert(1)",
      channels: ["IN_APP"],
      recipientType: "ALL_CMS",
    });

    expect(result.success).toBe(false);
  });

  it("mewajibkan role untuk tipe ROLE", () => {
    const result = manualNotificationSendSchema.safeParse({
      title: "Rapat majelis",
      body: "Rapat majelis digelar Jumat pukul 19.00.",
      channels: ["IN_APP"],
      recipientType: "ROLE",
      roleCodes: [],
    });

    expect(result.success).toBe(false);
  });

  it("mewajibkan pengguna untuk tipe USERS", () => {
    const result = manualNotificationSendSchema.safeParse({
      title: "Rapat majelis",
      body: "Rapat majelis digelar Jumat pukul 19.00.",
      channels: ["IN_APP"],
      recipientType: "USERS",
      userIds: [],
    });

    expect(result.success).toBe(false);
  });

  it("menolak kanal duplikat", () => {
    const result = manualNotificationSendSchema.safeParse({
      title: "Rapat majelis",
      body: "Rapat majelis digelar Jumat pukul 19.00.",
      channels: ["EMAIL", "EMAIL"],
      recipientType: "ALL_CMS",
    });

    expect(result.success).toBe(false);
  });
});

describe("notification template schemas", () => {
  it("menerima template email valid", () => {
    const result = notificationTemplateCreateSchema.safeParse({
      code: "EVENT_CANCELLED",
      channel: "EMAIL",
      name: "Event dibatalkan",
      subject: "{{entityName}} dibatalkan",
      body: "Halo {{recipientName}}, {{entityName}} dibatalkan.",
      isActive: true,
    });

    expect(result.success).toBe(true);
  });

  it("menolak template email tanpa subjek", () => {
    const result = notificationTemplateCreateSchema.safeParse({
      code: "EVENT_CANCELLED",
      channel: "EMAIL",
      name: "Event dibatalkan",
      body: "Halo {{recipientName}}, event dibatalkan.",
    });

    expect(result.success).toBe(false);
  });

  it("menolak kode template huruf kecil", () => {
    const result = notificationTemplateCreateSchema.safeParse({
      code: "event_cancelled",
      channel: "IN_APP",
      name: "Event dibatalkan",
      body: "Event dibatalkan pada hari ini.",
    });

    expect(result.success).toBe(false);
  });

  it("menerima update partial dengan expectedUpdatedAt", () => {
    const result = notificationTemplateUpdateSchema.safeParse({
      body: "Isi template yang baru dan lebih panjang.",
      expectedUpdatedAt: "2026-11-28T08:00:00.000Z",
    });

    expect(result.success).toBe(true);
  });

  it("menolak update tanpa perubahan", () => {
    const result = notificationTemplateUpdateSchema.safeParse({
      expectedUpdatedAt: "2026-11-28T08:00:00.000Z",
    });

    expect(result.success).toBe(false);
  });

  it("menerima preview dengan variabel", () => {
    const result = notificationTemplatePreviewSchema.safeParse({
      variables: {
        recipientName: "Budi",
        entityName: "Ibadah Minggu",
      },
    });

    expect(result.success).toBe(true);
  });
});

describe("notification rule and delivery schemas", () => {
  it("menerima update rule role", () => {
    const result = notificationRuleUpdateSchema.safeParse({
      channels: ["IN_APP", "EMAIL"],
      recipientType: "ROLE",
      roleCodes: ["admin_gereja"],
      userIds: [],
      conditions: {},
      expectedUpdatedAt: "2026-11-28T08:00:00.000Z",
    });

    expect(result.success).toBe(true);
  });

  it("menolak rule tanpa kanal", () => {
    const result = notificationRuleUpdateSchema.safeParse({
      channels: [],
      expectedUpdatedAt: "2026-11-28T08:00:00.000Z",
    });

    expect(result.success).toBe(false);
  });

  it("menolak kondisi rule lebih dari 1 KB", () => {
    const result = notificationRuleUpdateSchema.safeParse({
      conditions: { value: "x".repeat(1_100) },
      expectedUpdatedAt: "2026-11-28T08:00:00.000Z",
    });

    expect(result.success).toBe(false);
  });

  it("menerima query delivery log", () => {
    const result = notificationDeliveryLogQuerySchema.safeParse({
      channel: "EMAIL",
      status: "FAILED",
      eventType: "BACKUP_FAILED",
      dateFrom: "2026-11-01",
      dateTo: "2026-11-30",
      page: "2",
      limit: "50",
    });

    expect(result.success).toBe(true);
  });

  it("menolak rentang tanggal terbalik", () => {
    const result = notificationDeliveryLogQuerySchema.safeParse({
      dateFrom: "2026-11-30",
      dateTo: "2026-11-01",
    });

    expect(result.success).toBe(false);
  });

  it("menerima id pengguna UUID pada rule", () => {
    const result = notificationRuleUpdateSchema.safeParse({
      recipientType: "USERS",
      userIds: [UUID],
      expectedUpdatedAt: "2026-11-28T08:00:00.000Z",
    });

    expect(result.success).toBe(true);
  });
});
