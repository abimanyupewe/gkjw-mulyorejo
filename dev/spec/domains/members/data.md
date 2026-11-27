# Members — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/members`

## 1. Entity relationship

```mermaid
erDiagram
    member_categories ||--o{ members : classifies
    members ||--o{ member_contacts : has
    members ||--o{ member_status_histories : changes
    members ||--o{ church_transfers : transfers
    members ||--o{ death_confirmations : confirmed_by
    members ||--o{ family_members : joins
```

`family_members` dimiliki domain `families`; direlasikan ke `members` lewat `member_id`.

## 2. Tabel

### member_categories

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `code` | varchar(30) | no | — | unique, `^[A-Z][A-Z0-9_]{1,29}$` | Internal | Immutable |
| `name` | varchar(100) | no | — | — | Internal | |
| `description` | varchar(255) | yes | null | — | Internal | |
| `is_active` | boolean | no | true | — | Internal | |
| `sort_order` | smallint | no | 0 | — | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Data awal: `BAPTIS` (Baptis), `SIDI` (Sidi), `BELUM_SIDI` (Belum Sidi).
Aturan hapus: `RESTRICT`; gunakan `is_active = false`.

### members

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `member_number` | varchar(10) | no | — | unique, `^MBR-\d{6}$` | Public | Dibuat sistem, immutable |
| `full_name` | varchar(100) | no | — | — | Internal | Nama tampilan |
| `normalized_name` | varchar(100) | no | — | — | Internal | Lowercase tanpa gelar dan diakritik, untuk duplikat dan pencarian |
| `gender` | enum `gender` | no | — | `MALE` / `FEMALE` | Internal | |
| `birth_place` | varchar(100) | yes | null | — | Internal | |
| `birth_date` | date | yes | null | ≥ 1900-01-01, ≤ hari ini | Confidential | |
| `nik` | varchar(16) | yes | null | unique bila tidak null, 16 digit | Restricted | Tersamar di API |
| `photo_url` | text | yes | null | — | Internal | Signed URL, bukan URL publik |
| `photo_public_id` | varchar(255) | yes | null | — | Restricted | ID storage |
| `category_id` | uuid | no | — | FK member_categories, `RESTRICT` | Internal | |
| `status` | enum `member_status` | no | `ACTIVE` | — | Internal | |
| `address_street` | varchar(200) | yes | null | — | Confidential | Override alamat keluarga |
| `address_rt` | varchar(3) | yes | null | `^\d{1,3}$` | Confidential | |
| `address_rw` | varchar(3) | yes | null | `^\d{1,3}$` | Confidential | |
| `address_village` | varchar(100) | yes | null | — | Confidential | |
| `address_district` | varchar(100) | yes | null | — | Confidential | |
| `address_city` | varchar(100) | yes | null | — | Confidential | |
| `address_province` | varchar(100) | yes | null | — | Confidential | |
| `address_postal_code` | varchar(5) | yes | null | `^\d{5}$` | Confidential | |
| `notes` | varchar(500) | yes | null | — | Confidential | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `gender`: `MALE`, `FEMALE`.
Enum `member_status`: `ACTIVE`, `INACTIVE`, `TRANSFERRED`, `DECEASED`.

Index: `members(member_number)`, `members(status)`, `members(category_id)`, `members(normalized_name)`, `members(birth_date)`. Index parsial `members(nik) WHERE nik IS NOT NULL`.

Aturan hapus: tidak ada hard delete. `RESTRICT` dari seluruh tabel yang merujuk.

Retensi: permanen (ADR-002).

Catatan alamat: alamat anggota adalah override. Bila seluruh field alamat kosong, alamat keluarga dipakai saat ditampilkan. Alamat keluarga tidak pernah ditimpa oleh perubahan anggota.

### member_contacts

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `member_id` | uuid | no | — | FK members, `ON DELETE RESTRICT` | Internal |
| `type` | enum `contact_type` | no | — | `PHONE` / `EMAIL` / `WHATSAPP` | Internal |
| `value` | varchar(254) | no | — | format sesuai tipe | Confidential |
| `is_primary` | boolean | no | false | maksimal satu primary per tipe per anggota | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Index: `member_contacts(member_id)`.
Constraint unik parsial: `(member_id, type) WHERE is_primary = true`.

Aturan: nomor telepon disimpan normalisasi `+62...`. Email disimpan lowercase.

### member_status_histories

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `member_id` | uuid | no | — | FK members, `RESTRICT` | Internal |
| `from_status` | enum `member_status` | yes | null | null untuk pembuatan | Internal |
| `to_status` | enum `member_status` | no | — | — | Internal |
| `effective_date` | date | no | — | ≤ hari ini | Internal |
| `reason` | varchar(200) | yes | null | wajib untuk perubahan manual | Confidential |
| `actor_id` | uuid | no | — | FK users | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |

Append-only: tidak ada `updated_at`, tidak ada update atau delete.
Index: `member_status_histories(member_id, created_at DESC)`.

### church_transfers

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `member_id` | uuid | no | — | FK members, `RESTRICT` | Internal |
| `direction` | enum `transfer_direction` | no | — | `IN` / `OUT` | Internal |
| `church_name` | varchar(150) | no | — | — | Internal |
| `transfer_date` | date | no | — | ≤ hari ini | Internal |
| `letter_number` | varchar(50) | yes | null | unik bila tidak null | Internal |
| `notes` | varchar(500) | yes | null | — | Confidential |
| `actor_id` | uuid | no | — | FK users | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |

Index: `church_transfers(member_id, transfer_date DESC)`, `church_transfers(letter_number)`.

### death_confirmations (dimiliki domain administration)

Domain `members` membaca tabel ini. Struktur minimum yang dibutuhkan:

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | uuid | no | PK |
| `member_id` | uuid | no | FK members, unik — satu konfirmasi per anggota |
| `death_date` | date | no | ≤ hari ini |
| `death_place` | varchar(150) | yes | |
| `cause` | varchar(150) | yes | |
| `document_number` | varchar(50) | yes | |
| `notes` | varchar(500) | yes | |
| `confirmed_by` | uuid | no | FK users |
| `administration_id` | uuid | yes | Relasi ke catatan administrasi bila dibuat |
| `created_at` | timestamptz | no | |

Constraint: `unique(member_id)`.

Domain `members` tidak menulis langsung ke tabel ini. Penulisan lewat `administrationService.createDeathConfirmation()` dalam transaksi pemanggil.

## 3. Sequence

| Sequence | Format | Reset |
| :--- | :--- | :--- |
| `member_number_seq` | `MBR-` + 6 digit | Tidak reset; global |

Sequence dinaikkan di dalam transaksi penyimpanan. Nomor yang gagal karena rollback boleh menghasilkan gap; gap diterima dan tidak boleh dipakai ulang.

Batas: setelah 999.999 anggota, sistem harus menaikkan lebar digit. Bukan masalah MVP (asumsi maksimal 2.000 anggota).

## 4. Aturan integritas

1. `normalized_name` diisi oleh aplikasi, bukan trigger; wajib diisi pada setiap insert dan update nama.
2. `status = DECEASED` wajib memiliki baris `death_confirmations` dengan `member_id` yang sama. Ditegakkan di service, diperiksa ulang oleh constraint trigger.
3. `status = TRANSFERRED` wajib memiliki baris `church_transfers` arah `OUT` terakhir.
4. `nik` tidak boleh muncul di indeks teks penuh, log, atau tabel audit.
5. `photo_url` tidak pernah disimpan sebagai URL publik permanen.
6. `member_contacts` maksimal 1 telepon utama, 1 email utama, 1 WhatsApp utama per anggota.
7. FK `created_by` dan `updated_by` memakai `ON DELETE RESTRICT`; akun CMS tidak pernah dihapus.
8. Perubahan alamat anggota tidak mengubah alamat keluarga.
9. Anggota `DECEASED` tidak boleh punya baris `family_members` aktif; penutupan dilakukan dalam transaksi yang sama.

## 5. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_member_list` | members + kategori + telepon utama + keluarga aktif + jumlah anggota keluarga | daftar dan pencarian |
| `v_member_export` | kolom export, tanpa NIK | export default |
| `v_member_export_with_nik` | kolom export + NIK | export dengan permission |

View tidak boleh dipakai untuk mutasi.

## 6. Klasifikasi dan akses

| Data | Klasifikasi | Permission minimum |
| :--- | :--- | :--- |
| Nama, jenis kelamin, kategori, status | Internal | `members.read` |
| Tempat/tanggal lahir | Confidential | `members.read` |
| Alamat dan kontak | Confidential | `members.read` |
| NIK | Restricted | `members.nik.read` untuk nilai penuh |
| Foto | Internal | `members.read` |
| Catatan | Confidential | `members.read` (hanya role dengan akses anggota) |

Data anggota tidak pernah dikirim ke website publik kecuali nama, foto, dan jabatan pada halaman struktur organisasi, yang dikelola domain `organization`.
