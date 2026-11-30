# Reporting — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/reporting` · **Terakhir diperbarui:** 2026-11-28

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `scheduled_reports` | Definisi laporan terjadwal |
| `report_runs` | Riwayat pembuatan laporan on-demand dan terjadwal |

Reporting tidak memiliki tabel data jemaat/keuangan. Semua data dibaca dari modul sumber melalui query read-only atau application service.

```text
users 1 ─── n scheduled_reports
users 1 ─── n report_runs
scheduled_reports 1 ─── n report_runs
```

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `report_type` | `MEMBERS`, `FAMILIES`, `MINISTRIES`, `WORSHIP_ATTENDANCE`, `EVENTS`, `ADMINISTRATION`, `FINANCE_SUMMARY`, `FINANCE_TRANSACTIONS`, `FINANCE_TRANSFERS` |
| `report_format` | `PDF`, `XLSX`, `CSV` |
| `report_frequency` | `DAILY`, `WEEKLY`, `MONTHLY` |
| `report_run_status` | `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `scheduled_reports`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `name` | text | no | — | 3–100 |
| `report_type` | text | no | — | enum |
| `format` | text | no | `PDF` | enum |
| `filters` | jsonb | no | `'{}'` | snapshot filter; maks 4 KB |
| `frequency` | text | no | `MONTHLY` | enum |
| `day_of_week` | smallint | yes | null | 0–6; wajib weekly |
| `day_of_month` | smallint | yes | null | 1–28; wajib monthly |
| `time_of_day` | time | no | `'06:00'` | WIB |
| `timezone` | text | no | `'Asia/Jakarta'` | tetap |
| `is_active` | boolean | no | true | |
| `next_run_at` | timestamptz | yes | null | dihitung service |
| `last_run_at` | timestamptz | yes | null | |
| `created_by` | uuid | no | — | FK `users.id` `RESTRICT` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (report_type IN (...))`.
- `CHECK (format IN ('PDF','XLSX','CSV'))`.
- `CHECK (frequency IN ('DAILY','WEEKLY','MONTHLY'))`.
- `CHECK (char_length(name) BETWEEN 3 AND 100)`.
- `CHECK (jsonb_typeof(filters) = 'object' AND pg_column_size(filters) <= 4096)`.
- `CHECK (frequency <> 'WEEKLY' OR day_of_week BETWEEN 0 AND 6)`.
- `CHECK (frequency <> 'MONTHLY' OR day_of_month BETWEEN 1 AND 28)`.
- `CHECK (frequency <> 'DAILY' OR (day_of_week IS NULL AND day_of_month IS NULL))`.
- `CHECK (is_active = false OR next_run_at IS NOT NULL)`.

Index:

- `(is_active, next_run_at)` — job.
- `(created_by, created_at DESC)`.
- `(report_type)`.

Aturan:

- `next_run_at` dihitung dari `frequency`, `day_*`, dan `time_of_day` di `Asia/Jakarta`, lalu disimpan UTC.
- Job berjalan setiap 5 menit; jadwal yang `next_run_at <= now()` dijalankan sekali, lalu `next_run_at` dihitung berikutnya.
- Tidak ada delete; nonaktifkan dengan `is_active=false` dan `next_run_at=null`.
- Perubahan filter tidak mengubah run yang sudah ada.
- Maksimal 20 jadwal aktif per akun (service).

## 4. `report_runs`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `schedule_id` | uuid | yes | null | FK `scheduled_reports.id` `RESTRICT` |
| `report_type` | text | no | — | enum |
| `format` | text | no | — | enum |
| `filters` | jsonb | no | `'{}'` | snapshot |
| `status` | text | no | `QUEUED` | enum |
| `file_key` | text | yes | null | path storage |
| `storage_bucket` | text | no | `private-reports` | |
| `file_size` | integer | yes | null | 0–20.971.520 |
| `row_count` | integer | yes | null | 0–50.000 |
| `error_code` | text | yes | null | |
| `error_message` | text | yes | null | maks 500 |
| `requested_by` | uuid | yes | null | FK `users.id` `SET NULL` |
| `started_at` | timestamptz | yes | null | |
| `completed_at` | timestamptz | yes | null | |
| `expires_at` | timestamptz | yes | null | completed + 90 hari |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (report_type IN (...))`.
- `CHECK (format IN ('PDF','XLSX','CSV'))`.
- `CHECK (status IN ('QUEUED','RUNNING','COMPLETED','FAILED'))`.
- `CHECK (jsonb_typeof(filters) = 'object' AND pg_column_size(filters) <= 4096)`.
- `CHECK (file_size IS NULL OR file_size BETWEEN 1 AND 20971520)`.
- `CHECK (row_count IS NULL OR row_count BETWEEN 0 AND 50000)`.
- `CHECK (status <> 'COMPLETED' OR (file_key IS NOT NULL AND file_size IS NOT NULL AND row_count IS NOT NULL AND completed_at IS NOT NULL))`.
- `CHECK (status <> 'FAILED' OR (error_code IS NOT NULL AND completed_at IS NOT NULL))`.
- `CHECK (storage_bucket = 'private-reports')`.

Index:

- `(created_at DESC)`.
- `(status, created_at)` — worker recovery.
- `(schedule_id, created_at DESC)`.
- `(requested_by, created_at DESC)`.
- `(expires_at) WHERE status = 'COMPLETED'`.

Aturan:

- Run on-demand: `schedule_id` null, `requested_by` wajib.
- Run terjadwal: `schedule_id` wajib, `requested_by` null.
- File hanya di bucket privat; nama `reports/{yyyy}/{mm}/{runId}.{ext}`.
- `expires_at` diisi saat `COMPLETED`; job menghapus file setelah 90 hari dan mempertahankan metadata 12 bulan.
- Run `RUNNING` lebih dari 10 menit dianggap gagal oleh job pemulihan.
- Retry manual membuat run baru, bukan mengubah run gagal.
- `filters` tidak boleh memuat NIK atau token.

## 5. Query contoh

Anggota (tanpa NIK):

```sql
SELECT m.member_number, m.full_name, mc.name AS category, m.status,
       m.birth_date, m.created_at::date AS joined_at, f.name AS family_name
FROM members m
LEFT JOIN member_categories mc ON mc.id = m.category_id
LEFT JOIN family_members fm ON fm.member_id = m.id AND fm.left_at IS NULL
LEFT JOIN families f ON f.id = fm.family_id
WHERE ($1::text IS NULL OR m.status = $1)
  AND ($2::uuid IS NULL OR m.category_id = $2)
ORDER BY m.full_name
LIMIT 50000;
```

Keuangan (posted only):

```sql
SELECT t.transaction_date, t.transaction_number, a.name AS account,
       c.name AS category, t.description, jl.debit, jl.credit
FROM financial_transactions t
JOIN journals j ON j.source_type = 'TRANSACTION' AND j.source_id = t.id
JOIN journal_lines jl ON jl.journal_id = j.id
JOIN chart_of_accounts a ON a.id = jl.coa_account_id
LEFT JOIN transaction_categories c ON c.id = t.category_id
WHERE t.status = 'POSTED'
  AND t.transaction_date BETWEEN $1 AND $2
ORDER BY t.transaction_date, t.transaction_number
LIMIT 50000;
```

Transfer tidak masuk query pendapatan/beban; gunakan `transfers` dengan status `POSTED`.

## 6. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| `scheduled_reports` | selama aktif + 12 bulan setelah nonaktif |
| `report_runs` metadata | 12 bulan |
| File laporan | 90 hari |
| Audit log | 5 tahun |

Audit: `REPORT_EXPORT_REQUESTED`, `REPORT_EXPORT_COMPLETED`, `REPORT_EXPORT_FAILED`, `REPORT_SCHEDULE_CREATED`, `REPORT_SCHEDULE_UPDATED`, `REPORT_SCHEDULE_DISABLED`, `REPORT_SCHEDULE_RUN`, `REPORT_DOWNLOADED`.

## 7. Migrasi

1. `scheduled_reports`.
2. `report_runs`.
3. Index job dan retensi.
4. Tidak ada seed laporan; katalog adalah kode aplikasi.
