import type { Prisma } from "../../src/generated/prisma/client";

type TemplateSeed = {
  code: string;
  channel: "IN_APP" | "EMAIL";
  name: string;
  subject: string | null;
  body: string;
  isMandatory: boolean;
};

type RuleSeed = {
  eventType: string;
  name: string;
  channels: string[];
  recipientType: "ALL_CMS" | "ROLE" | "USERS" | "MANDATORY";
  roleCodes: string[];
  userIds: string[];
  isMandatory: boolean;
};

export const notificationTemplateSeedData: TemplateSeed[] = [
  {
    code: "BACKUP_FAILED",
    channel: "IN_APP",
    name: "Backup gagal",
    subject: null,
    body: "Backup pada {{occurredAt}} gagal. Tindakan: {{action}}. Buka {{link}} untuk memeriksa.",
    isMandatory: true,
  },
  {
    code: "BACKUP_FAILED",
    channel: "EMAIL",
    name: "Backup gagal",
    subject: "Backup gagal — {{occurredAt}}",
    body: "Halo {{recipientName}},\n\nBackup pada {{occurredAt}} gagal.\n\nTindakan: {{action}}\n{{link}}\n\n{{churchName}}",
    isMandatory: true,
  },
  {
    code: "RESTORE_FAILED",
    channel: "IN_APP",
    name: "Restore gagal",
    subject: null,
    body: "Restore pada {{occurredAt}} gagal. Tindakan: {{action}}. Buka {{link}} untuk memeriksa.",
    isMandatory: true,
  },
  {
    code: "RESTORE_FAILED",
    channel: "EMAIL",
    name: "Restore gagal",
    subject: "Restore gagal — {{occurredAt}}",
    body: "Halo {{recipientName}},\n\nRestore pada {{occurredAt}} gagal.\n\nTindakan: {{action}}\n{{link}}\n\n{{churchName}}",
    isMandatory: true,
  },
  {
    code: "SYSTEM_ERROR_REPEATED",
    channel: "IN_APP",
    name: "Error sistem berulang",
    subject: null,
    body: "Error berulang terdeteksi pada {{occurredAt}}. Tindakan: {{action}}. Buka {{link}} untuk memeriksa.",
    isMandatory: true,
  },
  {
    code: "SYSTEM_ERROR_REPEATED",
    channel: "EMAIL",
    name: "Error sistem berulang",
    subject: "Error sistem berulang — {{occurredAt}}",
    body: "Halo {{recipientName}},\n\nError berulang terdeteksi pada {{occurredAt}}.\n\nTindakan: {{action}}\n{{link}}\n\n{{churchName}}",
    isMandatory: true,
  },
  {
    code: "ACCOUNT_INVITED",
    channel: "EMAIL",
    name: "Undangan akun",
    subject: "Aktivasi akun CMS {{churchName}}",
    body: "Halo {{recipientName}},\n\nAkun CMS Anda telah dibuat. Buka tautan berikut untuk mengaktifkan akun:\n{{link}}\n\nTautan berlaku 7 hari.\n\n{{churchName}}",
    isMandatory: true,
  },
  {
    code: "PASSWORD_RESET",
    channel: "EMAIL",
    name: "Reset password",
    subject: "Reset password akun {{churchName}}",
    body: "Halo {{recipientName}},\n\nBuka tautan berikut untuk mengatur ulang password:\n{{link}}\n\nTautan berlaku 60 menit. Abaikan email ini bila Anda tidak meminta reset password.\n\n{{churchName}}",
    isMandatory: true,
  },
  {
    code: "ROLE_CHANGED",
    channel: "IN_APP",
    name: "Role akun berubah",
    subject: null,
    body: "Role akun Anda diubah pada {{occurredAt}} oleh {{actorName}}. Buka {{link}} untuk melihat detail.",
    isMandatory: true,
  },
  {
    code: "ROLE_CHANGED",
    channel: "EMAIL",
    name: "Role akun berubah",
    subject: "Role akun Anda berubah",
    body: "Halo {{recipientName}},\n\nRole akun Anda diubah pada {{occurredAt}} oleh {{actorName}}.\n\n{{link}}\n\n{{churchName}}",
    isMandatory: true,
  },
  {
    code: "WORSHIP_UPDATED",
    channel: "IN_APP",
    name: "Jadwal ibadah diperbarui",
    subject: null,
    body: "{{entityName}} diperbarui pada {{occurredAt}}. Buka {{link}} untuk melihat jadwal terbaru.",
    isMandatory: false,
  },
  {
    code: "WORSHIP_CANCELLED",
    channel: "IN_APP",
    name: "Jadwal ibadah dibatalkan",
    subject: null,
    body: "{{entityName}} pada {{occurredAt}} dibatalkan. Buka {{link}} untuk melihat detail.",
    isMandatory: false,
  },
  {
    code: "WORSHIP_CANCELLED",
    channel: "EMAIL",
    name: "Jadwal ibadah dibatalkan",
    subject: "{{entityName}} dibatalkan",
    body: "Halo {{recipientName}},\n\n{{entityName}} pada {{occurredAt}} dibatalkan.\n\n{{link}}\n\n{{churchName}}",
    isMandatory: false,
  },
  {
    code: "EVENT_PUBLISHED",
    channel: "IN_APP",
    name: "Kegiatan dipublikasikan",
    subject: null,
    body: "{{entityName}} telah dipublikasikan pada {{occurredAt}}. Buka {{link}} untuk melihat detail kegiatan.",
    isMandatory: false,
  },
  {
    code: "EVENT_UPDATED",
    channel: "IN_APP",
    name: "Jadwal kegiatan diperbarui",
    subject: null,
    body: "{{entityName}} diperbarui pada {{occurredAt}}. Buka {{link}} untuk melihat jadwal terbaru.",
    isMandatory: false,
  },
  {
    code: "EVENT_CANCELLED",
    channel: "IN_APP",
    name: "Kegiatan dibatalkan",
    subject: null,
    body: "{{entityName}} dibatalkan pada {{occurredAt}}. Buka {{link}} untuk melihat detail.",
    isMandatory: false,
  },
  {
    code: "EVENT_CANCELLED",
    channel: "EMAIL",
    name: "Kegiatan dibatalkan",
    subject: "{{entityName}} dibatalkan",
    body: "Halo {{recipientName}},\n\n{{entityName}} dibatalkan pada {{occurredAt}}.\n\n{{link}}\n\n{{churchName}}",
    isMandatory: false,
  },
  {
    code: "EVENT_PARTICIPANT_SCHEDULE_CHANGED",
    channel: "EMAIL",
    name: "Perubahan jadwal kegiatan peserta",
    subject: "Perubahan jadwal {{entityName}}",
    body: "Halo {{recipientName}},\n\nJadwal {{entityName}} berubah. {{action}}\n\nBuka {{link}} untuk melihat jadwal terbaru.\n\n{{churchName}}",
    isMandatory: false,
  },
  {
    code: "EVENT_PARTICIPANT_CANCELLED",
    channel: "EMAIL",
    name: "Pembatalan kegiatan peserta",
    subject: "{{entityName}} dibatalkan",
    body: "Halo {{recipientName}},\n\n{{entityName}} dibatalkan. {{action}}\n\nBuka {{link}} untuk melihat detail.\n\n{{churchName}}",
    isMandatory: false,
  },
  {
    code: "EVENT_REGISTRATION_CONFIRMED",
    channel: "EMAIL",
    name: "Pendaftaran kegiatan berhasil",
    subject: "Pendaftaran {{entityName}} berhasil",
    body: "Halo {{recipientName}},\n\nPendaftaran Anda untuk {{entityName}} berhasil. {{action}}\n\nBuka {{link}} untuk melihat detail kegiatan.\n\n{{churchName}}",
    isMandatory: false,
  },
  {
    code: "EVENT_PARTICIPANT_CONFIRMED",
    channel: "EMAIL",
    name: "Keikutsertaan kegiatan dikonfirmasi",
    subject: "Keikutsertaan {{entityName}} dikonfirmasi",
    body: "Halo {{recipientName}},\n\nKeikutsertaan Anda pada {{entityName}} telah dikonfirmasi. {{action}}\n\nBuka {{link}} untuk melihat detail kegiatan.\n\n{{churchName}}",
    isMandatory: false,
  },
  {
    code: "CONTACT_RECEIVED",
    channel: "IN_APP",
    name: "Pesan kontak baru",
    subject: null,
    body: "Pesan kontak baru dari {{actorName}} diterima pada {{occurredAt}}. Buka {{link}} untuk membaca.",
    isMandatory: false,
  },
  {
    code: "REPORT_READY",
    channel: "IN_APP",
    name: "Laporan siap",
    subject: null,
    body: "Laporan {{entityName}} siap diunduh. Buka {{link}} untuk melihat hasilnya.",
    isMandatory: false,
  },
];

export const notificationRuleSeedData: RuleSeed[] = [
  {
    eventType: "BACKUP_FAILED",
    name: "Backup gagal",
    channels: ["IN_APP", "EMAIL"],
    recipientType: "MANDATORY",
    roleCodes: [],
    userIds: [],
    isMandatory: true,
  },
  {
    eventType: "RESTORE_FAILED",
    name: "Restore gagal",
    channels: ["IN_APP", "EMAIL"],
    recipientType: "MANDATORY",
    roleCodes: [],
    userIds: [],
    isMandatory: true,
  },
  {
    eventType: "SYSTEM_ERROR_REPEATED",
    name: "Error sistem berulang",
    channels: ["IN_APP", "EMAIL"],
    recipientType: "MANDATORY",
    roleCodes: [],
    userIds: [],
    isMandatory: true,
  },
  {
    eventType: "ACCOUNT_INVITED",
    name: "Undangan akun",
    channels: ["EMAIL"],
    recipientType: "MANDATORY",
    roleCodes: [],
    userIds: [],
    isMandatory: true,
  },
  {
    eventType: "PASSWORD_RESET",
    name: "Reset password",
    channels: ["EMAIL"],
    recipientType: "MANDATORY",
    roleCodes: [],
    userIds: [],
    isMandatory: true,
  },
  {
    eventType: "ROLE_CHANGED",
    name: "Role akun berubah",
    channels: ["IN_APP", "EMAIL"],
    recipientType: "MANDATORY",
    roleCodes: [],
    userIds: [],
    isMandatory: true,
  },
  {
    eventType: "WORSHIP_SCHEDULE_UPDATED",
    name: "Jadwal ibadah diperbarui",
    channels: ["IN_APP"],
    recipientType: "ROLE",
    roleCodes: ["pendeta", "admin_gereja", "sekretaris", "anggota_majelis"],
    userIds: [],
    isMandatory: false,
  },
  {
    eventType: "WORSHIP_SCHEDULE_CANCELLED",
    name: "Jadwal ibadah dibatalkan",
    channels: ["IN_APP", "EMAIL"],
    recipientType: "ROLE",
    roleCodes: ["pendeta", "admin_gereja", "sekretaris", "anggota_majelis"],
    userIds: [],
    isMandatory: false,
  },
  {
    eventType: "EVENT_PUBLISHED",
    name: "Kegiatan dipublikasikan",
    channels: ["IN_APP"],
    recipientType: "ROLE",
    roleCodes: ["admin_gereja", "sekretaris", "pengelola_konten"],
    userIds: [],
    isMandatory: false,
  },
  {
    eventType: "EVENT_SCHEDULE_UPDATED",
    name: "Jadwal kegiatan diperbarui",
    channels: ["IN_APP"],
    recipientType: "ROLE",
    roleCodes: ["admin_gereja", "sekretaris", "pengelola_konten"],
    userIds: [],
    isMandatory: false,
  },
  {
    eventType: "EVENT_CANCELLED",
    name: "Kegiatan dibatalkan",
    channels: ["IN_APP", "EMAIL"],
    recipientType: "ALL_CMS",
    roleCodes: [],
    userIds: [],
    isMandatory: false,
  },
  {
    eventType: "CONTACT_MESSAGE_RECEIVED",
    name: "Pesan kontak baru",
    channels: ["IN_APP"],
    recipientType: "ROLE",
    roleCodes: ["admin_gereja", "sekretaris"],
    userIds: [],
    isMandatory: false,
  },
  {
    eventType: "REPORT_READY",
    name: "Laporan siap",
    channels: ["IN_APP"],
    recipientType: "ROLE",
    roleCodes: ["admin_gereja", "bendahara_umum", "ketua_majelis"],
    userIds: [],
    isMandatory: false,
  },
];

export async function seedNotifications(tx: Prisma.TransactionClient): Promise<void> {
  for (const template of notificationTemplateSeedData) {
    const existing = await tx.notificationTemplate.findUnique({
      where: {
        code_channel: {
          code: template.code,
          channel: template.channel,
        },
      },
      select: { id: true },
    });

    if (existing) {
      continue;
    }

    await tx.notificationTemplate.create({
      data: {
        code: template.code,
        channel: template.channel,
        name: template.name,
        subject: template.subject,
        body: template.body,
        isMandatory: template.isMandatory,
        revisions: {
          create: {
            revisionNumber: 1,
            subject: template.subject,
            body: template.body,
          },
        },
      },
    });
  }

  for (const rule of notificationRuleSeedData) {
    const existing = await tx.notificationRule.findUnique({
      where: { eventType: rule.eventType },
      select: { id: true },
    });

    if (existing) {
      continue;
    }

    await tx.notificationRule.create({
      data: {
        eventType: rule.eventType,
        name: rule.name,
        channels: rule.channels,
        recipientType: rule.recipientType,
        roleCodes: rule.roleCodes,
        userIds: rule.userIds,
        isMandatory: rule.isMandatory,
      },
    });
  }
}
