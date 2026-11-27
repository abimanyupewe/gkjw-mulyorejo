# Events — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/events`

## 1. Entity relationship

```mermaid
erDiagram
    events ||--o{ event_schedules : has
    events ||--o| event_registrations : configures
    events ||--o{ event_participants : registers
    members ||--o{ event_participants : joins_optional
```

## 2. Tabel

### events

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `title` | varchar(150) | no | — | — | Public | |
| `slug` | varchar(160) | no | — | unique, format slug | Public | Dipakai URL publik |
| `category` | enum `event_category` | no | — | `IBADAH`, `PELAYANAN`, `PENDIDIKAN`, `SOSIAL`, `LAINNYA` | Public | |
| `description` | text | yes | null | maks 5.000 (validasi app) | Public | Wajib saat publikasi |
| `cover_image_url` | varchar(500) | yes | null | — | Public | Rasio 16:9 |
| `is_public` | boolean | no | true | — | Internal | |
| `status` | enum `event_status` | no | `DRAFT` | `DRAFT`, `PUBLISHED`, `COMPLETED`, `CANCELLED` | Public | |
| `cancel_reason` | varchar(200) | yes | null | wajib bila `CANCELLED` | Internal | |
| `first_schedule_date` | date | yes | null | dihitung dari jadwal | Public | Denormalisasi untuk query |
| `last_schedule_date` | date | yes | null | ≥ `first_schedule_date` | Public | |
| `published_at` | timestamptz | yes | null | — | Internal | |
| `completed_at` | timestamptz | yes | null | — | Internal | |
| `created_by` | uuid | no | — | FK users | Internal | |
| `updated_by` | uuid | yes | null | FK users | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ux_events_slug` | unique `(slug)` |
| `ck_events_cancel` | `CHECK (status <> 'CANCELLED' OR cancel_reason IS NOT NULL)` |
| `ck_events_schedule_range` | `CHECK (last_schedule_date IS NULL OR first_schedule_date IS NULL OR last_schedule_date >= first_schedule_date)` |

Index: `events(status, first_schedule_date)`, `events(is_public, status)`, `events(category)`, `events(last_schedule_date)`.

Aturan hapus: tidak ada delete.

### event_schedules

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `event_id` | uuid | no | — | FK events, `CASCADE` | Internal |
| `title` | varchar(100) | yes | null | — | Public |
| `schedule_date` | date | no | — | 2000-01-01 s.d. +3 tahun | Public |
| `start_time` | time | no | — | 04:00–23:00 | Public |
| `end_time` | time | no | — | > start, ≤ start + 12 jam | Public |
| `location` | varchar(200) | no | — | — | Public |
| `notes` | varchar(500) | yes | null | — | Internal |
| `sort_order` | smallint | no | 0 | — | Public |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint:

| Nama | Definisi |
| :--- | :--- |
| `ck_event_schedule_time` | `CHECK (end_time > start_time)` |
| `ux_event_schedule_slot` | unique `(event_id, schedule_date, start_time)` |

Index: `event_schedules(event_id, schedule_date, start_time)`.

Aturan hapus: jadwal boleh dihapus bila event belum `COMPLETED`/`CANCELLED` dan bukan jadwal terakhir event `PUBLISHED`. Penghapusan tercatat di audit log.

### event_registrations

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `event_id` | uuid | no | — | unique, FK events, `CASCADE` | Internal |
| `opens_at` | timestamptz | no | — | — | Public |
| `closes_at` | timestamptz | no | — | > `opens_at` | Public |
| `quota` | integer | yes | null | 1–10.000; null = tanpa batas | Public |
| `is_open` | boolean | no | false | — | Internal |
| `opened_at` | timestamptz | yes | null | wajib bila pernah dibuka | Internal |
| `closed_at` | timestamptz | yes | null | — | Internal |
| `updated_by` | uuid | yes | null | FK users | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Constraint: `ck_event_registration_period` (`closes_at > opens_at`), `ck_event_registration_quota` (`quota IS NULL OR quota BETWEEN 1 AND 10000`).

Index: `event_registrations(event_id)`, `event_registrations(is_open, closes_at)`.

Status efektif tidak disimpan; dihitung di service dari `is_open`, waktu sekarang, `closes_at`, dan jumlah peserta aktif.

### event_participants

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `event_id` | uuid | no | — | FK events, `RESTRICT` | Internal | |
| `member_id` | uuid | yes | null | FK members, `RESTRICT` | Internal | Salah satu sumber identitas |
| `display_name` | varchar(100) | no | — | — | Internal | Snapshot nama |
| `external_email` | varchar(150) | yes | null | format email | Confidential | |
| `external_phone` | varchar(20) | yes | null | 8–20 digit, `+` opsional | Confidential | |
| `external_origin` | varchar(100) | yes | null | — | Internal | |
| `status` | enum `event_participant_status` | no | `REGISTERED` | lihat status | Internal | |
| `registered_at` | timestamptz | no | now() | — | Internal | |
| `confirmed_at` | timestamptz | yes | null | — | Internal | |
| `cancelled_at` | timestamptz | yes | null | — | Internal | |
| `cancel_reason` | varchar(200) | yes | null | wajib bila `CANCELLED` | Confidential | |
| `notes` | varchar(500) | yes | null | — | Internal | |
| `created_by` | uuid | yes | null | FK users; null untuk pendaftaran publik | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `event_participant_status`: `REGISTERED`, `CONFIRMED`, `CANCELLED`, `ATTENDED`, `NO_SHOW`.

Constraint:

| Nama | Definisi | Tujuan |
| :--- | :--- | :--- |
| `ck_event_participant_identity` | `CHECK ((member_id IS NOT NULL) <> (display_name IS NULL))` | Nama selalu ada; anggota opsional |
| `ux_event_participant_member_active` | unique `(event_id, member_id) WHERE member_id IS NOT NULL AND status <> 'CANCELLED'` | Cegah pendaftaran ganda |
| `ck_event_participant_cancel` | `CHECK (status <> 'CANCELLED' OR (cancelled_at IS NOT NULL AND cancel_reason IS NOT NULL))` | |
| `ck_event_participant_confirmed` | `CHECK (status <> 'CONFIRMED' OR confirmed_at IS NOT NULL)` | |

Catatan: `ck_event_participant_identity` di atas hanya memastikan `display_name` terisi. Aturan "pilih anggota atau nama" ditegakkan di service: `member_id` terisi → `display_name` diambil dari anggota saat itu; `member_id` null → `external_name` wajib diisi pengguna.

Index: `event_participants(event_id, status)`, `event_participants(member_id)`, `event_participants(lower(external_email))`.

Aturan hapus: tidak ada delete. Pembatalan memakai status.

## 3. Aturan integritas

1. Kuota dihitung dari status `REGISTERED`, `CONFIRMED`, `ATTENDED`, `NO_SHOW`. Pemeriksaan dan insert dilakukan dalam satu transaksi dengan `SELECT ... FOR UPDATE` pada baris `event_registrations`.
2. Satu anggota hanya boleh terdaftar sekali per event selama tidak `CANCELLED`.
3. Event `PUBLISHED` wajib punya minimal satu jadwal dan deskripsi.
4. Event `CANCELLED` membatalkan seluruh peserta non-`CANCELLED` dalam transaksi yang sama.
5. `first_schedule_date`/`last_schedule_date` dihitung ulang setiap kali jadwal berubah, dalam transaksi yang sama.
6. Mengubah `first_schedule_date`/`last_schedule_date` pada event `PUBLISHED` memicu notifikasi bila tanggal berubah.
7. `display_name` adalah snapshot; perubahan nama anggota tidak mengubah riwayat peserta.
8. Kontak peserta tidak pernah tampil di API publik atau daftar peserta publik.
9. Rate limit pendaftaran publik: 5 permintaan/jam/IP dan 30 permintaan/jam/event; kegagalan mengembalikan 429.
10. Pendaftaran publik hanya menerima `event` yang `PUBLISHED`, `is_public = true`, dan pendaftaran berstatus efektif `OPEN`.

## 4. View

| View | Isi | Dipakai |
| :--- | :--- | :--- |
| `v_event_public` | event publik yang belum selesai + jadwal + status pendaftaran efektif | website publik |
| `v_event_participant_summary` | jumlah peserta per status per event | CMS dan laporan |
| `v_event_list` | event + jumlah jadwal + jumlah peserta aktif | daftar CMS |

## 5. Klasifikasi dan akses

| Data | Klasifikasi | Akses |
| :--- | :--- | :--- |
| Judul, slug, kategori, deskripsi, jadwal, lokasi | Public | website publik |
| Jumlah peserta | Public | boleh tampil sebagai "x peserta terdaftar" tanpa nama |
| Nama peserta | Internal | `events.read` |
| Email dan telepon peserta | Confidential | `events.participant.manage` |
| Alasan pembatalan peserta | Confidential | `events.participant.manage` |
| Catatan internal event | Internal | `events.read` |
