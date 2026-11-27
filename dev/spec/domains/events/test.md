# Events — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Event

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-EVT-001 | FR-EVT-001 | Buat event draf | Login sekretaris | Isi judul, kategori, deskripsi | Tersimpan `DRAFT`, slug unik | P1 |
| TC-EVT-002 | FR-EVT-001 | Slug bentrok | Slug sudah ada | Buat judul sama | Slug diberi sufiks, tidak error | P2 |
| TC-EVT-003 | FR-EVT-001 | Publikasi tanpa jadwal | Event tanpa jadwal | Publikasikan | 422 `EVT_SCHEDULE_REQUIRED` | P1 |
| TC-EVT-004 | FR-EVT-001 | Publikasi tanpa deskripsi | Event tanpa deskripsi | Publikasikan | 422 `EVT_DESCRIPTION_REQUIRED` | P2 |
| TC-EVT-005 | FR-EVT-001 | Publikasi valid | Ada jadwal dan deskripsi | Publikasikan | `PUBLISHED`, tampil publik | P1 |
| TC-EVT-006 | FR-EVT-001 | Batalkan event | Event `PUBLISHED` dengan 5 peserta | POST cancel + alasan | `CANCELLED`, 5 peserta `CANCELLED`, notifikasi | P1 |
| TC-EVT-007 | FR-EVT-001 | Batalkan tanpa alasan | Event `PUBLISHED` | POST cancel kosong | 422 `EVT_CANCEL_REASON_REQUIRED` | P2 |
| TC-EVT-008 | FR-EVT-001 | Ubah event selesai | Event `COMPLETED` | PATCH judul | 409 `EVT_EVENT_LOCKED` | P1 |
| TC-EVT-009 | FR-EVT-001 | Selesai otomatis | Semua jadwal lewat | Jalankan job harian | Status `COMPLETED` | P2 |
| TC-EVT-010 | FR-EVT-001 | Hapus event tidak tersedia | — | Cek API | Tidak ada endpoint delete | P3 |

## 2. Jadwal

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-EVT-011 | FR-EVT-002 | Tambah dua jadwal | Event `DRAFT` | Tambah jadwal hari 1 dan 2 | Keduanya tersimpan, urut kronologis | P1 |
| TC-EVT-012 | FR-EVT-002 | Jadwal beririsan | Ada jadwal 16:00–20:00 | Tambah 18:00–21:00 tanggal sama | 409 `EVT_SCHEDULE_OVERLAP` | P1 |
| TC-EVT-013 | FR-EVT-002 | Jam terbalik | — | Isi 20:00–16:00 | 422 `EVT_SCHEDULE_TIME_INVALID` | P2 |
| TC-EVT-014 | FR-EVT-002 | Hapus jadwal terakhir terbit | Event `PUBLISHED`, satu jadwal | DELETE | 422 `EVT_LAST_SCHEDULE` | P1 |
| TC-EVT-015 | FR-EVT-002 | Hapus salah satu jadwal | Event `PUBLISHED`, dua jadwal | DELETE satu | Berhasil, rentang event dihitung ulang | P2 |
| TC-EVT-016 | FR-EVT-002 | Ubah jadwal terbit | Event `PUBLISHED`, peserta beremail | PATCH jam | Notifikasi antre untuk peserta aktif | P1 |
| TC-EVT-017 | FR-EVT-002 | Ubah judul sesi | Event `PUBLISHED` | PATCH `title` | Tidak ada notifikasi | P3 |
| TC-EVT-018 | FR-EVT-002 | Ubah jadwal selesai | Event `COMPLETED` | PATCH | 409 `EVT_EVENT_LOCKED` | P1 |

## 3. Pendaftaran

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-EVT-020 | FR-EVT-003 | Konfigurasi pendaftaran | Event `PUBLISHED` | Isi periode dan kuota 60 | Tersimpan, status `SCHEDULED`/`OPEN` | P1 |
| TC-EVT-021 | FR-EVT-003 | Periode terbalik | — | `opensAt` > `closesAt` | 422 `EVT_REGISTRATION_PERIOD_INVALID` | P1 |
| TC-EVT-022 | FR-EVT-003 | Tutup melewati jadwal | Jadwal terakhir 18 Des | `closesAt` 20 Des | 422 `EVT_REGISTRATION_AFTER_SCHEDULE` | P2 |
| TC-EVT-023 | FR-EVT-003 | Kuota nol | — | Isi kuota 0 | 422 `EVT_QUOTA_INVALID` | P2 |
| TC-EVT-024 | FR-EVT-003 | Buka pendaftaran event draf | Event `DRAFT` | POST open | 422 `EVT_EVENT_NOT_PUBLISHED` | P1 |
| TC-EVT-025 | FR-EVT-003 | Kuota penuh | 10 peserta aktif, kuota 10 | GET status | `effectiveStatus: FULL` | P1 |
| TC-EVT-026 | FR-EVT-003 | Turunkan kuota di bawah peserta | 8 peserta, kuota 10 | Ubah kuota 5 | 409 `EVT_QUOTA_BELOW_REGISTERED` | P2 |
| TC-EVT-027 | FR-EVT-003 | Tutup lebih awal | Pendaftaran `OPEN` | Close + alasan | `isOpen` false, pendaftaran publik 422 | P1 |
| TC-EVT-028 | FR-EVT-003 | Kuota tanpa batas | Kuota null | Daftar 200 peserta | Semua berhasil, status tetap `OPEN` | P3 |

## 4. Peserta

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-EVT-030 | FR-EVT-004 | Daftar publik valid | Pendaftaran `OPEN`, kuota tersedia | Isi nama, email, consent | Peserta `REGISTERED`, email terkirim | P1 |
| TC-EVT-031 | FR-EVT-004 | Daftar saat tutup | Pendaftaran `CLOSED` | POST publik | 422 `EVT_REGISTRATION_NOT_OPEN` | P1 |
| TC-EVT-032 | FR-EVT-004 | Kuota penuh | Kuota tercapai | POST publik | 409 `EVT_QUOTA_FULL` | P1 |
| TC-EVT-033 | FR-EVT-004 | Anggota sudah terdaftar | Anggota aktif terdaftar | Daftar lagi | 409 `EVT_PARTICIPANT_DUPLICATE` | P1 |
| TC-EVT-034 | FR-EVT-004 | Tanpa kontak | — | Daftar tanpa email/telepon | 422 `EVT_CONTACT_REQUIRED` | P2 |
| TC-EVT-035 | FR-EVT-004 | Tanpa consent | — | Daftar tanpa centang | 422 validasi consent | P1 |
| TC-EVT-036 | FR-EVT-004 | Dua sumber identitas | — | Isi memberId dan nama eksternal | 422 `EVT_PARTICIPANT_IDENTITY_CONFLICT` | P2 |
| TC-EVT-037 | FR-EVT-004 | Anggota nonaktif | Anggota `INACTIVE` | Daftar dengan nomor anggota | 422 `EVT_MEMBER_NOT_ACTIVE` | P1 |
| TC-EVT-038 | FR-EVT-004 | Tambah peserta staf | Pendaftaran `CLOSED`, event belum mulai | POST internal | Berhasil, `createdBy` terisi | P2 |
| TC-EVT-039 | FR-EVT-004 | Batalkan peserta | Peserta aktif | POST status `CANCELLED` + alasan | Kuota bertambah, status `CANCELLED` | P1 |
| TC-EVT-040 | FR-EVT-004 | Batalkan dua kali | Peserta `CANCELLED` | Batalkan lagi | 409 `EVT_PARTICIPANT_ALREADY_CANCELLED` | P2 |
| TC-EVT-041 | FR-EVT-004 | Snapshot nama | Anggota terdaftar | Ubah nama anggota di domain members | `display_name` peserta tidak berubah | P2 |
| TC-EVT-042 | FR-EVT-004 | Rate limit publik | — | Kirim 6 pendaftaran dari IP sama dalam 1 jam | Permintaan ke-6 429 | P1 |
| TC-EVT-043 | FR-EVT-004 | Konkurensi kuota | Kuota sisa 1 | Kirim dua pendaftaran paralel | Satu berhasil, satu 409 | P1 |

## 5. Status peserta

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-EVT-050 | FR-EVT-005 | Konfirmasi | Peserta `REGISTERED` | Ubah ke `CONFIRMED` | Berhasil, email konfirmasi | P1 |
| TC-EVT-051 | FR-EVT-005 | Hadir belum mulai | Tanggal event besok | Ubah ke `ATTENDED` | 422 `EVT_EVENT_NOT_STARTED` | P1 |
| TC-EVT-052 | FR-EVT-005 | Hadir saat event | Tanggal event hari ini | Ubah ke `ATTENDED` | Berhasil | P1 |
| TC-EVT-053 | FR-EVT-005 | Transisi terlarang | Peserta `CANCELLED` | Ubah ke `CONFIRMED` | 409 `EVT_STATUS_TRANSITION_INVALID` | P1 |
| TC-EVT-054 | FR-EVT-005 | Batal setelah mulai | Event sudah mulai | Ubah ke `CANCELLED` | 422 `EVT_EVENT_ALREADY_STARTED` | P2 |
| TC-EVT-055 | FR-EVT-005 | Koreksi no-show | Peserta `NO_SHOW`, login admin_gereja | Ubah ke `ATTENDED` + alasan | Berhasil | P2 |
| TC-EVT-056 | FR-EVT-005 | Koreksi oleh sekretaris | Peserta `NO_SHOW`, login sekretaris | Ubah ke `ATTENDED` | 403 | P2 |
| TC-EVT-057 | FR-EVT-005 | Audit status | — | Ubah status | Audit memuat status lama dan baru | P3 |

## 6. Notifikasi, publik, otorisasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-EVT-060 | FR-EVT-006 | Notifikasi perubahan jadwal | 3 peserta beremail | Ubah jam jadwal | 3 job email dibuat | P1 |
| TC-EVT-061 | FR-EVT-006 | Peserta tanpa email | Peserta tanpa email | Ubah jadwal | Delivery `SKIPPED`, tanpa error | P2 |
| TC-EVT-062 | FR-EVT-006 | Email gagal | SMTP gagal | Ubah jadwal | Data tetap tersimpan, delivery `FAILED` | P2 |
| TC-EVT-063 | FR-EVT-006 | Notifikasi pembatalan | Event `PUBLISHED` | Batalkan event | Email pembatalan untuk semua peserta aktif | P1 |
| TC-EVT-064 | FR-EVT-004 | Publik tanpa daftar peserta | Event dengan 42 peserta | GET publik | Tanpa nama/email peserta, hanya jumlah | P1 |
| TC-EVT-065 | FR-EVT-001 | Event nonpublik | `isPublic = false` | GET publik | Tidak tampil | P2 |
| TC-EVT-066 | FR-EVT-001 | Event selesai tidak tampil | `COMPLETED` | GET publik | Tidak tampil | P3 |
| TC-EVT-067 | FR-EVT-001 | Kelola event tanpa izin | Login pendeta | POST /events | 403 | P1 |
| TC-EVT-068 | FR-EVT-003 | Kelola pendaftaran tanpa izin | Login pendeta | POST open | 403 | P1 |
| TC-EVT-069 | FR-EVT-004 | Kelola peserta tanpa izin | Login anggota_majelis | POST participants | 403 | P1 |
| TC-EVT-070 | FR-EVT-004 | Cache invalidasi | Halaman publik cache | Ubah judul event | Data baru tampil setelah revalidate | P3 |

## 7. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-EVT-001 | 13 | 001, 005, 009 | 002–004, 006–008, 010, 065–067 |
| FR-EVT-002 | 8 | 011, 015 | 012–014, 016–018 |
| FR-EVT-003 | 10 | 020, 025, 027, 028 | 021–024, 026, 068 |
| FR-EVT-004 | 17 | 030, 038, 039, 041 | 031–037, 040, 042, 043, 064, 069, 070 |
| FR-EVT-005 | 8 | 050, 052, 055 | 051, 053, 054, 056, 057 |
| FR-EVT-006 | 4 | 060, 063 | 061, 062 |
