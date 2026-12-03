# Administration — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/administration/types` | `administration.read` | FR-ADM-001 |
| POST | `/administration/types` | `administration.type.manage` | FR-ADM-001 |
| PATCH | `/administration/types/:id` | `administration.type.manage` | FR-ADM-001 |
| POST | `/administration/types/:id/deactivate` | `administration.type.manage` | FR-ADM-001 |
| POST | `/administration/types/:id/requirements` | `administration.type.manage` | FR-ADM-001 |
| PATCH | `/administration/types/:id/requirements/:requirementId` | `administration.type.manage` | FR-ADM-001 |
| GET | `/administrations` | `administration.read` | FR-ADM-002 |
| POST | `/administrations` | `administration.create` | FR-ADM-002 |
| GET | `/administrations/:id` | `administration.read` | FR-ADM-002..005 |
| PATCH | `/administrations/:id` | `administration.create` | FR-ADM-002 |
| POST | `/administrations/historical` | `administration.create` + `administration.issue` | FR-ADM-006 |
| POST | `/administrations/:id/participants` | `administration.create` | FR-ADM-002 |
| DELETE | `/administrations/:id/participants/:participantId` | `administration.create` | FR-ADM-002 |
| PATCH | `/administrations/:id/requirements/:submissionId` | `administration.create` | FR-ADM-003 |
| POST | `/administrations/:id/submit` | `administration.create` | FR-ADM-004 |
| POST | `/administrations/:id/verify` | `administration.verify` | FR-ADM-004 |
| POST | `/administrations/:id/approve` | `administration.approve` | FR-ADM-004 |
| POST | `/administrations/:id/reject` | `administration.verify` atau `administration.approve` | FR-ADM-004 |
| POST | `/administrations/:id/issue` | `administration.issue` | FR-ADM-004, FR-ADM-005 |
| POST | `/administrations/:id/archive` | `administration.issue` | FR-ADM-004 |
| POST | `/administrations/:id/reopen` | `administration.create` | FR-ADM-004 |
| GET | `/administrations/:id/histories` | `administration.read` | FR-ADM-004 |
| POST | `/administrations/:id/documents` | `administration.create` | FR-ADM-005 |
| GET | `/administrations/:id/documents/:documentId/download` | `administration.read` | FR-ADM-005 |
| POST | `/administrations/:id/documents/:documentId/archive` | `administration.issue` | FR-ADM-005 |
| POST | `/administration/death-confirmations` | `administration.create` + `members.status.deceased.confirm` | FR-ADM-007 |

Rate limit: 300/menit GET, 60/menit mutasi, 20/menit penambahan tautan dokumen.

## 2. Jenis dan persyaratan

`GET /administration/types`:

```json
{
  "data": [
    {
      "id": "...",
      "code": "BAPTIS",
      "name": "Baptis",
      "requiresNumber": true,
      "requirementCount": 3,
      "activeAdministrationCount": 7,
      "isActive": true
    }
  ]
}
```

`POST /administration/types`:

```json
{ "code": "BAPTIS", "name": "Baptis", "description": "Administrasi baptis dewasa dan anak.", "requiresNumber": true, "sortOrder": 10 }
```

`POST /administration/types/:id/requirements`:

```json
{
  "code": "SURAT_BAPTIS",
  "name": "Surat keterangan baptis",
  "isMandatory": true,
  "requiresDocument": true,
  "sortOrder": 10
}
```

`PATCH /administration/types/:id/requirements/:requirementId` — field sama; perubahan tidak berlaku surut.

Error: `ADM_TYPE_CODE_DUPLICATE` (409), `ADM_REQUIREMENT_CODE_DUPLICATE` (409), `ADM_TYPE_CODE_IMMUTABLE` (422), `ADM_TYPE_IN_USE` (409).

## 3. GET /administrations

Query: `typeId`, `status`, `search`, `memberId`, `from`, `to`, `isHistorical`, `page`, `limit`, `sort` (`eventDate`, `recordedDate`, `createdAt`).

```json
{
  "data": [
    {
      "id": "...",
      "type": { "id": "...", "code": "BAPTIS", "name": "Baptis" },
      "administrationNumber": null,
      "subject": { "memberId": "...", "name": "Yohana Putri" },
      "eventDate": "2026-11-10",
      "recordedDate": "2026-11-27",
      "status": "DRAFT",
      "isHistorical": false,
      "incompleteRequiredCount": 1,
      "createdBy": { "id": "...", "name": "Sekretaris" }
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 12, "totalPages": 1 }
}
```

## 4. POST /administrations

```json
{
  "typeId": "...",
  "subjectMemberId": "0193f2c4-0000-7000-8000-000000000123",
  "eventDate": "2026-11-10",
  "notes": "Baptis pada ibadah Minggu."
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "status": "DRAFT",
    "recordedDate": "2026-11-27",
    "requirements": [
      {
        "submissionId": "...",
        "code": "SURAT_BAPTIS",
        "name": "Surat keterangan baptis",
        "isMandatory": true,
        "requiresDocument": true,
        "isCompleted": false
      }
    ]
  }
}
```

Error: `ADM_TYPE_INACTIVE` (422), `ADM_MEMBER_NOT_ACTIVE` (422), `ADM_EVENT_DATE_FUTURE` (422), `ADM_SUBJECT_MEMBER_REQUIRED` (422).

`PATCH /administrations/:id` — hanya `DRAFT`; field `subjectMemberId`, `eventDate`, `notes`; `typeId` dikirim → 422 `ADM_TYPE_IMMUTABLE`. Wajib `expectedUpdatedAt`.

## 5. Peserta

`POST /administrations/:id/participants`:

```json
{
  "memberId": "...",
  "role": "SPOUSE",
  "notes": null
}
```

atau:

```json
{ "name": "Marthen Saputra", "role": "WITNESS", "notes": "Saksi dari majelis." }
```

`DELETE /administrations/:id/participants/:participantId` — hanya `DRAFT`.

Error: `ADM_PARTICIPANT_DUPLICATE` (409), `ADM_RECORD_LOCKED` (409).

## 6. Persyaratan

`PATCH /administrations/:id/requirements/:submissionId`:

```json
{
  "isCompleted": true,
  "documentId": "0193f2c4-0000-7000-8000-000000000901",
  "notes": "Surat asli diterima."
}
```

Membuka kembali:

```json
{ "isCompleted": false, "notes": "Dokumen kurang jelas, perlu scan ulang." }
```

Error: `ADM_REQUIREMENT_DOCUMENT_REQUIRED` (422), `ADM_DOCUMENT_MISMATCH` (422), `ADM_RECORD_LOCKED` (409).

## 7. Workflow

`POST /administrations/:id/submit`:

```json
{ "notes": "Seluruh dokumen sudah diterima." }
```

Error 422:

```json
{
  "error": {
    "code": "ADM_REQUIREMENTS_INCOMPLETE",
    "message": "Persyaratan wajib belum lengkap.",
    "details": [
      { "field": "requirements", "code": "MISSING_DOCUMENT", "message": "Surat keterangan baptis belum dilengkapi." },
      { "field": "requirements", "code": "NOT_COMPLETED", "message": "Rekomendasi majelis belum dicentang." }
    ],
    "requestId": "req_01J8Z4M2"
  }
}
```

`POST /administrations/:id/verify` — body `{ "notes": "Dokumen lengkap." }`.
Error: `ADM_SELF_VERIFY` (403), `ADM_INVALID_TRANSITION` (409), `ADM_REQUIREMENTS_INCOMPLETE` (422).

`POST /administrations/:id/approve` — body `{ "notes": "Disetujui." }`.
Error: `ADM_SELF_APPROVE` (403).

`POST /administrations/:id/reject`:

```json
{ "reason": "Surat keterangan baptis tidak terbaca." }
```

Error: `ADM_REJECT_REASON_REQUIRED` (422), `ADM_SELF_VERIFY`/`ADM_SELF_APPROVE` (403).

`POST /administrations/:id/issue`:

```json
{ "issuedAt": "2026-11-27T10:00:00+07:00", "notes": "Diserahkan kepada keluarga." }
```

Respons:

```json
{
  "data": {
    "id": "...",
    "status": "ISSUED",
    "administrationNumber": "007/BAPTIS/XI/2026",
    "issuedAt": "2026-11-27T10:00:00+07:00"
  }
}
```

Error: `ADM_INVALID_TRANSITION` (409), `ADM_ALREADY_ISSUED` (409), `ADM_NUMBER_CONFLICT` (409).

`POST /administrations/:id/archive` — hanya dari `ISSUED`; body `{ "notes": "Arsip jemaat." }`.

`POST /administrations/:id/reopen`:

```json
{ "reason": "Dokumen perlu diperbaiki setelah penolakan." }
```

Hanya dari `REJECTED`; error `ADM_INVALID_TRANSITION` (409).

## 8. Riwayat

`GET /administrations/:id/histories`:

```json
{
  "data": [
    {
      "id": "...",
      "action": "VERIFIED",
      "fromStatus": "SUBMITTED",
      "toStatus": "VERIFIED",
      "actor": { "id": "...", "name": "Sekretaris" },
      "notes": "Dokumen lengkap.",
      "createdAt": "2026-11-27T09:30:00+07:00"
    }
  ]
}
```

## 9. Dokumen

Dokumen tidak diunggah ke server. Pelaku menyimpan berkas di Google Drive, lalu menempelkan tautan berbagi ke sistem.

`POST /administrations/:id/documents` — `application/json`:

| Field | Tipe | Wajib |
| :--- | :--- | :--- |
| `driveUrl` | string | ya; HTTPS `drive.google.com`, `docs.google.com`, atau `drive.usercontent.google.com` |
| `requirementId` | uuid | tidak |
| `documentNumber` | string | tidak |
| `notes` | string | tidak |
| `expectedUpdatedAt` | ISO 8601 | tidak |

Respons 201:

```json
{
  "data": {
    "id": "...",
    "documentNumber": "BAP-2026-001",
    "driveUrl": "https://drive.google.com/file/d/abc123/view?usp=sharing",
    "uploadedAt": "2026-11-27T09:00:00+07:00",
    "archivedAt": null,
    "notes": null
  }
}
```

Error: `VALIDATION_ERROR` (422) bila tautan bukan tautan Google Drive/Google Docs yang valid, `ADM_DOCUMENT_NUMBER_DUPLICATE` (409), `ADM_RECORD_LOCKED` (409).

`GET /administrations/:id/documents/:documentId/download` → `{ "data": { "url": "https://drive.google.com/...", "provider": "google_drive", "expiresAt": null } }`. URL adalah tautan Drive yang tersimpan; tidak ada signed URL atau streaming berkas.

`POST /administrations/:id/documents/:documentId/archive` — body `{ "notes": "Dokumen lama." }`; error `ADM_DOCUMENT_NOT_ARCHIVABLE` (409).

## 10. Data historis

`POST /administrations/historical`:

```json
{
  "typeId": "...",
  "subjectName": "Marthen Saputra",
  "subjectMemberId": null,
  "eventDate": "2010-06-13",
  "recordedDate": "2026-11-27",
  "administrationNumber": "12/BAPTIS/VI/2010",
  "notes": "Dicatat ulang dari buku register."
}
```

Respons 201: status `ARCHIVED`, `isHistorical: true`.

Error: `ADM_HISTORICAL_DATE_INVALID` (422), `ADM_RECORDED_BEFORE_EVENT` (422), `ADM_NUMBER_CONFLICT` (409), 403 bila tanpa `administration.issue`.

## 11. Konfirmasi kematian

`POST /administration/death-confirmations`:

```json
{
  "memberId": "...",
  "deathDate": "2026-11-25",
  "confirmedByName": "Yohana Putri",
  "confirmedByRelation": "Anak",
  "administrationId": "...",
  "notes": "Meninggal di rumah sakit.",
  "confirm": true
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "memberId": "...",
    "deathDate": "2026-11-25",
    "memberStatus": "DECEASED",
    "closedFamilyId": "...",
    "closedMinistryMembershipCount": 2,
    "confirmedAt": "2026-11-27T11:00:00+07:00"
  }
}
```

Error: `ADM_DEATH_ALREADY_CONFIRMED` (409), `ADM_DEATH_DATE_INVALID` (422), `ADM_DEATH_RECORD_MISMATCH` (422), `ADM_MEMBER_NOT_ACTIVE` (422).

## 12. Aturan tambahan

1. Semua mutasi administrasi memakai `expectedUpdatedAt`.
2. Endpoint workflow hanya menerima transisi valid; tidak ada endpoint generik `PATCH status`.
3. Nomor dibuat di dalam transaksi penerbitan dengan sequence; kegagalan generate membatalkan transisi.
4. Dokumen disimpan di Google Drive; sistem hanya menyimpan tautan dan metadata, bukan berkas.
5. `administration_number` dan `document_number` tidak pernah dipakai ulang.
6. Audit log domain ini melengkapi `administration_histories`, bukan menggantikannya.
7. Tidak ada endpoint delete administrasi, peserta (setelah submit), atau dokumen.
