# Organization — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/organization`

## 1. Entity relationship

```mermaid
erDiagram
    organization_periods ||--o{ organization_assignments : contains
    organization_positions ||--o{ organization_assignments : held
    members ||--o{ organization_assignments : serves
    members ||--o{ pastor_assignments : linked_optional
```

## 2. Tabel

### organization_periods

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `name` | varchar(100) | no | — | unique | Public | Contoh \"Periode 2025–2030\" |
| `start_date` | date | no | — | ≥ 2000-01-01 | Public | |
| `end_date` | date | no | — | > `start_date`, ≤ start + 10 tahun | Public | |
| `is_active` | boolean | no | false | maksimal satu true | Internal | |
| `is_published` | boolean | no | false | hanya boleh true bila `is_active` | Public | |
| `published_at` | timestamptz | yes | null | — | Internal | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ck_org_period_range` | `CHECK (end_date > start_date)` |
| `ux_org_period_active` | unique `(is_active) WHERE is_active = true` |
| `ck_org_period_publish` | `CHECK (NOT is_published OR is_active)` |
| `ex_org_period_overlap` | `EXCLUDE USING gist (daterange(start_date, end_date, '[]') WITH &&)` bila ekstensi `btree_gist` tersedia |

Bila extension tidak tersedia, validasi tumpang tindih dilakukan di service dan wajib punya test konkurensi.

Index: `organization_periods(is_active)`, `organization_periods(start_date DESC)`.

Aturan hapus: tidak ada delete. Retensi permanen.

### organization_positions

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `code` | varchar(30) | no | — | unique, `^[A-Z][A-Z0-9_]{1,29}$` | Internal | Immutable bila ada penugasan |
| `name` | varchar(100) | no | — | — | Public | |
| `description` | varchar(255) | yes | null | — | Internal | |
| `level` | enum `org_position_level` | no | — | `MAJELIS`, `PENGURUS`, `PELAYANAN`, `LAINNYA` | Internal | |
| `max_holders` | smallint | no | 1 | 1–20 | Internal | |
| `is_active` | boolean | no | true | — | Internal | |
| `is_public` | boolean | no | false | — | Internal | |
| `sort_order` | smallint | no | 0 | 0–999 | Public | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Index: `organization_positions(is_active, sort_order)`, `organization_positions(level)`.

Data awal yang disarankan (dibuat lewat seed, bukan hardcode): `KETUA_MAJELIS`, `WAKIL_KETUA_MAJELIS`, `SEKRETARIS`, `BENDAHARA`, `ANGGOTA_MAJELIS` (max 10), `PENDETA_JEMAAT`.

Aturan hapus: tidak ada delete; gunakan `is_active = false`.

### organization_assignments

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `period_id` | uuid | no | — | FK organization_periods, `RESTRICT` | Internal | |
| `position_id` | uuid | no | — | FK organization_positions, `RESTRICT` | Internal | |
| `member_id` | uuid | no | — | FK members, `RESTRICT` | Internal | |
| `start_date` | date | no | — | di dalam periode | Internal | |
| `end_date` | date | yes | null | ≥ start, ≤ akhir periode | Internal | |
| `is_active` | boolean | no | true | true bila `end_date` null | Internal | |
| `decree_number` | varchar(50) | yes | null | — | Confidential | |
| `notes` | varchar(500) | yes | null | — | Confidential | |
| `ended_reason` | varchar(200) | yes | null | wajib bila `is_active = false` karena diakhiri manual | Confidential | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `ended_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Constraint:

| Nama | Definisi | Tujuan |
| :--- | :--- | :--- |
| `ux_org_assignment_member_active` | unique `(member_id) WHERE is_active = true` | BR-007, satu posisi struktural aktif |
| `ux_org_assignment_unique_active` | unique `(period_id, position_id, member_id) WHERE is_active = true` | Cegah duplikat |
| `ck_org_assignment_active_end` | `CHECK ((is_active AND end_date IS NULL) OR (NOT is_active))` | Konsistensi status |

Index: `organization_assignments(period_id, is_active)`, `organization_assignments(position_id, is_active)`, `organization_assignments(member_id, start_date DESC)`.

Kapasitas posisi (`max_holders`) diperiksa service dalam transaksi `SERIALIZABLE` atau dengan `SELECT ... FOR UPDATE` pada baris posisi. Constraint database tidak dapat menghitung kapasitas tanpa trigger; trigger opsional disarankan.

Aturan hapus: tidak ada delete.

### pastor_assignments

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `pastor_name` | varchar(100) | no | — | — | Public | Boleh memuat gelar |
| `pastor_member_id` | uuid | yes | null | FK members, `SET NULL` bila anggota dihapus (tidak terjadi) | Internal | Opsional |
| `type` | enum `pastor_assignment_type` | no | — | `PENDETA_JEMAAT`, `PENDETA_PEMBANTU`, `PENDETA_TAMU` | Public | |
| `start_date` | date | no | — | ≥ 2000-01-01 | Public | |
| `end_date` | date | yes | null | ≥ start_date | Internal | |
| `is_active` | boolean | no | true | true bila end_date null | Internal | |
| `decree_number` | varchar(50) | yes | null | — | Confidential | |
| `notes` | varchar(500) | yes | null | — | Confidential | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ux_pastor_single_active_jemaat` | unique `(type) WHERE is_active = true AND type = 'PENDETA_JEMAAT'` |
| `ck_pastor_date_range` | `CHECK (end_date IS NULL OR end_date >= start_date)` |

Index: `pastor_assignments(is_active, start_date DESC)`, `pastor_assignments(pastor_member_id)`.

Aturan hapus: tidak ada delete. Penugasan berakhir dengan mengisi `end_date` dan `is_active = false`.

## 3. Aturan integritas

1. Hanya satu periode `is_active = true` pada satu waktu.
2. Hanya satu periode `is_published = true` pada satu waktu; publikasi hanya untuk periode aktif.
3. Penugasan hanya boleh berada dalam rentang periodenya.
4. Anggota dengan penugasan aktif tidak boleh punya penugasan aktif lain (BR-007).
5. Jumlah penugasan aktif per posisi tidak boleh melebihi `max_holders`.
6. `organization_assignments.member_id` harus anggota `ACTIVE` saat penugasan dibuat. Bila anggota kemudian nonaktif atau meninggal, penugasan tetap tercatat dan harus diakhiri manual; CMS menampilkan peringatan.
7. `pastor_assignments` tidak pernah mengubah `members.status`.
8. `decree_number` dan `notes` tidak pernah dikirim ke API publik.
9. Perubahan periode yang membuat penugasan keluar rentang ditolak seluruhnya, bukan sebagian.
10. Penghapusan anggota tidak diizinkan; karena itu FK `RESTRICT` aman.

## 4. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_org_structure` | posisi + pemegang aktif + periode aktif | CMS struktur |
| `v_org_public_structure` | hanya posisi `is_public`, nama, foto, urutan, periode | website publik |
| `v_pastor_active` | penugasan pendeta aktif | CMS dan publik |

## 5. Klasifikasi dan akses

| Data | Klasifikasi | Akses |
| :--- | :--- | :--- |
| Nama posisi dan periode | Public | website publik |
| Nama dan foto pemegang posisi publik | Public | website publik, dengan persetujuan yang tercatat di proses gereja |
| Nomor SK, catatan | Confidential | `organization.read` |
| Daftar pemegang posisi nonpublik | Internal | `organization.read` |
| Alamat/kontak anggota | tidak diambil | domain ini tidak menyimpan kontak |
