# Ministries — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/ministries`

## 1. Entity relationship

```mermaid
erDiagram
    ministry_categories ||--o{ ministries : groups
    ministries ||--o{ ministry_periods : has
    ministries ||--o{ ministry_positions : defines
    ministries ||--o{ ministry_memberships : includes
    members ||--o{ ministry_memberships : joins
    ministry_memberships ||--o{ ministry_assignments : holds
    ministry_positions ||--o{ ministry_assignments : assigned
    ministry_periods ||--o{ ministry_memberships : scopes
```

## 2. Tabel

### ministry_categories

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `code` | varchar(30) | no | — | unique, `^[A-Z][A-Z0-9_]{1,29}$` | Internal |
| `name` | varchar(100) | no | — | — | Public |
| `description` | varchar(255) | yes | null | — | Internal |
| `is_active` | boolean | no | true | — | Internal |
| `sort_order` | smallint | no | 0 | 0–999 | Public |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Data awal: `ANAK`, `PEMUDA`, `DEWASA`, `MUSIK`, `DIAKONIA`, `UMUM`.
Aturan hapus: tidak ada delete; `is_active = false`.

### ministries

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `code` | varchar(30) | no | — | unique, format kode | Internal | Immutable setelah ada anggota |
| `name` | varchar(100) | no | — | — | Public | |
| `category_id` | uuid | no | — | FK ministry_categories, `RESTRICT` | Public | |
| `description` | varchar(500) | yes | null | — | Public | |
| `established_date` | date | yes | null | ≤ hari ini | Internal | |
| `status` | enum `ministry_status` | no | `ACTIVE` | `ACTIVE` / `INACTIVE` | Internal | |
| `is_public` | boolean | no | true | — | Internal | |
| `sort_order` | smallint | no | 0 | 0–999 | Public | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Index: `ministries(status)`, `ministries(category_id)`, `lower(name)`, `ministries(is_public, sort_order)`.
Aturan hapus: tidak ada delete. Nonaktifkan hanya bila tidak ada anggota aktif dan tidak ada periode aktif.

### ministry_periods

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `ministry_id` | uuid | no | — | FK ministries, `RESTRICT` | Internal |
| `name` | varchar(100) | no | — | unik per komisi | Internal |
| `start_date` | date | no | — | — | Internal |
| `end_date` | date | no | — | > start, ≤ start + 10 tahun | Internal |
| `is_active` | boolean | no | false | maksimal satu per komisi | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ux_ministry_period_unique_name` | unique `(ministry_id, name)` |
| `ux_ministry_period_active` | unique `(ministry_id) WHERE is_active = true` |
| `ck_ministry_period_range` | `CHECK (end_date > start_date)` |
| `ux_ministry_period_id_ministry` | unique `(id, ministry_id)` — dipakai composite FK |

Index: `ministry_periods(ministry_id, is_active)`, `ministry_periods(start_date DESC)`.

### ministry_positions

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `ministry_id` | uuid | no | — | FK ministries, `RESTRICT` | Internal |
| `code` | varchar(30) | no | — | unik per komisi | Public |
| `name` | varchar(100) | no | — | — | Public |
| `max_holders` | smallint | no | 1 | 1–20 | Internal |
| `sort_order` | smallint | no | 0 | — | Public |
| `is_active` | boolean | no | true | — | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint: `unique(ministry_id, code)`, `unique(id, ministry_id)` untuk composite FK.
Index: `ministry_positions(ministry_id, is_active, sort_order)`.
Data posisi dibuat per komisi saat komisi dibuat (default: `KETUA`, `SEKRETARIS`, `ANGGOTA`) atau manual.

### ministry_memberships

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `ministry_id` | uuid | no | — | FK ministries, `RESTRICT` | Internal | |
| `member_id` | uuid | no | — | FK members, `RESTRICT` | Internal | |
| `period_id` | uuid | no | — | composite FK `(period_id, ministry_id)` | Internal | Periode harus milik komisi yang sama |
| `joined_at` | date | no | — | ≤ hari ini, di dalam periode | Internal | |
| `left_at` | date | yes | null | ≥ joined_at, ≤ hari ini | Internal | Null = aktif |
| `reason` | varchar(200) | yes | null | wajib bila left_at terisi | Confidential | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Constraint:

| Nama | Definisi | Tujuan |
| :--- | :--- | :--- |
| `ux_ministry_membership_active` | unique `(ministry_id, member_id) WHERE left_at IS NULL` | Satu keanggotaan aktif per komisi |
| `fk_membership_period_ministry` | FK `(period_id, ministry_id)` → `ministry_periods(id, ministry_id)` | Konsistensi komisi |
| `ck_membership_dates` | `CHECK (left_at IS NULL OR left_at >= joined_at)` | |

Index: `ministry_memberships(ministry_id) WHERE left_at IS NULL`, `ministry_memberships(member_id, joined_at DESC)`, `ministry_memberships(period_id)`.

Aturan hapus: tidak ada delete. Keluar = isi `left_at` dan `reason`.

### ministry_assignments

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `ministry_id` | uuid | no | — | FK ministries, `RESTRICT` | Internal |
| `membership_id` | uuid | no | — | composite FK `(membership_id, ministry_id)` | Internal |
| `position_id` | uuid | no | — | composite FK `(position_id, ministry_id)` | Internal |
| `start_date` | date | no | — | di dalam periode keanggotaan | Internal |
| `end_date` | date | yes | null | ≥ start | Internal |
| `is_active` | boolean | no | true | true bila end_date null | Internal |
| `reason` | varchar(200) | yes | null | wajib saat diakhiri manual | Confidential |
| `created_by` | uuid | no | — | FK users | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ux_ministry_assignment_member_active` | unique `(membership_id) WHERE is_active = true` |
| `fk_assignment_membership` | FK `(membership_id, ministry_id)` → `ministry_memberships(id, ministry_id)` |
| `fk_assignment_position` | FK `(position_id, ministry_id)` → `ministry_positions(id, ministry_id)` |

Index: `ministry_assignments(position_id, is_active)`, `ministry_assignments(ministry_id, is_active)`.
Kapasitas `max_holders` diperiksa service dalam transaksi dengan `SELECT ... FOR UPDATE` pada baris posisi.

## 3. Aturan integritas

1. Anggota boleh punya banyak keanggotaan aktif di komisi berbeda (BR-008), tetapi hanya satu per komisi.
2. Keanggotaan tidak memerlukan posisi struktural (BR-009) dan tidak memberi permission.
3. Satu anggota hanya boleh punya satu jabatan aktif per komisi.
4. Jumlah jabatan aktif per posisi tidak melebihi `max_holders` per periode.
5. Keanggotaan dan jabatan harus berada di periode yang sama dengan komisi yang sama.
6. Komisi `INACTIVE` tidak boleh menerima keanggotaan, periode, atau jabatan baru.
7. Saat anggota menjadi `DECEASED` atau `TRANSFERRED`, domain `members` memicu penutupan keanggotaan dan jabatan aktif. Penutupan dilakukan dalam transaksi pemanggil lewat `ministriesService.closeMemberMemberships(memberId, effectiveDate, reason)`.
8. Penonaktifan komisi ditolak selama masih ada keanggotaan aktif atau periode aktif.
9. `ministry_positions.max_holders` tidak boleh diturunkan di bawah jumlah pemegang aktif pada periode mana pun.
10. Data keanggotaan komisi adalah Internal; hanya nama pemegang jabatan pada komisi publik yang boleh tampil di website.

## 4. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_ministry_list` | komisi + kategori + jumlah anggota aktif + periode aktif | daftar CMS |
| `v_ministry_public` | komisi publik aktif + jabatan publik + nama pemegang | website publik |
| `v_ministry_members_active` | anggota aktif + jabatan aktif | detail CMS |

## 5. Klasifikasi dan akses

| Data | Klasifikasi | Akses |
| :--- | :--- | :--- |
| Nama, deskripsi, kategori komisi | Public | publik bila `is_public` |
| Nama pemegang jabatan | Public | publik bila komisi publik |
| Daftar seluruh anggota komisi | Internal | `ministries.read` |
| Tanggal lahir, kontak, alamat anggota | tidak disimpan | diambil ringkas dari `members` bila perlu |
| Alasan keluar, catatan | Confidential | `ministries.read` |
