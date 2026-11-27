# Worship — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/worship`

## 1. Entity relationship

```mermaid
erDiagram
    worship_categories ||--o{ worship_schedules : categorizes
    worship_schedules ||--o{ worship_officers : has
    worship_schedules ||--o{ schedule_revisions : revised_by
    worship_schedules ||--o| worship_attendance_summaries : summarizes
    members ||--o{ worship_officers : serves
```

## 2. Tabel

### worship_categories

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `code` | varchar(30) | no | — | unique, `^[A-Z][A-Z0-9_]{1,29}$` | Internal |
| `name` | varchar(100) | no | — | — | Public |
| `description` | varchar(255) | yes | null | — | Internal |
| `default_day` | smallint | yes | null | 1–7 (Senin–Minggu) | Internal |
| `default_time` | time | yes | null | 04:00–21:00 | Internal |
| `is_active` | boolean | no | true | — | Internal |
| `sort_order` | smallint | no | 0 | 0–999 | Public |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Data awal: `IBADAH_MINGGU`, `IBADAH_PEMUDA`, `IBADAH_ANAK`, `IBADAH_KELUARGA`, `IBADAH_KAUM_BAPAK`, `IBADAH_KAUM_PEREMPUAN`.

Aturan hapus: tidak ada delete; `is_active = false` bila tidak dipakai jadwal mendatang.

### worship_schedules

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `category_id` | uuid | no | — | FK worship_categories, `RESTRICT` | Public | |
| `service_date` | date | no | — | 2000-01-01 s.d. hari ini + 2 tahun | Public | Zona waktu jemaat WIB |
| `start_time` | time | no | — | 04:00–21:00 | Public | |
| `end_time` | time | no | — | > `start_time` | Public | |
| `location` | varchar(150) | no | — | — | Public | |
| `theme` | varchar(200) | no | — | — | Public | |
| `notes` | varchar(1000) | yes | null | — | Internal | |
| `status` | enum `worship_schedule_status` | no | `DRAFT` | `DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED` | Public | |
| `cancel_reason` | varchar(200) | yes | null | wajib bila `CANCELLED` | Internal | |
| `published_at` | timestamptz | yes | null | wajib bila pernah `PUBLISHED` | Internal | |
| `completed_at` | timestamptz | yes | null | wajib bila `COMPLETED` | Internal | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Constraint:

| Nama | Definisi | Tujuan |
| :--- | :--- | :--- |
| `ux_worship_schedule_slot` | unique `(category_id, service_date, start_time) WHERE status <> 'CANCELLED'` | Cegah jadwal ganda |
| `ck_worship_schedule_time` | `CHECK (end_time > start_time)` | |
| `ck_worship_schedule_cancel` | `CHECK (status <> 'CANCELLED' OR cancel_reason IS NOT NULL)` | |
| `ck_worship_schedule_duration` | `CHECK (end_time - start_time BETWEEN interval '30 minutes' AND interval '6 hours')` | |

Index: `worship_schedules(service_date DESC)`, `worship_schedules(status, service_date)`, `worship_schedules(category_id, service_date)`.

Aturan hapus: tidak ada delete.

### worship_officers

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `schedule_id` | uuid | no | — | FK worship_schedules, `CASCADE` | Internal | |
| `role` | enum `worship_officer_role` | no | — | lihat daftar | Public | |
| `member_id` | uuid | yes | null | FK members, `RESTRICT` | Internal | Salah satu dari `member_id`/`external_name` |
| `external_name` | varchar(100) | yes | null | — | Public | |
| `external_origin` | varchar(100) | yes | null | — | Public | Contoh "GKI Wonokromo" |
| `external_contact` | varchar(50) | yes | null | — | Confidential | Tidak pernah tampil publik |
| `note` | varchar(200) | yes | null | — | Internal | |
| `sort_order` | smallint | no | 0 | — | Public | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `worship_officer_role`: `PENGKHOTBAH`, `LITURGI`, `DOA`, `PEMBACAAN_ALKITAB`, `PUJIAN`, `MULTIMEDIA`, `USHER`, `LAINNYA`.

Constraint:

| Nama | Definisi | Tujuan |
| :--- | :--- | :--- |
| `ck_worship_officer_identity` | `CHECK ((member_id IS NOT NULL) <> (external_name IS NOT NULL))` | Sumber identitas tunggal |
| `ux_worship_officer_member` | unique `(schedule_id, member_id) WHERE member_id IS NOT NULL` | BR-011 |
| `ck_worship_officer_external` | `CHECK (member_id IS NOT NULL OR external_contact IS NULL OR external_name IS NOT NULL)` | Kontak hanya untuk eksternal |

Index: `worship_officers(schedule_id, role, sort_order)`, `worship_officers(member_id, created_at DESC)`.

Kapasitas per peran diperiksa service dalam transaksi dengan lock pada baris jadwal:

| Peran | Kapasitas |
| :--- | :--- |
| `PENGKHOTBAH`, `LITURGI`, `DOA`, `PEMBACAAN_ALKITAB` | 1 |
| `MULTIMEDIA` | 2 |
| `LAINNYA` | 5 |
| `USHER` | 10 |
| `PUJIAN` | 20 |

Aturan hapus: petugas boleh dihapus selama jadwal `DRAFT` atau `PUBLISHED` (dengan revisi); jadwal `COMPLETED`/`CANCELLED` terkunci.

### schedule_revisions

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `schedule_id` | uuid | no | — | FK worship_schedules, `CASCADE` | Internal |
| `revision_number` | integer | no | — | unik per jadwal, mulai 1 | Internal |
| `changed_fields` | text[] | no | — | minimal 1 elemen | Internal |
| `before` | jsonb | no | — | snapshot | Internal |
| `after` | jsonb | no | — | snapshot | Internal |
| `reason` | varchar(200) | no | — | 10–200 | Confidential |
| `actor_id` | uuid | no | — | FK users | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |

Constraint: `unique(schedule_id, revision_number)`.
Index: `schedule_revisions(schedule_id, revision_number DESC)`, `schedule_revisions(created_at DESC)`.

Aturan: append-only. Role aplikasi tidak memiliki `UPDATE`/`DELETE` pada tabel ini. `before`/`after` tidak memuat `external_contact`.

### worship_attendance_summaries

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `schedule_id` | uuid | no | — | unique, FK worship_schedules, `RESTRICT` | Internal |
| `member_count` | integer | no | — | 0–10.000 | Internal |
| `guest_count` | integer | no | — | 0–10.000 | Internal |
| `total_count` | integer | no | generated | `member_count + guest_count` | Internal |
| `notes` | varchar(500) | yes | null | — | Internal |
| `recorded_by` | uuid | no | — | FK users | Internal |
| `recorded_at` | timestamptz | no | now() | — | Internal |
| `updated_by` | uuid | yes | null | FK users | Internal |
| `updated_at` | timestamptz | yes | null | — | Internal |
| `last_change_reason` | varchar(200) | yes | null | wajib bila ubah > 7 hari | Confidential |

Constraint: `unique(schedule_id)`, `ck_attendance_counts` (`member_count >= 0 AND guest_count >= 0`), `total_count` disimpan sebagai `GENERATED ALWAYS AS (member_count + guest_count) STORED`.

Index: `worship_attendance_summaries(schedule_id)`, `worship_attendance_summaries(recorded_at)`.

## 3. Aturan integritas

1. Jadwal dengan kategori, tanggal, dan jam mulai sama tidak boleh ada dua, kecuali yang lama `CANCELLED`.
2. `end_time > start_time`; tidak ada jadwal melewati tengah malam.
3. Semua jadwal memakai zona waktu `Asia/Jakarta`; tanggal dan jam disimpan tanpa zona dan ditafsirkan WIB.
4. Setiap jadwal maksimal satu `PENGKHOTBAH`, satu `LITURGI`, satu `DOA`, satu `PEMBACAAN_ALKITAB`.
5. Anggota maksimal satu peran per jadwal (BR-011). Petugas eksternal tidak terkena aturan ini.
6. Identitas petugas tepat satu sumber: `member_id` atau `external_name`.
7. `external_contact` tidak boleh muncul di respons publik, log, atau snapshot revisi.
8. Rekap kehadiran hanya untuk jadwal bertanggal ≤ hari ini dan tidak `CANCELLED`.
9. Rekap dan revisi tidak pernah dihapus.
10. Perubahan jadwal `PUBLISHED` wajib menghasilkan revisi; perubahan jadwal `DRAFT` hanya masuk audit log.
11. Status `COMPLETED` dan `CANCELLED` bersifat terminal.

## 4. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_worship_public_schedule` | jadwal `PUBLISHED` dengan tanggal ≥ hari ini, kategori, petugas publik | website publik |
| `v_worship_schedule_detail` | jadwal + petugas + rekap | detail CMS |
| `v_worship_report_monthly` | agregat per bulan, kategori, lokasi; jumlah jadwal, total kehadiran, rata-rata | laporan |

## 5. Klasifikasi dan akses

| Data | Klasifikasi | Akses |
| :--- | :--- | :--- |
| Tanggal, jam, lokasi, tema, kategori | Public | website publik setelah dipublikasikan |
| Nama petugas dan peran | Public | website publik setelah dipublikasikan |
| Asal petugas eksternal | Public | website publik |
| Kontak petugas eksternal | Confidential | `worship.manage` |
| Catatan jadwal | Internal | `worship.read` |
| Rekap kehadiran | Internal | `worship.read` |
| Alasan revisi dan snapshot | Confidential | `worship.read` (tanpa kontak) |
