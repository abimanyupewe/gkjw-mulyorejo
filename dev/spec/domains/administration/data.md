# Administration — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/administration`

## 1. Entity relationship

```mermaid
erDiagram
    administration_types ||--o{ administration_requirements : defines
    administration_types ||--o{ administrations : types
    administrations ||--o{ administration_participants : has
    administrations ||--o{ administration_submissions : requires
    administrations ||--o{ administration_documents : stores
    administrations ||--o{ administration_histories : logs
    administration_requirements ||--o{ administration_submissions : snapshot
    members ||--o{ administrations : subject_optional
    members ||--o{ death_confirmations : confirms
```

## 2. Tabel

### administration_types

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `code` | varchar(30) | no | — | unique, format kode, immutable setelah dipakai | Public |
| `name` | varchar(100) | no | — | — | Public |
| `description` | varchar(500) | yes | null | — | Internal |
| `requires_number` | boolean | no | true | — | Internal |
| `is_active` | boolean | no | true | — | Internal |
| `sort_order` | smallint | no | 0 | 0–999 | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Data awal: `BAPTIS`, `SIDI`, `PERNIKAHAN`, `KEMATIAN`, `PINDAH_MASUK`, `PINDAH_KELUAR`, `SURAT_KETERANGAN`.

Aturan hapus: tidak ada delete; nonaktif hanya bila tidak ada administrasi berstatus `DRAFT`, `SUBMITTED`, `VERIFIED`, `APPROVED`.

### administration_requirements

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `type_id` | uuid | no | — | FK administration_types, `CASCADE` | Internal |
| `code` | varchar(30) | no | — | unik per jenis | Public |
| `name` | varchar(150) | no | — | — | Public |
| `description` | varchar(500) | yes | null | — | Internal |
| `is_mandatory` | boolean | no | true | — | Internal |
| `requires_document` | boolean | no | false | — | Internal |
| `is_active` | boolean | no | true | — | Internal |
| `sort_order` | smallint | no | 0 | — | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint: `unique(type_id, code)`, `unique(id, type_id)`.
Aturan hapus: tidak ada delete; nonaktif agar tidak disalin ke administrasi baru.

### administrations

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `type_id` | uuid | no | — | FK administration_types, `RESTRICT` | Internal | Immutable |
| `administration_number` | varchar(50) | yes | null | unique | Confidential | Null sampai terbit |
| `subject_member_id` | uuid | yes | null | FK members, `RESTRICT` | Internal | |
| `subject_name` | varchar(100) | no | — | — | Confidential | Snapshot |
| `event_date` | date | no | — | ≥ 1900-01-01 | Confidential | Tanggal kejadian |
| `recorded_date` | date | no | — | ≥ `event_date`, ≤ hari ini | Confidential | Tanggal pencatatan |
| `is_historical` | boolean | no | false | true hanya bila `event_date` < `recorded_date` | Internal | |
| `status` | enum `administration_status` | no | `DRAFT` | lihat workflow | Confidential | |
| `notes` | varchar(1000) | yes | null | — | Internal | |
| `rejection_reason` | varchar(300) | yes | null | wajib saat `REJECTED` | Confidential | |
| `submitted_at` | timestamptz | yes | null | — | Internal | |
| `verified_at` | timestamptz | yes | null | — | Internal | |
| `verified_by` | uuid | yes | null | FK users | Internal | |
| `approved_at` | timestamptz | yes | null | — | Internal | |
| `approved_by` | uuid | yes | null | FK users | Internal | |
| `issued_at` | timestamptz | yes | null | — | Internal | |
| `issued_by` | uuid | yes | null | FK users | Internal | |
| `archived_at` | timestamptz | yes | null | — | Internal | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `administration_status`: `DRAFT`, `SUBMITTED`, `VERIFIED`, `APPROVED`, `ISSUED`, `ARCHIVED`, `REJECTED`.

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ux_administration_number` | unique `(administration_number)` |
| `ck_administration_dates` | `CHECK (recorded_date >= event_date)` |
| `ck_administration_event_date` | `CHECK (event_date >= DATE '1900-01-01')` |
| `ck_administration_rejection` | `CHECK (status <> 'REJECTED' OR rejection_reason IS NOT NULL)` |
| `ck_administration_historical` | `CHECK (NOT is_historical OR event_date < recorded_date)` |

Index: `administrations(status, event_date DESC)`, `administrations(type_id)`, `administrations(subject_member_id)`, `administrations(administration_number)`, `administrations(recorded_date DESC)`.

Aturan hapus: tidak ada delete.

### administration_participants

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `administration_id` | uuid | no | — | FK administrations, `CASCADE` | Internal |
| `member_id` | uuid | yes | null | FK members, `RESTRICT` | Internal |
| `name` | varchar(100) | no | — | — | Confidential |
| `role` | enum `administration_participant_role` | no | — | `SPOUSE`, `CHILD`, `PARENT`, `WITNESS`, `OTHER` | Confidential |
| `notes` | varchar(300) | yes | null | — | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |

Constraint: `ux_administration_participant` unique `(administration_id, member_id, role) WHERE member_id IS NOT NULL`.
Aturan hapus: peserta boleh dihapus selama administrasi `DRAFT`; setelah `SUBMITTED` terkunci.

### administration_submissions

Menyimpan salinan persyaratan saat administrasi dibuat agar perubahan konfigurasi tidak mengubah riwayat.

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `administration_id` | uuid | no | — | FK administrations, `CASCADE` | Internal |
| `requirement_id` | uuid | yes | null | FK administration_requirements, `SET NULL` | Internal |
| `requirement_code` | varchar(30) | no | — | — | Internal |
| `requirement_name` | varchar(150) | no | — | — | Internal |
| `is_mandatory` | boolean | no | — | — | Internal |
| `requires_document` | boolean | no | — | — | Internal |
| `is_completed` | boolean | no | false | — | Internal |
| `document_id` | uuid | yes | null | FK administration_documents, `SET NULL` | Internal |
| `notes` | varchar(300) | yes | null | — | Internal |
| `completed_at` | timestamptz | yes | null | — | Internal |
| `completed_by` | uuid | yes | null | FK users | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint: `unique(administration_id, requirement_code)`, `unique(document_id) WHERE document_id IS NOT NULL`.
Aturan hapus: tidak ada delete. Membuka kembali persyaratan mengosongkan `completed_at`/`completed_by` tetapi tidak menghapus baris.

### administration_documents

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `administration_id` | uuid | no | — | FK administrations, `RESTRICT` | Internal | |
| `requirement_id` | uuid | yes | null | FK administration_requirements, `SET NULL` | Internal | |
| `document_number` | varchar(50) | yes | null | unique bila tidak null | Confidential | |
| `original_name` | varchar(255) | no | — | — | Confidential | |
| `storage_key` | varchar(500) | no | — | unique | Confidential | Nama acak di bucket privat |
| `mime_type` | varchar(100) | no | — | allowlist | Internal | |
| `size_bytes` | integer | no | — | 1–10.485.760 | Internal | 10 MB |
| `checksum_sha256` | char(64) | no | — | — | Internal | |
| `uploaded_by` | uuid | no | — | FK users | Internal | |
| `uploaded_at` | timestamptz | no | now() | — | Internal | |
| `archived_at` | timestamptz | yes | null | — | Internal | |
| `notes` | varchar(300) | yes | null | — | Internal | |

Constraint: `ck_administration_document_size` (`size_bytes BETWEEN 1 AND 10485760`), `ck_administration_document_mime` (`mime_type IN ('application/pdf','image/jpeg','image/png')`).
Index: `administration_documents(administration_id)`, `administration_documents(archived_at)`.

Aturan hapus: tidak ada delete; arsip mengisi `archived_at`. Berkas fisik dihapus hanya lewat kebijakan retensi.

### administration_histories

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `administration_id` | uuid | no | — | FK administrations, `CASCADE` | Internal |
| `action` | enum `administration_action` | no | — | lihat daftar | Internal |
| `from_status` | enum `administration_status` | yes | null | — | Internal |
| `to_status` | enum `administration_status` | yes | null | — | Internal |
| `actor_id` | uuid | yes | null | FK users; null untuk sistem | Internal |
| `notes` | varchar(500) | yes | null | — | Confidential |
| `created_at` | timestamptz | no | now() | — | Internal |

Enum `administration_action`: `CREATED`, `UPDATED`, `SUBMITTED`, `VERIFIED`, `APPROVED`, `REJECTED`, `ISSUED`, `ARCHIVED`, `REOPENED`, `REQUIREMENT_COMPLETED`, `REQUIREMENT_REOPENED`, `PARTICIPANT_ADDED`, `PARTICIPANT_REMOVED`, `DOCUMENT_UPLOADED`, `DOCUMENT_ARCHIVED`, `HISTORICAL_IMPORTED`, `DEATH_CONFIRMED`.

Index: `administration_histories(administration_id, created_at DESC)`.
Aturan: append-only; role aplikasi tidak memiliki `UPDATE`/`DELETE`.

### death_confirmations

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `member_id` | uuid | no | — | unique, FK members, `RESTRICT` | Internal |
| `administration_id` | uuid | yes | null | unique bila tidak null, FK administrations, `SET NULL` | Internal |
| `death_date` | date | no | — | 1900-01-01 s.d. hari ini | Confidential |
| `confirmed_by_name` | varchar(100) | no | — | — | Confidential |
| `confirmed_by_relation` | varchar(100) | yes | null | — | Confidential |
| `confirmed_by` | uuid | no | — | FK users | Internal |
| `confirmed_at` | timestamptz | no | now() | — | Internal |
| `status_applied_at` | timestamptz | no | — | terisi setelah `members.markDeceased` sukses | Internal |
| `notes` | varchar(500) | yes | null | — | Confidential |

Constraint: `unique(member_id)`, `unique(administration_id) WHERE administration_id IS NOT NULL`.

## 3. Nomor administrasi

- Sequence global: `CREATE SEQUENCE administration_number_seq START 1`.
- Format: `LPAD(nextval::text, 3, '0') || '/' || type.code || '/' || roman_month(issued_at) || '/' || year(issued_at)`.
- Gap diperbolehkan bila transaksi gagal setelah `nextval`.
- Nomor tidak pernah dipakai ulang; tidak ada reset sequence.
- Nomor disimpan di `administrations.administration_number` dengan unique index.
- Jenis dengan `requires_number = false` tidak memakai sequence dan tetap `administration_number` null.

## 4. Aturan integritas

1. Persyaratan disalin ke `administration_submissions` saat administrasi dibuat; perubahan konfigurasi tidak memengaruhi administrasi lama.
2. Subjek administrasi tidak dapat diganti setelah keluar dari `DRAFT`.
3. `event_date` tidak boleh di masa depan; `recorded_date` tidak boleh sebelum `event_date`.
4. Hanya satu `death_confirmations` per anggota; konfirmasi tidak dapat dibatalkan.
5. `members.markDeceased` dipanggil dalam transaksi yang sama dengan insert `death_confirmations`; kegagalan salah satu membatalkan keduanya.
6. Nomor administrasi hanya terisi pada transisi ke `ISSUED`.
7. Administrasi `ISSUED`/`ARCHIVED` tidak dapat diubah; koreksi lewat administrasi baru.
8. Dokumen hanya dapat diunggah saat `DRAFT`.
9. Dokumen tidak pernah diakses langsung dari bucket; selalu signed URL 5 menit.
10. `administration_histories` append-only.
11. `subject_name` adalah snapshot, bukan referensi.
12. Menghapus anggota ditolak (`RESTRICT`) selama masih menjadi subjek administrasi.

## 5. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_administration_list` | administrasi + jenis + status + jumlah persyaratan belum selesai | daftar CMS |
| `v_administration_detail` | administrasi + peserta + submissions + dokumen aktif | detail CMS |
| `v_administration_workflow_stats` | jumlah per status per jenis per bulan | dashboard dan laporan |
| `v_death_confirmations` | konfirmasi kematian + anggota + administrasi | audit |

## 6. Klasifikasi dan akses

| Data | Klasifikasi | Akses |
| :--- | :--- | :--- |
| Jenis dan nama persyaratan | Public | `administration.read` |
| Administrasi dan nomor | Confidential | `administration.read` |
| Subjek dan peserta | Confidential | `administration.read` |
| Dokumen dan metadata berkas | Confidential | `administration.read`; unduh lewat signed URL |
| Riwayat workflow dan alasan penolakan | Confidential | `administration.read` |
| Konfirmasi kematian | Confidential | `administration.read` + `members.read` |
| Checksum dan storage key | Internal | tidak pernah dikirim ke klien |
