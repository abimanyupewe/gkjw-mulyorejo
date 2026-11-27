# Organization — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Posisi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ORG-001 | FR-ORG-001 | Buat posisi valid | Login admin_gereja | Isi kode `KETUA_MAJELIS`, nama, level, kapasitas 1 | Posisi aktif tersimpan | P1 |
| TC-ORG-002 | FR-ORG-001 | Kode duplikat | Kode sudah ada | Buat posisi dengan kode sama | 409 `ORG_POSITION_CODE_DUPLICATE` | P1 |
| TC-ORG-003 | FR-ORG-001 | Kode format salah | — | Isi `ketua majelis` | 422 format kode | P2 |
| TC-ORG-004 | FR-ORG-001 | Ubah kode setelah dipakai | Posisi punya 1 penugasan | PATCH `code` | 422 `ORG_POSITION_CODE_IMMUTABLE` | P1 |
| TC-ORG-005 | FR-ORG-001 | Nonaktifkan posisi terpakai | Posisi punya penugasan aktif | Nonaktifkan | 409 `ORG_POSITION_IN_USE` | P1 |
| TC-ORG-006 | FR-ORG-001 | Kapasitas dikurangi | 3 pemegang aktif, kapasitas 5 | Ubah kapasitas jadi 2 | 422 `ORG_POSITION_CAPACITY_BELOW_USAGE` | P2 |
| TC-ORG-007 | FR-ORG-001 | Posisi nonaktif di form | Posisi nonaktif | Buat penugasan baru | Posisi tidak muncul di pilihan | P2 |

## 2. Periode

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ORG-010 | FR-ORG-002 | Buat periode | Login admin_gereja | Isi nama, 2025-01-01 s.d. 2030-12-31 | Periode tersimpan, tidak aktif | P1 |
| TC-ORG-011 | FR-ORG-002 | Tanggal akhir ≤ mulai | — | Isi akhir 2024-12-31 | 422 `ORG_PERIOD_DATE_INVALID` | P1 |
| TC-ORG-012 | FR-ORG-002 | Tumpang tindih | Periode 2020–2025 ada | Buat 2024–2030 | 409 `ORG_PERIOD_OVERLAP` | P1 |
| TC-ORG-013 | FR-ORG-002 | Rentang > 10 tahun | — | Buat 2025–2040 | 422 `ORG_PERIOD_TOO_LONG` | P2 |
| TC-ORG-014 | FR-ORG-002 | Aktifkan periode | Dua periode tidak tumpang tindih | Aktifkan periode B | Hanya B aktif, A nonaktif, audit tercatat | P1 |
| TC-ORG-015 | FR-ORG-002 | Ubah tanggal periode berpenugasan | Penugasan mulai 2025-01-01 | Ubah mulai jadi 2026-01-01 | 422 `ORG_PERIOD_ASSIGNMENT_OUT_OF_RANGE` | P1 |
| TC-ORG-016 | FR-ORG-002 | Tidak ada endpoint delete | — | Cek API | Tidak ada DELETE periode | P2 |
| TC-ORG-017 | FR-ORG-002 | Nama periode duplikat | — | Buat nama sama | 409 `ORG_PERIOD_NAME_DUPLICATE` | P2 |

## 3. Penugasan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ORG-020 | FR-ORG-003 | Penugasan valid | Anggota aktif tanpa posisi | Tugaskan sebagai Ketua Majelis | Penugasan aktif tersimpan | P1 |
| TC-ORG-021 | FR-ORG-003 | Konflik posisi global | Anggota menjabat Wakil Ketua | Tugaskan sebagai Ketua | 409 `ORG_ASSIGNMENT_CONFLICT` dengan posisi saat ini | P1 |
| TC-ORG-022 | FR-ORG-003 | Posisi penuh | Kapasitas 1 sudah terisi | Tugaskan anggota kedua | 409 `ORG_POSITION_FULL` | P1 |
| TC-ORG-023 | FR-ORG-003 | Posisi kapasitas banyak | Anggota Majelis kapasitas 10, 3 terisi | Tugaskan anggota ke-4 | Berhasil | P2 |
| TC-ORG-024 | FR-ORG-003 | Anggota nonaktif | Anggota `INACTIVE` | Tugaskan | 422 `ORG_MEMBER_NOT_ACTIVE` | P1 |
| TC-ORG-025 | FR-ORG-003 | Tanggal di luar periode | Periode mulai 2025 | Isi mulai 2024-12-01 | 422 `ORG_ASSIGNMENT_OUTSIDE_PERIOD` | P1 |
| TC-ORG-026 | FR-ORG-003 | Tanggal berakhir sebelum mulai | — | Isi akhir lebih awal | 422 `ORG_ASSIGNMENT_DATE_INVALID` | P2 |
| TC-ORG-027 | FR-ORG-003 | Akhiri penugasan | Penugasan aktif | Isi tanggal dan alasan | `is_active` false, `end_date` terisi, audit tercatat | P1 |
| TC-ORG-028 | FR-ORG-003 | Alasan akhir < 10 | Penugasan aktif | Akhiri dengan alasan pendek | 422 validasi alasan | P2 |
| TC-ORG-029 | FR-ORG-003 | Duplikat penugasan | Anggota sudah di posisi yang sama | Tugaskan lagi | 409 `ORG_ASSIGNMENT_DUPLICATE` | P3 |
| TC-ORG-030 | FR-ORG-003 | Anggota meninggal | Penugasan aktif | Catat meninggal di domain members | Penugasan tetap tercatat, CMS menampilkan badge nonaktif | P1 |
| TC-ORG-031 | FR-ORG-003 | Konkurensi kapasitas | Dua admin menugaskan bersamaan ke posisi kapasitas 1 | Kirim dua request paralel | Satu berhasil, satu 409 | P1 |

## 4. Publikasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ORG-040 | FR-ORG-004 | Publikasikan periode | Periode aktif dengan penugasan | Publikasikan dengan konfirmasi | `is_published` true, audit tercatat | P1 |
| TC-ORG-041 | FR-ORG-004 | Publikasi tanpa konfirmasi | — | Kirim tanpa checkbox | 422 `ORG_PERIOD_REVIEW_REQUIRED` | P2 |
| TC-ORG-042 | FR-ORG-004 | Publikasi periode kosong | Tidak ada penugasan | Publikasikan | 422 `ORG_PERIOD_EMPTY` | P2 |
| TC-ORG-043 | FR-ORG-004 | Publikasi periode nonaktif | Periode arsip | Publikasikan | 422 `ORG_PERIOD_NOT_ACTIVE` | P1 |
| TC-ORG-044 | FR-ORG-004 | Hanya posisi publik | 5 posisi, 2 nonpublik | Buka `/api/v1/public/organization` | Hanya 3 posisi tampil | P1 |
| TC-ORG-045 | FR-ORG-004 | Tidak ada data sensitif | — | Periksa payload publik | Tidak ada `nik`, `address`, `decreeNumber`, `notes` | P1 |
| TC-ORG-046 | FR-ORG-004 | Belum dipublikasikan | Periode aktif tidak published | Buka halaman publik | HTTP 200, `data: null`, pesan kosong | P2 |
| TC-ORG-047 | FR-ORG-004 | Cache invalidasi | Halaman publik sudah di-cache | Ubah penugasan | Halaman publik menampilkan data baru setelah revalidate | P2 |
| TC-ORG-048 | FR-ORG-004 | Foto gagal | URL foto rusak | Buka halaman publik | Inisial nama tampil, bukan gambar rusak | P3 |

## 5. Pendeta

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ORG-050 | FR-ORG-005 | Buat penugasan pendeta | Belum ada pendeta jemaat aktif | Buat `PENDETA_JEMAAT` tanpa memberId | Penugasan aktif tersimpan | P1 |
| TC-ORG-051 | FR-ORG-005 | Pendeta jemaat kedua | Sudah ada pendeta jemaat aktif | Buat lagi | 409 `ORG_PASTOR_ACTIVE_EXISTS` | P1 |
| TC-ORG-052 | FR-ORG-005 | Pendeta pembantu | — | Buat `PENDETA_PEMBANTU` | Berhasil | P2 |
| TC-ORG-053 | FR-ORG-005 | Tautan anggota nonaktif | Anggota `INACTIVE` | Isi `memberId` | 422 `ORG_MEMBER_NOT_ACTIVE` | P2 |
| TC-ORG-054 | FR-ORG-005 | Nama berbeda dari anggota | Anggota \"Yohanes Widodo\" | Isi nama \"Pdt. Yohanes Widodo\" | Berhasil, catatan perbedaan nama tampil | P3 |
| TC-ORG-055 | FR-ORG-005 | Akhiri penugasan pendeta | Penugasan aktif | Isi endDate + alasan | Status nonaktif, riwayat tersimpan | P1 |
| TC-ORG-056 | FR-ORG-005 | Pendeta bukan anggota | — | Buat tanpa memberId | Berhasil, tidak mengubah data anggota | P1 |

## 6. Otorisasi dan audit

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ORG-060 | FR-ORG-001 | Kelola posisi tanpa permission | Login sekretaris | POST /organization/positions | 403 | P1 |
| TC-ORG-061 | FR-ORG-002 | Kelola periode tanpa permission | Login ketua_majelis | POST /organization/periods | 403 | P1 |
| TC-ORG-062 | FR-ORG-004 | Publikasi tanpa permission | Login sekretaris | POST publish | 403 | P1 |
| TC-ORG-063 | FR-ORG-003 | Baca struktur tanpa permission | User tanpa `organization.read` | GET /organization/assignments | 403 | P1 |
| TC-ORG-064 | FR-ORG-005 | Kelola pendeta tanpa permission | Login pendeta | POST /organization/pastors | 403 | P1 |
| TC-ORG-065 | FR-ORG-001 | Audit sebelum/sesudah | Ubah nama posisi | Simpan | Audit memuat nilai lama dan baru | P2 |
| TC-ORG-066 | FR-ORG-003 | Audit konflik | Percobaan penugasan konflik | Simpan | Tidak ada data berubah, kegagalan tercatat di log | P3 |

## 7. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-ORG-001 | 7 | 001 | 002–007 |
| FR-ORG-002 | 8 | 010, 014 | 011, 012, 013, 015, 016, 017 |
| FR-ORG-003 | 12 | 020, 023, 027 | 021, 022, 024, 025, 026, 028, 029, 030, 031 |
| FR-ORG-004 | 9 | 040, 044 | 041, 042, 043, 045, 046, 047, 048 |
| FR-ORG-005 | 7 | 050, 052, 055, 056 | 051, 053, 054 |
| Otorisasi | 7 | — | 060–066 |
