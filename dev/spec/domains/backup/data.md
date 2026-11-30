# Backup — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/backup` · **Terakhir diperbarui:** 2026-11-30

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `backup_records` | Satu baris per siklus backup; memuat dua salinan |
| `restore_records` | Permintaan, persetujuan, eksekusi, dan validasi restore |
| `maintenance_windows` | Maintenance mode yang dipakai restore atau operator |

```text
backup_records 1 ─── n restore_records
restore_records 1 ─── 0..1 maintenance_windows
users 1 ─── n backup_records (created_by)
users 1 ─── n restore_records (requested_by, approved_by)
```

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `backup_type` | `DATABASE`, `MEDIA`, `DOCUMENT` |
| `backup_trigger` | `MANUAL`, `SCHEDULED` |
| `backup_status` | `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `VERIFIED`, `EXPIRED` |
| `backup_retention_class` | `DAILY`, `WEEKLY`, `MONTHLY` |
| `restore_target` | `STAGING`, `PRODUCTION` |
| `restore_status` | `REQUESTED`, `CONFIRMED`, `MAINTENANCE`, `RESTORING`, `VALIDATING`, `COMPLETED`, `FAILED`, `CANCELLED` |
| `maintenance_source` | `RESTORE`, `MANUAL` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `backup_records`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `backup_number` | text | no | — | `BKP-YYYYMMDD-NNN`, unik |
| `backup_type` | text | no | — | enum |
| `trigger_type` | text | no | — | enum |
| `status` | text | no | `PENDING` | enum |
| `retention_class` | text | no | `DAILY` | enum |
| `encryption` | text | no | `AES-256-GCM` | tetap |
| `key_version` | smallint | no | 1 | versi kunci |
| `primary_location` | text | no | — | provider utama |
| `secondary_location` | text | no | — | arsip terpisah |
| `primary_file_key` | text | yes | null | path file |
| `secondary_file_key` | text | yes | null | path file |
| `primary_checksum_sha256` | text | yes | null | 64 hex |
| `secondary_checksum_sha256` | text | yes | null | 64 hex |
| `file_size_bytes` | bigint | yes | null | 1–10.737.418.240 |
| `primary_verified_at` | timestamptz | yes | null | |
| `secondary_verified_at` | timestamptz | yes | null | |
| `verified_at` | timestamptz | yes | null | saat kedua salinan valid |
| `started_at` | timestamptz | yes | null | |
| `completed_at` | timestamptz | yes | null | |
| `expires_at` | timestamptz | yes | null | dihitung dari retensi |
| `error_code` | text | yes | null | stabil |
| `error_message` | text | yes | null | maks 500 |
| `created_by` | uuid | yes | null | FK `users.id` `SET NULL`; null = job |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (backup_number)`.
- `CHECK (backup_number ~ '^BKP-[0-9]{8}-[0-9]{3}$')`.
- `CHECK (backup_type IN ('DATABASE','MEDIA','DOCUMENT'))`.
- `CHECK (trigger_type IN ('MANUAL','SCHEDULED'))`.
- `CHECK (status IN ('PENDING','RUNNING','COMPLETED','FAILED','VERIFIED','EXPIRED'))`.
- `CHECK (retention_class IN ('DAILY','WEEKLY','MONTHLY'))`.
- `CHECK (encryption = 'AES-256-GCM')`.
- `CHECK (key_version >= 1)`.
- `CHECK (primary_location <> secondary_location)`.
- `CHECK (file_size_bytes IS NULL OR file_size_bytes BETWEEN 1 AND 10737418240)`.
- `CHECK (primary_checksum_sha256 IS NULL OR primary_checksum_sha256 ~ '^[a-f0-9]{64}$')`.
- `CHECK (secondary_checksum_sha256 IS NULL OR secondary_checksum_sha256 ~ '^[a-f0-9]{64}$')`.
- `CHECK (status <> 'COMPLETED' OR (completed_at IS NOT NULL AND file_size_bytes IS NOT NULL AND primary_file_key IS NOT NULL))`.
- `CHECK (status <> 'VERIFIED' OR (verified_at IS NOT NULL AND primary_verified_at IS NOT NULL AND secondary_verified_at IS NOT NULL AND secondary_file_key IS NOT NULL))`.
- `CHECK (status <> 'FAILED' OR (error_code IS NOT NULL AND completed_at IS NOT NULL))`.
- `CHECK (status <> 'EXPIRED' OR expires_at IS NOT NULL)`.

Index:

- `(created_at DESC)`.
- `(backup_type, created_at DESC)`.
- `(status, created_at DESC)`.
- `(retention_class, verified_at DESC)`.
- `(expires_at) WHERE status IN ('COMPLETED','VERIFIED')`.

Aturan:

- Satu baris = satu siklus backup dengan dua salinan. Salinan dianggap valid bila `*_verified_at` terisi dan checksum cocok.
- `VERIFIED` hanya setelah kedua salinan lolos checksum + uji baca.
- `COMPLETED` dengan satu salinan adalah kondisi sementara; alert bila > 24 jam.
- Retensi:
  - `DAILY` → `expires_at = completed_at + 14 hari`.
  - `WEEKLY` → `+ 8 minggu`.
  - `MONTHLY` → `+ 12 bulan`.
- `expires_at` tidak mengizinkan penghapusan bila guard gagal.
- Backup bulanan tidak dihapus sampai ada bulanan lebih baru `VERIFIED`.
- `error_message` tidak memuat path, kunci, atau kredensial.
- Metadata dipertahankan 2 tahun setelah `EXPIRED`.

## 4. `restore_records`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `restore_number` | text | no | — | `RST-YYYYMMDD-NNN`, unik |
| `backup_id` | uuid | no | — | FK `backup_records.id` `RESTRICT` |
| `restore_target` | text | no | — | `STAGING`/`PRODUCTION` |
| `status` | text | no | `REQUESTED` | enum |
| `reason` | text | no | — | 10–500 |
| `requested_by` | uuid | no | — | FK `users.id` `RESTRICT` |
| `approved_by` | uuid | yes | null | FK `users.id` `RESTRICT` |
| `confirmed_at` | timestamptz | yes | null | |
| `maintenance_window_id` | uuid | yes | null | FK `maintenance_windows.id` `SET NULL` |
| `pre_restore_backup_id` | uuid | yes | null | FK `backup_records.id` `SET NULL` |
| `validation_summary` | jsonb | no | `'{}'` | maks 4 KB |
| `started_at` | timestamptz | yes | null | |
| `integrity_verified_at` | timestamptz | yes | null | |
| `completed_at` | timestamptz | yes | null | |
| `error_code` | text | yes | null | |
| `error_message` | text | yes | null | maks 500 |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (restore_number)`.
- `CHECK (restore_number ~ '^RST-[0-9]{8}-[0-9]{3}$')`.
- `CHECK (restore_target IN ('STAGING','PRODUCTION'))`.
- `CHECK (status IN ('REQUESTED','CONFIRMED','MAINTENANCE','RESTORING','VALIDATING','COMPLETED','FAILED','CANCELLED'))`.
- `CHECK (char_length(reason) BETWEEN 10 AND 500)`.
- `CHECK (approved_by IS NULL OR approved_by <> requested_by)`.
- `CHECK (status IN ('REQUESTED','CANCELLED') OR approved_by IS NOT NULL)`.
- `CHECK (status NOT IN ('MAINTENANCE','RESTORING','VALIDATING','COMPLETED') OR restore_target <> 'PRODUCTION' OR maintenance_window_id IS NOT NULL)`.
- `CHECK (status <> 'COMPLETED' OR (completed_at IS NOT NULL AND integrity_verified_at IS NOT NULL))`.
- `CHECK (status <> 'FAILED' OR (error_code IS NOT NULL AND completed_at IS NOT NULL))`.
- `CHECK (jsonb_typeof(validation_summary) = 'object' AND pg_column_size(validation_summary) <= 4096)`.

Index:

- `(created_at DESC)`.
- `(status, created_at DESC)`.
- `(backup_id, created_at DESC)`.
- `(requested_by, created_at DESC)`.

Aturan:

- Hanya satu restore aktif (`REQUESTED`..`VALIDATING`) pada satu waktu; enforced dengan partial unique index `CREATE UNIQUE INDEX one_active_restore ON restore_records ((true)) WHERE status IN ('REQUESTED','CONFIRMED','MAINTENANCE','RESTORING','VALIDATING');`.
- Restore produksi wajib pre-restore backup `VERIFIED`.
- `approved_by` harus SA lain dengan `backup.restore`.
- `validation_summary` berisi `checksumOk`, `tableCount`, `smokeTestOk`, `durationMs`; tanpa data pribadi.
- Restore gagal tidak menutup maintenance otomatis; operator memutuskan.
- Retensi metadata 5 tahun.

## 5. `maintenance_windows`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `source` | text | no | — | `RESTORE`/`MANUAL` |
| `reason` | text | no | — | 5–200 |
| `is_active` | boolean | no | true | |
| `started_by` | uuid | no | — | FK `users.id` `RESTRICT` |
| `started_at` | timestamptz | no | `now()` | |
| `expected_end_at` | timestamptz | yes | null | |
| `ended_at` | timestamptz | yes | null | |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (source IN ('RESTORE','MANUAL'))`.
- `CHECK (char_length(reason) BETWEEN 5 AND 200)`.
- `CHECK (is_active = false OR ended_at IS NULL)`.
- `CHECK (ended_at IS NULL OR ended_at >= started_at)`.
- Partial unique index `UNIQUE (is_active) WHERE is_active = true` — hanya satu maintenance aktif.

Aturan:

- Middleware memeriksa `is_active=true`; halaman publik/CMS menampilkan maintenance, API 503 kecuali health.
- Restore mengaktifkan satu window; selesai/gagal harus ditutup manual setelah validasi.
- Maintenance manual dapat diaktifkan SA dengan alasan.
- `expected_end_at` hanya perkiraan; tidak auto-close.
- Retensi 2 tahun.

## 6. Guard retensi

Sebelum menghapus file backup:

1. Hitung backup `VERIFIED` lain dengan dua salinan valid.
2. Bila tidak ada → tolak `BACKUP_DELETE_LAST_VALID`.
3. Bila backup `MONTHLY` dan tidak ada bulanan lebih baru `VERIFIED` → tolak `BACKUP_DELETE_MONTHLY_GUARD`.
4. Bila status `RUNNING`/`PENDING` → tolak `BACKUP_STILL_RUNNING`.
5. Hapus kedua file; set status `EXPIRED`, kosongkan `*_file_key`; metadata tetap.
6. Job retensi memakai guard yang sama.

## 7. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| File harian | 14 hari |
| File mingguan | 8 minggu |
| File bulanan | 12 bulan |
| Metadata backup | 2 tahun setelah `EXPIRED` |
| `restore_records` | 5 tahun |
| `maintenance_windows` | 2 tahun |
| Audit | 5 tahun |

Audit: `BACKUP_STARTED`, `BACKUP_COMPLETED`, `BACKUP_FAILED`, `BACKUP_VERIFIED`, `BACKUP_DOWNLOADED`, `BACKUP_DELETED`, `BACKUP_DELETE_BLOCKED`, `RESTORE_REQUESTED`, `RESTORE_CONFIRMED`, `RESTORE_STARTED`, `RESTORE_COMPLETED`, `RESTORE_FAILED`, `MAINTENANCE_STARTED`, `MAINTENANCE_ENDED`.

## 8. Migrasi

1. `backup_records`.
2. `restore_records`.
3. `maintenance_windows`.
4. Partial unique restore aktif dan maintenance aktif.
5. Job retensi + guard.
6. Integrasi worker backup dan runbook restore.
