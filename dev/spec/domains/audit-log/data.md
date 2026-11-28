# Audit Log — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/audit-log` · **Terakhir diperbarui:** 2026-11-28

## 1. Peta tabel

| Tabel | Fungsi | Sifat |
| :--- | :--- | :--- |
| `audit_logs` | Satu baris per peristiwa audit | Append-only, partisi bulanan |
| `audit_log_changes` | Perubahan field per peristiwa | Append-only |
| `audit_log_accesses` | Riwayat baca/export audit | Append-only |

```text
audit_logs 1 ─── n audit_log_changes
audit_log_accesses (berdiri sendiri; tidak FK ke audit_logs)
```

Tidak ada tabel master action; action adalah kode aplikasi yang divalidasi service.

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `audit_outcome` | `SUCCESS`, `FAILURE` |
| `audit_value_type` | `TEXT`, `NUMBER`, `DATE`, `BOOLEAN`, `JSON`, `NULL` |
| `audit_access_type` | `VIEW`, `EXPORT` |
| `audit_export_format` | `CSV`, `XLSX` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `audit_logs`

Tabel dipartisi `PARTITION BY RANGE (created_at)`, satu partisi per bulan.

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK komposit |
| `created_at` | timestamptz | no | `now()` | partition key; UTC |
| `request_id` | text | yes | null | maks 100 |
| `actor_user_id` | uuid | yes | null | tanpa FK; snapshot |
| `actor_label` | text | no | `'Sistem'` | snapshot nama/email tersamarkan |
| `actor_role` | text | yes | null | role saat aksi |
| `action` | text | no | — | `UPPER_SNAKE_CASE` |
| `module` | text | no | — | `auth`, `members`, `finance`, dst. |
| `entity_type` | text | yes | null | nama entitas |
| `entity_id` | text | yes | null | id/string entitas |
| `outcome` | text | no | `SUCCESS` | enum |
| `description` | text | yes | null | 0–500; tanpa data sensitif |
| `ip_hash` | text | yes | null | HMAC-SHA256 64 hex |
| `user_agent` | text | yes | null | maks 500 |
| `metadata` | jsonb | no | `'{}'` | maks 4 KB; disanitasi |
| `metadata_truncated` | boolean | no | false | true bila dipotong |

Constraint:

- `PRIMARY KEY (id, created_at)` — PostgreSQL mensyaratkan partition key di PK.
- `CHECK (action ~ '^[A-Z][A-Z0-9_]{2,79}$')`.
- `CHECK (module ~ '^[a-z][a-z0-9_]{1,39}$')`.
- `CHECK (outcome IN ('SUCCESS','FAILURE'))`.
- `CHECK (char_length(actor_label) BETWEEN 1 AND 200)`.
- `CHECK (description IS NULL OR char_length(description) <= 500)`.
- `CHECK (ip_hash IS NULL OR ip_hash ~ '^[a-f0-9]{64}$')`.
- `CHECK (user_agent IS NULL OR char_length(user_agent) <= 500)`.
- `CHECK (jsonb_typeof(metadata) = 'object' AND pg_column_size(metadata) <= 4096)`.
- `CHECK (entity_id IS NULL OR char_length(entity_id) <= 100)`.

Index per partisi:

- `(created_at DESC)`.
- `(actor_user_id, created_at DESC)`.
- `(action, created_at DESC)`.
- `(module, created_at DESC)`.
- `(entity_type, entity_id, created_at DESC)`.
- `(request_id)`.

Partisi:

- Partisi dibuat untuk bulan berjalan + 2 bulan ke depan.
- Partisi default `audit_logs_default` menampung kasus tak terduga; alert bila terisi.
- Partisi lebih dari 5 tahun di-`DETACH` setelah diverifikasi dan diarsipkan.
- Nama partisi `audit_logs_YYYY_MM`.

Immutability:

```sql
CREATE OR REPLACE FUNCTION reject_audit_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit log is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_logs_no_update
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();
```

Trigger dipasang pada parent dan setiap partisi.

## 4. `audit_log_changes`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `audit_log_id` | uuid | no | — | bagian FK komposit |
| `audit_log_created_at` | timestamptz | no | — | bagian FK komposit |
| `field_name` | text | no | — | 1–100 |
| `old_value` | text | yes | null | maks 2.000; sudah disamarkan |
| `new_value` | text | yes | null | maks 2.000; sudah disamarkan |
| `is_sensitive` | boolean | no | false | |
| `value_type` | text | yes | null | enum |
| `value_hash` | text | yes | null | SHA-256 untuk nilai besar/rahasia |

Constraint:

- `FOREIGN KEY (audit_log_id, audit_log_created_at) REFERENCES audit_logs(id, created_at) ON DELETE RESTRICT`.
- `UNIQUE (audit_log_id, field_name)`.
- `CHECK (char_length(field_name) BETWEEN 1 AND 100)`.
- `CHECK (old_value IS NULL OR char_length(old_value) <= 2000)`.
- `CHECK (new_value IS NULL OR char_length(new_value) <= 2000)`.
- `CHECK (is_sensitive = false OR (old_value IS NULL AND new_value IS NULL))` — nilai sensitif tidak disimpan.
- `CHECK (value_type IS NULL OR value_type IN ('TEXT','NUMBER','DATE','BOOLEAN','JSON','NULL'))`.
- `CHECK (value_hash IS NULL OR value_hash ~ '^[a-f0-9]{64}$')`.

Contoh:

| field_name | old_value | new_value | is_sensitive |
| :--- | :--- | :--- | :--- |
| `full_name` | `Budi Santoso` | `Budi Santoso Wijaya` | false |
| `nik` | null | null | true |
| `phone` | `***` | `***` | true |
| `status` | `ACTIVE` | `DECEASED` | false |
| `family_id` | `FAM-000012` | `FAM-000015` | false |

Aturan:

- Hanya field berubah.
- Field sensitif: `old_value`/`new_value` null, `is_sensitive=true`, `value_hash` opsional.
- Nilai > 2.000 karakter: simpan hash + ringkasan 500 karakter di `new_value`.
- Tidak ada trigger update/delete; trigger parent mencegah perubahan.
- Maks 100 baris perubahan per audit log; service menolak lebih.

## 5. `audit_log_accesses`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `request_id` | text | yes | null | |
| `actor_user_id` | uuid | yes | null | tanpa FK |
| `actor_label` | text | no | — | snapshot |
| `actor_role` | text | yes | null | |
| `access_type` | text | no | — | `VIEW`/`EXPORT` |
| `filter_hash` | text | yes | null | SHA-256 filter |
| `row_count` | integer | no | 0 | 0–10.000 |
| `format` | text | yes | null | untuk export |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (access_type IN ('VIEW','EXPORT'))`.
- `CHECK (row_count BETWEEN 0 AND 10000)`.
- `CHECK (format IS NULL OR format IN ('CSV','XLSX'))`.
- `CHECK (access_type <> 'EXPORT' OR format IS NOT NULL)`.
- `filter_hash` 64 hex bila ada.

Index: `(created_at DESC)`, `(actor_user_id, created_at DESC)`, `(access_type, created_at DESC)`.

Aturan:

- `VIEW` dicatat saat query daftar/detail mengembalikan ≥ 1 baris.
- `EXPORT` dicatat setelah file berhasil dibuat.
- Tidak menyimpan nilai filter mentah yang memuat data pribadi; hanya hash + ringkasan.
- Trigger append-only.
- Retensi 5 tahun.

## 6. Kebijakan data sensitif

| Data | Perlakuan |
| :--- | :--- |
| NIK | Tidak pernah disimpan; event `MEMBER_NIK_VIEWED` hanya target id |
| Password/token | Tidak pernah |
| Email/telepon/alamat | `is_sensitive=true`; nilai tidak disimpan |
| Nominal keuangan | Disimpan pada perubahan status; bukan rahasia |
| Isi pesan kontak | Tidak disimpan; hapus pesan hanya mencatat id |
| File/ dokumen | Nama file boleh; isi tidak |
| IP | Hanya HMAC-SHA256 dengan secret server |
| User agent | Maks 500; boleh |
| Metadata | Key allowlist; nilai sensitif disamarkan |

Key metadata yang diizinkan: `reason`, `source`, `statusFrom`, `statusTo`, `changedFieldCount`, `recipientCount`, `rowCount`, `format`, `fingerprint`, `backupId`, `restoreId`. Key lain ditolak/dibuang.

## 7. Penulisan audit

| Konteks | Cara |
| :--- | :--- |
| Perubahan data | Transaksi yang sama dengan perubahan; gagal → rollback |
| Auth | Setelah hasil; best-effort + retry queue |
| Export | Setelah file sukses; kegagalan → event gagal |
| Backup/restore | Setelah status berubah |
| Akses NIK | Setelah reveal berhasil |
| Job sistem | Aktor `Sistem`, `request_id=jobId` |

Outbox minimal:

| Field | Catatan |
| :--- | :--- |
| `id` | uuid |
| `payload` | jsonb |
| `attempts` | 0–3 |
| `next_attempt_at` | backoff |
| `created_at` | |

Outbox bukan tabel audit; boleh tabel internal `audit_outbox` tanpa dokumen domain. Bila outbox gagal 3x → monitoring.

## 8. Retensi dan arsip

| Data | Retensi | Tindakan |
| :--- | :--- | :--- |
| `audit_logs` | 5 tahun | Partisi dilepas |
| `audit_log_changes` | 5 tahun | Mengikuti partisi |
| `audit_log_accesses` | 5 tahun | Hapus job terjadwal |
| Backup audit | mengikuti backup | — |

Prosedur pelepasan partisi:

1. Verifikasi partisi > 5 tahun.
2. Export arsip ke storage dingin.
3. `ALTER TABLE audit_logs DETACH PARTITION ...`.
4. Catat operasi di runbook, bukan audit aplikasi.
5. Hapus partisi setelah verifikasi.

## 9. Migrasi

1. Buat `audit_logs` partitioned + partisi bulan berjalan.
2. Buat `audit_log_changes` + FK komposit.
3. Buat `audit_log_accesses`.
4. Pasang trigger append-only.
5. Buat job partisi + retensi.
6. Integrasikan `auditService` ke domain.
