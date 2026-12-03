import { describe, expect, it } from "vitest";
import {
  administrationCreateSchema,
  administrationDocumentFormSchema,
  administrationHistoricalCreateSchema,
  administrationListQuerySchema,
  administrationParticipantCreateSchema,
  administrationRejectSchema,
  administrationRequirementCreateSchema,
  administrationRequirementUpdateCompletionSchema,
  administrationTypeCreateSchema,
  administrationTypeUpdateSchema,
  deathConfirmationCreateSchema,
} from "./schemas";

const UUID = "018f0000-0000-7000-8000-000000000001";

describe("administration type schemas", () => {
  it("menerima jenis administrasi valid", () => {
    const result = administrationTypeCreateSchema.safeParse({
      code: "BAPTIS",
      name: "Baptis",
      requiresNumber: true,
      sortOrder: 10,
    });

    expect(result.success).toBe(true);
    expect(result.data?.description).toBeUndefined();
  });

  it("menolak kode jenis dengan huruf kecil", () => {
    const result = administrationTypeCreateSchema.safeParse({
      code: "baptis",
      name: "Baptis",
    });

    expect(result.success).toBe(false);
  });

  it("menolak update jenis tanpa perubahan", () => {
    const result = administrationTypeUpdateSchema.safeParse({
      expectedUpdatedAt: "2026-12-03T10:00:00.000Z",
    });

    expect(result.success).toBe(false);
  });
});

describe("administration requirement schemas", () => {
  it("menerima persyaratan wajib dengan dokumen", () => {
    const result = administrationRequirementCreateSchema.safeParse({
      code: "SURAT",
      name: "Surat keterangan",
      isMandatory: true,
      requiresDocument: true,
      sortOrder: 1,
    });

    expect(result.success).toBe(true);
    expect(result.data?.isMandatory).toBe(true);
  });

  it("menerima pembaruan penyelesaian persyaratan", () => {
    const result = administrationRequirementUpdateCompletionSchema.safeParse({
      isCompleted: true,
      documentId: UUID,
      notes: "Sudah diperiksa.",
    });

    expect(result.success).toBe(true);
  });
});

describe("administration record schemas", () => {
  it("menerima administrasi anggota", () => {
    const result = administrationCreateSchema.safeParse({
      typeId: UUID,
      subjectMemberId: UUID,
      eventDate: "2026-11-20",
      notes: "Pencatatan baptis.",
    });

    expect(result.success).toBe(true);
  });

  it("menerima administrasi non-anggota dengan nama subjek", () => {
    const result = administrationCreateSchema.safeParse({
      typeId: UUID,
      subjectName: "Jemaat Umum",
      eventDate: "2026-11-20",
    });

    expect(result.success).toBe(true);
  });

  it("menerima peserta dengan anggota", () => {
    const result = administrationParticipantCreateSchema.safeParse({
      memberId: UUID,
      role: "SPOUSE",
    });

    expect(result.success).toBe(true);
  });

  it("menolak peran peserta tidak dikenal", () => {
    const result = administrationParticipantCreateSchema.safeParse({
      name: "Budi",
      role: "FRIEND",
    });

    expect(result.success).toBe(false);
  });

  it("menolak rentang tanggal list terbalik", () => {
    const result = administrationListQuerySchema.safeParse({
      from: "2026-12-10",
      to: "2026-12-01",
    });

    expect(result.success).toBe(false);
  });
});

describe("administration workflow schemas", () => {
  it("menerima alasan penolakan minimal 10 karakter", () => {
    const result = administrationRejectSchema.safeParse({
      reason: "Dokumen belum lengkap.",
    });

    expect(result.success).toBe(true);
  });

  it("meneruskan alasan pendek agar service memberi kode domain", () => {
    const result = administrationRejectSchema.safeParse({ reason: "Salah" });

    expect(result.success).toBe(true);
  });
});

describe("administration document schemas", () => {
  it("menerima tautan Google Drive", () => {
    const result = administrationDocumentFormSchema.safeParse({
      requirementId: UUID,
      documentNumber: "SK-001",
      driveUrl: "https://drive.google.com/file/d/abc123/view?usp=sharing",
      notes: "Scan asli.",
    });

    expect(result.success).toBe(true);
  });

  it("menerima tautan Google Docs", () => {
    const result = administrationDocumentFormSchema.safeParse({
      driveUrl: "https://docs.google.com/document/d/abc123/edit?usp=sharing",
    });

    expect(result.success).toBe(true);
  });

  it("menolak tautan selain Google Drive", () => {
    const result = administrationDocumentFormSchema.safeParse({
      driveUrl: "https://example.com/dokumen.pdf",
    });

    expect(result.success).toBe(false);
  });

  it("menolak tautan Google Drive tanpa HTTPS", () => {
    const result = administrationDocumentFormSchema.safeParse({
      driveUrl: "http://drive.google.com/file/d/abc123/view",
    });

    expect(result.success).toBe(false);
  });
});

describe("administration historical schema", () => {
  it("menerima data historis dengan nomor lama", () => {
    const result = administrationHistoricalCreateSchema.safeParse({
      typeId: UUID,
      subjectName: "Jemaat Lama",
      eventDate: "2001-05-12",
      recordedDate: "2026-12-01",
      administrationNumber: "001/BAPTIS/V/2001",
    });

    expect(result.success).toBe(true);
  });
});

describe("death confirmation schema", () => {
  it("menerima konfirmasi lengkap", () => {
    const result = deathConfirmationCreateSchema.safeParse({
      memberId: UUID,
      deathDate: "2026-11-25",
      confirmedByName: "Keluarga Jemaat",
      confirmedByRelation: "Anak",
      confirm: true,
    });

    expect(result.success).toBe(true);
  });

  it("menolak konfirmasi tanpa centang", () => {
    const result = deathConfirmationCreateSchema.safeParse({
      memberId: UUID,
      deathDate: "2026-11-25",
      confirmedByName: "Keluarga Jemaat",
      confirm: false,
    });

    expect(result.success).toBe(false);
  });
});
