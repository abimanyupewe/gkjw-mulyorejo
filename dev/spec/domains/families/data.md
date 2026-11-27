# Families — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/families`

## 1. Entity relationship

```mermaid
erDiagram
    families ||--o{ family_members : contains
    members ||--o{ family_members : joins
    families }o--|| members : headed_by

    families {
        uuid id PK
        string family_number UK
        string name
        uuid head_member_id FK
        enum status
        string address_street
        string address_city
    }
    family_members {
        uuid id PK
        uuid family_id FK
        uuid member_id FK
        enum role
        date joined_at
        date left_at
        string reason
    }
```

## 2. Tabel

### families

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `family_number` | varchar(10) | no | — | unique, `^FAM-\d{6}$` | Public | Dibuat sistem, immutable |
| `name` | varchar(100) | no | — | — | Internal | Default \"Keluarga <nama kepala>\" |
| `head_member_id` | uuid | no | — | FK members, `RESTRICT` | Internal | Harus anggota keluarga dengan peran `HEAD` aktif |
| `address_street` | varchar(200) | yes | null | — | Confidential | |
| `address_rt` | varchar(3) | yes | null | `^\d{1,3}$` | Confidential | |
| `address_rw` | varchar(3) | yes | null | `^\d{1,3}$` | Confidential | |
| `address_village` | varchar(100) | yes | null | — | Confidential | |
| `address_district` | varchar(100) | yes | null | — | Confidential | |
| `address_city` | varchar(100) | yes | null | — | Confidential | |
| `address_province` | varchar(100) | yes | null | — | Confidential | |
| `address_postal_code` | varchar(5) | yes | null | `^\d{5}$` | Confidential | |
| `phone` | varchar(20) | yes | null | format `+62` | Confidential | Telepon rumah/keluarga |
| `status` | enum `family_status` | no | `ACTIVE` | — | Internal | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `family_status`: `ACTIVE`, `INACTIVE`.

Index: `families(family_number)`, `families(status)`, `families(head_member_id)`, `lower(name)`, `families(address_city)`.

Aturan hapus: tidak ada hard delete. `RESTRICT` dari `family_members`.

Retensi: permanen (ADR-002).

### family_members

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `family_id` | uuid | no | — | FK families, `RESTRICT` | Internal | |
| `member_id` | uuid | no | — | FK members, `RESTRICT` | Internal | |
| `role` | enum `family_role` | no | — | `HEAD` / `SPOUSE` / `CHILD` / `OTHER` | Internal | |
| `joined_at` | date | no | — | ≤ hari ini | Internal | |
| `left_at` | date | yes | null | ≥ `joined_at`, ≤ hari ini | Internal | Null = masih aktif |
| `reason` | varchar(200) | yes | null | wajib bila `left_at` tidak null | Confidential | Alasan keluar |
| `created_by` | uuid | no | — | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `family_role`: `HEAD`, `SPOUSE`, `CHILD`, `OTHER`.

Index dan constraint:

| Nama | Definisi | Tujuan |
| :--- | :--- | :--- |
| `ux_family_members_active_member` | unique `(member_id) WHERE left_at IS NULL` | BR-006, satu keluarga aktif per anggota |
| `ux_family_members_active_head` | unique `(family_id) WHERE role = 'HEAD' AND left_at IS NULL` | Satu kepala keluarga aktif |
| `ix_family_members_family_active` | `(family_id) WHERE left_at IS NULL` | Daftar anggota aktif |
| `ix_family_members_member` | `(member_id, joined_at DESC)` | Riwayat anggota |

Aturan hapus: baris tidak pernah dihapus. Keluar = mengisi `left_at` dan `reason`.

Riwayat keluarga memakai baris `family_members`, bukan tabel riwayat terpisah. Setiap perubahan peran menghasilkan baris baru? Tidak: perubahan peran diperlakukan sebagai keluar lalu masuk baru bila perlu jejak. Untuk FR-FAM-006, peran kepala lama diubah pada baris yang sama; perubahan dicatat di audit log, bukan tabel riwayat terpisah. Ini disengaja agar tabel tidak membengkak; audit log adalah sumber jejak perubahan peran.

## 3. Sequence

| Sequence | Format | Reset |
| :--- | :--- | :--- |
| `family_number_seq` | `FAM-` + 6 digit | Tidak reset; global |

Gap akibat rollback diterima. Nomor tidak pernah dipakai ulang.

## 4. Aturan integritas

1. Selama `families.status = ACTIVE`, `head_member_id` harus memiliki baris `family_members` aktif dengan `role = HEAD` pada keluarga yang sama. Ditegakkan service dan diperiksa constraint trigger. Saat keluarga dinonaktifkan, baris `HEAD` sudah tidak aktif tetapi `head_member_id` tetap menyimpan jejak kepala terakhir.
2. Anggota hanya boleh punya satu baris aktif (`left_at IS NULL`) di seluruh `family_members`.
3. Satu keluarga hanya boleh punya satu baris aktif dengan `role = HEAD`.
4. `families.status = INACTIVE` hanya boleh bila tidak ada baris `family_members` aktif.
5. Anggota `DECEASED` atau `TRANSFERRED` tidak boleh punya baris aktif; penutupan dilakukan dalam transaksi pemanggil domain `members`.
6. `families.name` tidak boleh kosong; bila pengguna mengosongkan, diisi \"Keluarga <nama kepala>\".
7. Perubahan `head_member_id` dan peran `HEAD` harus terjadi dalam satu transaksi.
8. Anggota yang dikeluarkan dapat masuk keluarga lain setelah `left_at` terisi.
9. Alamat keluarga tidak pernah ditulis ke `members`; penggabungan dilakukan saat pembacaan.

## 5. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_family_list` | families + nama kepala + jumlah anggota aktif + kota | daftar dan pencarian |
| `v_family_export` | kolom export keluarga | export |
| `v_member_family_active` | `member_id` → `family_id`, `role` untuk baris aktif | dipakai domain `members` untuk menampilkan keluarga |

View hanya untuk baca.

## 6. Klasifikasi dan akses

| Data | Klasifikasi | Permission minimum |
| :--- | :--- | :--- |
| Nomor dan nama keluarga | Internal | `families.read` |
| Kepala keluarga | Internal | `families.read` |
| Alamat dan telepon | Confidential | `families.read` |
| Riwayat keluar-masuk | Internal | `families.read` |

Alamat keluarga tidak pernah tampil di website publik. Halaman struktur organisasi memakai data dari domain `organization`, bukan domain ini.
