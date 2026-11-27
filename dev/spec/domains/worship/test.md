# Worship — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Kategori

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-001 | FR-WOR-001 | Buat kategori | Login admin_gereja | Isi kode, nama, hari dan jam default | Kategori aktif tersimpan | P1 |
| TC-WOR-002 | FR-WOR-001 | Kode duplikat | Kategori ada | Buat kode sama | 409 `WOR_CATEGORY_CODE_DUPLICATE` | P1 |
| TC-WOR-003 | FR-WOR-001 | Nonaktifkan kategori terpakai | Ada jadwal `PUBLISHED` mendatang | Nonaktifkan | 409 `WOR_CATEGORY_IN_USE` | P1 |
| TC-WOR-004 | FR-WOR-001 | Nonaktifkan kategori historis | Hanya jadwal lampau | Nonaktifkan | Berhasil, jadwal lampau utuh | P2 |
| TC-WOR-005 | FR-WOR-001 | Ubah kode kategori terpakai | Kategori dipakai jadwal | PATCH `code` | 422 `WOR_CATEGORY_CODE_IMMUTABLE` | P2 |

## 2. Jadwal

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-010 | FR-WOR-002 | Buat jadwal valid | Login pendeta | Isi seluruh field wajib | Tersimpan `DRAFT` | P1 |
| TC-WOR-011 | FR-WOR-002 | Jam selesai sebelum mulai | — | Isi 08:00–07:00 | 422 `WOR_TIME_INVALID` | P1 |
| TC-WOR-012 | FR-WOR-002 | Durasi 10 menit | — | Isi 07:00–07:10 | 422 `WOR_DURATION_INVALID` | P2 |
| TC-WOR-013 | FR-WOR-002 | Durasi 7 jam | — | Isi 07:00–14:00 | 422 `WOR_DURATION_INVALID` | P2 |
| TC-WOR-014 | FR-WOR-002 | Slot duplikat | Jadwal Minggu 07:00 ada | Buat kategori, tanggal, jam sama | 409 `WOR_SCHEDULE_DUPLICATE` | P1 |
| TC-WOR-015 | FR-WOR-002 | Slot sama setelah batal | Jadwal lama `CANCELLED` | Buat slot sama | Berhasil | P2 |
| TC-WOR-016 | FR-WOR-002 | Tanggal terlalu jauh | — | Isi hari ini + 3 tahun | 422 `WOR_DATE_OUT_OF_RANGE` | P2 |
| TC-WOR-017 | FR-WOR-002 | Kategori nonaktif | Kategori nonaktif | Buat jadwal | 422 `WOR_CATEGORY_INACTIVE` | P2 |
| TC-WOR-018 | FR-WOR-002 | Publikasi tanpa pengkhotbah | Jadwal `DRAFT` tanpa petugas | Publikasikan | 422 `WOR_PREACHER_REQUIRED` | P1 |
| TC-WOR-019 | FR-WOR-002 | Publikasi lengkap | Ada pengkhotbah | Publikasikan | `PUBLISHED`, `publishedAt` terisi, notifikasi terkirim | P1 |
| TC-WOR-020 | FR-WOR-002 | Revisi jadwal terbit tanpa alasan | Jadwal `PUBLISHED` | PATCH jam tanpa `reason` | 422 `WOR_REVISION_REASON_REQUIRED` | P1 |
| TC-WOR-021 | FR-WOR-002 | Revisi jadwal terbit dengan alasan | Sama | PATCH jam + alasan | Berhasil, status tetap `PUBLISHED`, revisi tercatat | P1 |
| TC-WOR-022 | FR-WOR-002 | Revisi tanpa perubahan | Jadwal `PUBLISHED` | PATCH nilai sama | 422 `WOR_NO_CHANGES` | P2 |
| TC-WOR-023 | FR-WOR-002 | Ubah jadwal selesai | Jadwal `COMPLETED` | PATCH tema | 409 `WOR_SCHEDULE_LOCKED` | P1 |
| TC-WOR-024 | FR-WOR-002 | Batalkan jadwal | Jadwal `PUBLISHED` | POST cancel + alasan | `CANCELLED`, notifikasi pembatalan | P1 |
| TC-WOR-025 | FR-WOR-002 | Batalkan tanpa alasan | Jadwal `PUBLISHED` | POST cancel tanpa alasan | 422 `WOR_CANCEL_REASON_REQUIRED` | P2 |
| TC-WOR-026 | FR-WOR-002 | Tandai selesai | Jadwal `PUBLISHED` lampau | POST complete | `COMPLETED`, `completedAt` terisi | P1 |
| TC-WOR-027 | FR-WOR-002 | Publikasi tidak bisa diulang | Jadwal `PUBLISHED` | Publikasikan lagi | 409 `WOR_SCHEDULE_LOCKED`/state invalid | P3 |
| TC-WOR-028 | FR-WOR-002 | Konkurensi slot | Dua admin membuat slot sama | Kirim paralel | Satu berhasil, satu 409 | P1 |

## 3. Petugas

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-030 | FR-WOR-003 | Tambah petugas anggota | Anggota aktif | Tambah sebagai Liturgi | Tersimpan | P1 |
| TC-WOR-031 | FR-WOR-003 | Tambah petugas eksternal | — | Isi nama, asal, kontak | Tersimpan, kontak tidak tampil publik | P1 |
| TC-WOR-032 | FR-WOR-003 | Dua sumber identitas | — | Isi `memberId` dan `externalName` | 422 `WOR_OFFICER_IDENTITY_CONFLICT` | P1 |
| TC-WOR-033 | FR-WOR-003 | Tanpa sumber identitas | — | Kosongkan keduanya | 422 `WOR_OFFICER_IDENTITY_REQUIRED` | P1 |
| TC-WOR-034 | FR-WOR-003 | Anggota dua tugas | Anggota sudah sebagai Pujian | Tambah sebagai Multimedia | 409 `WOR_OFFICER_DUPLICATE_MEMBER` | P1 |
| TC-WOR-035 | FR-WOR-003 | Pengkhotbah kedua | Pengkhotbah sudah ada | Tambah pengkhotbah | 409 `WOR_OFFICER_ROLE_FULL` | P1 |
| TC-WOR-036 | FR-WOR-003 | Pujian banyak orang | Peran Pujian | Tambah 5 anggota | Semua berhasil sampai kapasitas 20 | P2 |
| TC-WOR-037 | FR-WOR-003 | Anggota nonaktif | Anggota `INACTIVE` | Tambah sebagai petugas | 422 `WOR_MEMBER_NOT_ACTIVE` | P1 |
| TC-WOR-038 | FR-WOR-003 | Hapus petugas jadwal terbit | Jadwal `PUBLISHED` | DELETE tanpa alasan | 422 validasi alasan | P1 |
| TC-WOR-039 | FR-WOR-003 | Hapus petugas jadwal selesai | Jadwal `COMPLETED` | DELETE | 409 `WOR_SCHEDULE_LOCKED` | P2 |
| TC-WOR-040 | FR-WOR-003 | Nama eksternal dobel | Nama sama sudah ada sebagai eksternal | Tambah lagi | Peringatan, perlu konfirmasi | P3 |

## 4. Revisi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-050 | FR-WOR-004 | Revisi tercatat | Jadwal `PUBLISHED` | Ubah tema + alasan | `schedule_revisions` bertambah, `changedFields` berisi `theme` | P1 |
| TC-WOR-051 | FR-WOR-004 | Snapshot sebelum/sesudah | — | Lihat detail revisi | `before` dan `after` sesuai | P1 |
| TC-WOR-052 | FR-WOR-004 | Revisi `DRAFT` | Jadwal `DRAFT` | Ubah tema | Tidak ada baris revisi, audit log ada | P2 |
| TC-WOR-053 | FR-WOR-004 | Revisi tidak memuat kontak | Petugas eksternal punya kontak | Ubah petugas | Snapshot tanpa `externalContact` | P1 |
| TC-WOR-054 | FR-WOR-004 | Riwayat setelah batal | Jadwal `CANCELLED` punya revisi | Buka tab riwayat | Revisi tetap tampil | P2 |
| TC-WOR-055 | FR-WOR-004 | Append-only | — | Coba PATCH/DELETE revisi | Tidak ada endpoint, 405/404 | P2 |

## 5. Kehadiran

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-060 | FR-WOR-005 | Catat kehadiran | Jadwal kemarin | Isi 120 dan 15 | Total 135, jadwal `COMPLETED` | P1 |
| TC-WOR-061 | FR-WOR-005 | Jadwal mendatang | Jadwal besok | Catat kehadiran | 422 `WOR_ATTENDANCE_FUTURE` | P1 |
| TC-WOR-062 | FR-WOR-005 | Rekap ganda | Rekap ada | POST lagi | 409 `WOR_ATTENDANCE_EXISTS` | P1 |
| TC-WOR-063 | FR-WOR-005 | Jadwal dibatalkan | `CANCELLED` | Catat kehadiran | 422 `WOR_ATTENDANCE_CANCELLED` | P2 |
| TC-WOR-064 | FR-WOR-005 | Angka negatif | — | Isi -1 | 422 `VALIDATION_ERROR` | P2 |
| TC-WOR-065 | FR-WOR-005 | Angka terlalu besar | — | Isi 10.001 | 422 `WOR_ATTENDANCE_TOO_LARGE` | P2 |
| TC-WOR-066 | FR-WOR-005 | Ubah rekap dalam 7 hari | Rekap 2 hari lalu | PATCH tanpa alasan | Berhasil | P2 |
| TC-WOR-067 | FR-WOR-005 | Ubah rekap setelah 7 hari | Rekap 10 hari lalu | PATCH tanpa alasan | 422 alasan wajib | P1 |
| TC-WOR-068 | FR-WOR-005 | Total otomatis | — | Ubah jumlah anggota | `totalCount` ikut berubah | P1 |
| TC-WOR-069 | FR-WOR-005 | Sekretaris mencatat | Login sekretaris | Catat kehadiran | Berhasil | P1 |

## 6. Laporan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-070 | FR-WOR-006 | Ringkasan laporan | 20 jadwal `COMPLETED` | Buka laporan | Total kehadiran = jumlah rekap | P1 |
| TC-WOR-071 | FR-WOR-006 | `DRAFT` tidak dihitung | Ada jadwal `DRAFT` | Buka laporan | `DRAFT` tidak masuk hitungan | P2 |
| TC-WOR-072 | FR-WOR-006 | Batal dihitung terpisah | 2 jadwal `CANCELLED` | Buka laporan | `cancelledCount` = 2, tidak masuk rata-rata | P2 |
| TC-WOR-073 | FR-WOR-006 | Filter kategori | Dua kategori | Filter satu kategori | Hanya data kategori itu | P2 |
| TC-WOR-074 | FR-WOR-006 | Rentang > 5 tahun | — | Isi 2015–2026 | 422 `WOR_REPORT_RANGE_TOO_LONG` | P2 |
| TC-WOR-075 | FR-WOR-006 | Export CSV | Ada data | GET export csv | Berkas terunduh, header sesuai | P1 |
| TC-WOR-076 | FR-WOR-006 | Export tanpa permission | Login diaken | GET export | 403 | P1 |
| TC-WOR-077 | FR-WOR-006 | Export dicatat | — | Export | Audit `REPORT_EXPORTED` tercatat | P3 |
| TC-WOR-078 | FR-WOR-006 | Data kosong | Rentang tanpa jadwal | Export | Berkas header saja, tanpa error | P3 |

## 7. Publik dan otorisasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WOR-080 | FR-WOR-002 | Publik hanya lihat terbit | Jadwal `DRAFT` dan `PUBLISHED` | GET publik | Hanya `PUBLISHED` tampil | P1 |
| TC-WOR-081 | FR-WOR-002 | Publik tanpa data internal | — | Periksa payload | Tanpa `id`, `memberId`, kontak, rekap, catatan | P1 |
| TC-WOR-082 | FR-WOR-002 | Publik tanpa jadwal mendatang | Semua jadwal lampau | GET publik | `data` kosong, HTTP 200 | P2 |
| TC-WOR-083 | FR-WOR-002 | Cache invalidasi | Halaman publik di-cache | Ubah tema jadwal | Data baru tampil setelah revalidate | P2 |
| TC-WOR-084 | FR-WOR-001 | Kelola kategori tanpa izin | Login sekretaris | POST kategori | 403 | P1 |
| TC-WOR-085 | FR-WOR-002 | Kelola jadwal tanpa izin | Login sekretaris | POST schedule | 403 | P1 |
| TC-WOR-086 | FR-WOR-002 | Publikasi tanpa izin | Login sekretaris | POST publish | 403 | P1 |
| TC-WOR-087 | FR-WOR-003 | Kelola petugas tanpa izin | Login diaken | POST officers | 403 | P1 |
| TC-WOR-088 | FR-WOR-005 | Catat kehadiran tanpa izin | Login diaken | POST attendance | 403 | P1 |

## 8. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-WOR-001 | 6 | 001, 004 | 002, 003, 005, 084 |
| FR-WOR-002 | 25 | 010, 015, 019, 021, 024, 026 | 011–014, 016–018, 020, 022, 023, 025, 027, 028, 080–083, 085, 086 |
| FR-WOR-003 | 12 | 030, 031, 036 | 032–035, 037–039, 040, 087 |
| FR-WOR-004 | 6 | 050, 051, 054 | 052, 053, 055 |
| FR-WOR-005 | 11 | 060, 066, 068, 069 | 061–065, 067, 088 |
| FR-WOR-006 | 9 | 070, 075 | 071–074, 076–078 |
