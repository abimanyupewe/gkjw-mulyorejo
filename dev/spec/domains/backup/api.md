# Backup — API

Kontrak endpoint backup dan restore. Semua path relatif terhadap `/api/v1`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/backup` · **Terakhir diperbarui:** 2026-11-30

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/backup` | `backup.read` | Histori backup |
| POST | `/backup/manual` | `backup.create` | Backup database manual |
| GET | `/backup/:id` | `backup.read` | Detail backup |
| POST | `/backup/:id/download` | `backup.download` | Signed URL file |
| DELETE | `/backup/:id` | `backup.delete` | Hapus file dengan guard |
| POST | `/backup/:id/restore` | `backup.restore` | Ajukan restore |
| GET | `/restores` | `backup.read` | Histori restore |
| GET | `/restores/:id` | `backup.read` | Detail restore |
| POST | `/restores/:id/confirm` | `backup.restore` | Persetujuan SA kedua |
| POST | `/restores/:id/cancel` | `backup.restore` | Batalkan permintaan |
| GET | `/maintenance/active` | `backup.read` | Maintenance aktif |
| POST | `/maintenance/end` | `backup.restore` | Akhiri maintenance |

Semua endpoint hanya SA. Tidak ada endpoint publik.

## 2. Histori backup

### GET `/backup`

Query: `backupType`, `status`, `retentionClass`, `dateFrom`, `dateTo`, `page`, `limit` (default 20, maks 100).

Respons:

```json
{
  "data": [
    {
      "id": "0193f2c4-eeee-7000-8000-000000000001",
      "backupNumber": "BKP-20261130-001",
      "backupType": "DATABASE",
      "trigger": "MANUAL",
      "status": "VERIFIED",
      "retentionClass": "MONTHLY",
      "fileSizeBytes": 52428800,
      "primaryLocation": "neon",
      "secondaryLocation": "s3-archive",
      "validCopyCount": 2,
      "checksum": "a1b2c3d4e5f6...",
      "createdAt": "2026-11-30T02:00:00+07:00",
      "completedAt": "2026-11-30T02:03:12+07:00",
      "verifiedAt": "2026-11-30T02:04:00+07:00",
      "expiresAt": "2027-11-30T02:03:12+07:00",
      "errorCode": null
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

`validCopyCount` dihitung dari `primary_verified_at` + `secondary_verified_at`. Checksum ditampilkan 12 karakter; nilai penuh di detail.

## 3. Backup manual

### POST `/backup/manual`

```json
{
  "backupType": "DATABASE",
  "retentionClass": "MONTHLY",
  "reason": "Backup sebelum restore uji",
  "confirmText": "BACKUP"
}
```

Respons `202`:

```json
{
  "data": {
    "id": "...",
    "backupNumber": "BKP-20261130-001",
    "status": "PENDING",
    "createdAt": "2026-11-30T08:00:00+07:00"
  }
}
```

Aturan:

- `backupType` hanya `DATABASE` untuk endpoint manual; media/dokumen dijadwalkan.
- `confirmText` wajib `BACKUP`.
- `reason` 10–200.
- Satu backup berjalan; jika ada → 409 `BACKUP_STILL_RUNNING`.
- `retentionClass` default `DAILY`.
- Job memproses asinkron; polling `GET /backup/:id`.

Error: 409 `BACKUP_STILL_RUNNING`, 422 `BACKUP_CONFIRMATION_INVALID`. Kegagalan provider terjadi asinkron dan terlihat pada status backup.

## 4. Detail dan unduhan

### GET `/backup/:id`

Respons menambahkan `primaryFileKey` (path tersamarkan), `secondaryFileKey`, dua checksum penuh, `keyVersion`, `startedAt`, `errorMessage`, `restoreCount`.

### POST `/backup/:id/download`

```json
{ "location": "PRIMARY" }
```

Respons `200`:

```json
{
  "data": {
    "url": "https://storage.example.com/...?signature=...",
    "expiresAt": "2026-11-30T08:15:00+07:00",
    "filename": "BKP-20261130-001.enc"
  }
}
```

Hanya `COMPLETED`/`VERIFIED`; `EXPIRED` → 410 `BACKUP_DOWNLOAD_EXPIRED`; checksum mismatch → 409 `BACKUP_CORRUPT`; bukan SA → 403.

## 5. Hapus backup

### DELETE `/backup/:id`

```json
{ "confirmText": "HAPUS", "reason": "Backup kedaluwarsa" }
```

Respons `200`:

```json
{ "data": { "id": "...", "status": "EXPIRED", "deletedFiles": 2 } }
```

Guard:

- `< 2 salinan valid` → 409 `BACKUP_DELETE_LAST_VALID`.
- Bulanan terakhir → 409 `BACKUP_DELETE_MONTHLY_GUARD`.
- Sedang berjalan → 409 `BACKUP_STILL_RUNNING`.
- Konfirmasi salah → 422 `BACKUP_CONFIRMATION_INVALID`.

## 6. Restore

### POST `/backup/:id/restore`

```json
{
  "target": "PRODUCTION",
  "reason": "Pemulihan insiden 30 November",
  "confirmText": "PULIHKAN"
}
```

Respons `201`:

```json
{
  "data": {
    "id": "...",
    "restoreNumber": "RST-20261130-001",
    "backupId": "...",
    "target": "PRODUCTION",
    "status": "REQUESTED",
    "requestedBy": { "id": "...", "fullName": "SA Satu" },
    "createdAt": "2026-11-30T08:00:00+07:00"
  }
}
```

Validasi:

- Backup `VERIFIED`; dua salinan valid.
- Tidak ada restore aktif → 409 `RESTORE_ALREADY_ACTIVE`.
- `confirmText` wajib `PULIHKAN`.
- Target `PRODUCTION` membutuhkan pre-restore backup; dibuat otomatis saat confirm.

### POST `/restores/:id/confirm`

Dilakukan SA lain.

```json
{ "confirmText": "SETUJUI" }
```

Respons `202`:

```json
{
  "data": {
    "id": "...",
    "status": "MAINTENANCE",
    "maintenanceWindowId": "...",
    "approvedBy": { "id": "...", "fullName": "SA Dua" },
    "confirmedAt": "2026-11-30T08:05:00+07:00"
  }
}
```

Alur setelah respons:

1. Maintenance aktif.
2. Pre-restore backup produksi (bila target produksi).
3. Restore dijalankan worker.
4. Status berubah `RESTORING` → `VALIDATING` → `COMPLETED`/`FAILED`.

Error: 409 `RESTORE_SAME_APPROVER`, `RESTORE_SECOND_APPROVER_REQUIRED`, `RESTORE_BACKUP_INVALID`, `MAINTENANCE_ACTIVE`; 422 `RESTORE_CONFIRMATION_INVALID`.

### POST `/restores/:id/cancel`

Hanya status `REQUESTED`; body `{ "reason": "..." }`. Respons `200` status `CANCELLED`. Setelah `CONFIRMED` tidak dapat dibatalkan; gunakan prosedur insiden.

### GET `/restores` dan `/restores/:id`

Filter `status`, `target`, `dateFrom`, `dateTo`. Detail memuat `validationSummary`, `preRestoreBackupId`, `maintenanceWindow`, `errorCode`.

## 7. Maintenance

### GET `/maintenance/active`

```json
{
  "data": {
    "id": "...",
    "source": "RESTORE",
    "reason": "Restore database",
    "startedAt": "2026-11-30T08:05:00+07:00",
    "expectedEndAt": "2026-11-30T12:05:00+07:00"
  }
}
```

Tidak ada window aktif → `{ "data": null }`.

### POST `/maintenance/end`

```json
{ "confirmText": "AKHIRI" }
```

Menutup window aktif; status restore `COMPLETED` bila validasi sukses. Audit `MAINTENANCE_ENDED`. Error 409 `MAINTENANCE_ACTIVE` bila tidak ada? Gunakan 404 `RESTORE_NOT_FOUND`? Definisikan 409 `MAINTENANCE_FAILED` bila gagal.

## 8. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body/query invalid |
| 403 | `FORBIDDEN` | Bukan SA |
| 404 | `BACKUP_NOT_FOUND`, `RESTORE_NOT_FOUND` | Tidak ada |
| 409 | `BACKUP_NOT_VERIFIED`, `BACKUP_CORRUPT`, `BACKUP_STILL_RUNNING`, `BACKUP_DELETE_LAST_VALID`, `BACKUP_DELETE_MONTHLY_GUARD`, `RESTORE_BACKUP_INVALID`, `RESTORE_SAME_APPROVER`, `RESTORE_SECOND_APPROVER_REQUIRED`, `RESTORE_ALREADY_ACTIVE`, `MAINTENANCE_ACTIVE`, `BACKUP_STALE_DATA` | Konflik |
| 410 | `BACKUP_DOWNLOAD_EXPIRED` | File hilang |
| 422 | `BACKUP_CONFIRMATION_INVALID`, `RESTORE_CONFIRMATION_INVALID`, `RESTORE_INTEGRITY_FAILED` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak |
| 500 | `BACKUP_KEY_UNAVAILABLE`, `MAINTENANCE_FAILED` | Internal |
| 502 | `BACKUP_PROVIDER_ERROR` | Provider gagal |

## 9. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Baca histori/detail | 120/menit per akun |
| Backup manual | 2/jam per akun |
| Download | 5/jam per akun |
| Restore request/confirm | 3/jam per akun |
| Delete | 5/jam per akun |
