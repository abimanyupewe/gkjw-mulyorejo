# Ministries — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Kategori

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MIN-001 | FR-MIN-001 | Buat kategori | Login admin_gereja | Isi `MUSIK`, nama, urutan | Kategori aktif tersimpan | P1 |
| TC-MIN-002 | FR-MIN-001 | Kode duplikat | Kategori `MUSIK` ada | Buat lagi | 409 `MIN_CATEGORY_CODE_DUPLICATE` | P1 |
| TC-MIN-003 | FR-MIN-001 | Nonaktifkan kategori terpakai | Kategori dipakai komisi aktif | Nonaktifkan | 409 `MIN_CATEGORY_IN_USE` | P2 |
| TC-MIN-004 | FR-MIN-001 | Ubah kode kategori | Kategori ada | PATCH `code` | 422 `MIN_CATEGORY_CODE_IMMUTABLE` | P2 |

## 2. Komisi dan periode

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MIN-010 | FR-MIN-002 | Buat komisi + periode | Login admin_gereja | Isi komisi dan periode awal | Komisi aktif, periode aktif | P1 |
| TC-MIN-011 | FR-MIN-002 | Kode duplikat | `MUSIK` ada | Buat komisi kode sama | 409 `MIN_CODE_DUPLICATE` | P1 |
| TC-MIN-012 | FR-MIN-002 | Kategori nonaktif | Kategori nonaktif | Buat komisi dengan kategori itu | 422 `MIN_CATEGORY_INACTIVE` | P2 |
| TC-MIN-013 | FR-MIN-002 | Tanggal berdiri masa depan | — | Isi besok | 422 `MIN_ESTABLISHED_DATE_FUTURE` | P2 |
| TC-MIN-014 | FR-MIN-002 | Periode tumpang tindih | Periode 2025–2028 ada | Buat 2027–2030 | 409 `MIN_PERIOD_OVERLAP` | P1 |
| TC-MIN-015 | FR-MIN-002 | Aktifkan periode kedua | Dua periode tidak tumpang tindih | Aktifkan periode B | Hanya B aktif | P1 |
| TC-MIN-016 | FR-MIN-002 | Nonaktifkan komisi beranggota | 3 anggota aktif | Nonaktifkan | 409 `MIN_HAS_ACTIVE_MEMBERS` | P1 |
| TC-MIN-017 | FR-MIN-002 | Nonaktifkan komisi berperiode | Periode aktif ada, anggota kosong | Nonaktifkan | 409 `MIN_HAS_ACTIVE_PERIOD` | P2 |
| TC-MIN-018 | FR-MIN-002 | Nonaktifkan komisi kosong | Tanpa anggota, tanpa periode aktif | Nonaktifkan + alasan | Status `INACTIVE` | P1 |
| TC-MIN-019 | FR-MIN-002 | Komisi nonaktif tidak dipakai transaksi | Komisi `INACTIVE` | Buka form transaksi komisi | Komisi tidak muncul | P1 |
| TC-MIN-020 | FR-MIN-002 | Ubah kode setelah ada anggota | Komisi punya anggota | PATCH `code` | 422 `MIN_CODE_IMMUTABLE` | P2 |

## 3. Keanggotaan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MIN-030 | FR-MIN-003 | Tambah anggota | Anggota aktif, bukan anggota komisi | Tambah dengan periode aktif | Keanggotaan aktif | P1 |
| TC-MIN-031 | FR-MIN-003 | Anggota sudah di komisi ini | Keanggotaan aktif ada | Tambah lagi | 409 `MIN_MEMBER_ALREADY_JOINED` | P1 |
| TC-MIN-032 | FR-MIN-003 | Anggota di komisi lain | Anggota di Komisi Musik | Tambah ke Komisi Anak | Berhasil (BR-008) | P1 |
| TC-MIN-033 | FR-MIN-003 | Anggota nonaktif | Anggota `INACTIVE` | Tambah | 422 `MIN_MEMBER_NOT_ACTIVE` | P1 |
| TC-MIN-034 | FR-MIN-003 | Tanggal di luar periode | Periode mulai 2025-01-01 | Isi 2024-12-01 | 422 `MIN_JOIN_OUTSIDE_PERIOD` | P2 |
| TC-MIN-035 | FR-MIN-003 | Periode nonaktif | Periode arsip | Tambah anggota ke periode itu | 422 `MIN_PERIOD_INACTIVE` | P2 |
| TC-MIN-036 | FR-MIN-003 | Keluarkan anggota | Anggota tanpa jabatan | Isi tanggal + alasan | `left_at` terisi, riwayat tampil | P1 |
| TC-MIN-037 | FR-MIN-003 | Keluarkan anggota berjabatan | Anggota adalah Ketua | Coba keluarkan | 409 `MIN_MEMBER_HAS_ACTIVE_POSITION` | P1 |
| TC-MIN-038 | FR-MIN-003 | Tanggal keluar sebelum bergabung | — | Isi tanggal lebih awal | 422 `MIN_LEAVE_BEFORE_JOIN` | P2 |
| TC-MIN-039 | FR-MIN-003 | Masuk kembali setelah keluar | Punya riwayat keluar | Tambah lagi | Berhasil, baris baru aktif | P2 |
| TC-MIN-040 | FR-MIN-003 | Anggota meninggal | Anggota aktif di 2 komisi | Catat meninggal | Kedua keanggotaan ditutup otomatis | P1 |
| TC-MIN-041 | FR-MIN-003 | Anggota pindah jemaat | Anggota aktif di komisi | Transfer keluar | Keanggotaan ditutup, jabatan diakhiri | P1 |

## 4. Jabatan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MIN-050 | FR-MIN-004 | Tetapkan jabatan | Anggota komisi tanpa jabatan | Tetapkan sebagai Ketua | Penugasan aktif | P1 |
| TC-MIN-051 | FR-MIN-004 | Jabatan penuh | Kapasitas 1 sudah terisi | Tetapkan anggota kedua | 409 `MIN_POSITION_FULL` | P1 |
| TC-MIN-052 | FR-MIN-004 | Anggota bukan anggota komisi | Anggota di luar komisi | Tetapkan | 422 `MIN_ASSIGNMENT_NOT_MEMBER` | P1 |
| TC-MIN-053 | FR-MIN-004 | Anggota sudah berjabatan | Anggota sudah Sekretaris | Tetapkan sebagai Ketua | 409 `MIN_ASSIGNMENT_CONFLICT` | P1 |
| TC-MIN-054 | FR-MIN-004 | Jabatan komisi lain | Position milik komisi lain | Tetapkan | 422 `MIN_POSITION_MISMATCH` | P2 |
| TC-MIN-055 | FR-MIN-004 | Kapasitas banyak | Anggota kapasitas 5, 2 terisi | Tetapkan anggota ke-3 | Berhasil | P2 |
| TC-MIN-056 | FR-MIN-004 | Akhiri jabatan | Jabatan aktif | Isi tanggal + alasan | Jabatan kosong, riwayat tersimpan | P1 |
| TC-MIN-057 | FR-MIN-004 | Turunkan kapasitas di bawah pemegang | 3 pemegang, kapasitas 3 | Ubah kapasitas jadi 2 | Ditolak validasi kapasitas | P2 |
| TC-MIN-058 | FR-MIN-004 | Konkurensi jabatan | Dua admin menetapkan ke jabatan kapasitas 1 | Kirim paralel | Satu berhasil, satu 409 | P1 |
| TC-MIN-059 | FR-MIN-004 | Boleh jabatan di komisi berbeda | Anggota Ketua di Musik | Tetapkan Ketua di Anak | Berhasil, karena komisi berbeda | P2 |

## 5. Tampilan dan otorisasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MIN-060 | FR-MIN-005 | Daftar default aktif | 6 komisi, 2 nonaktif | Buka daftar | 4 komisi aktif tampil | P1 |
| TC-MIN-061 | FR-MIN-005 | Pencarian kode/nama | — | Cari "musik" | Komisi Musik ditemukan | P2 |
| TC-MIN-062 | FR-MIN-005 | Komisi nonpublik | `isPublic = false` | Buka `/public/ministries` | Komisi tidak tampil | P1 |
| TC-MIN-063 | FR-MIN-005 | Tidak ada data pribadi | — | Periksa payload publik | Tanpa `memberId`, kontak, NIK | P1 |
| TC-MIN-064 | FR-MIN-005 | Hanya jabatan periode aktif | Periode lama punya ketua berbeda | Buka detail publik | Hanya pemegang periode aktif tampil | P2 |
| TC-MIN-065 | FR-MIN-001 | Kelola kategori tanpa permission | Login sekretaris | POST kategori | 403 | P1 |
| TC-MIN-066 | FR-MIN-003 | Tambah anggota tanpa permission | Login pendeta | POST members | 403 | P1 |
| TC-MIN-067 | FR-MIN-002 | Kelola komisi tanpa permission | Login diaken | POST /ministries | 403 | P1 |
| TC-MIN-068 | FR-MIN-005 | Cache invalidasi | Halaman publik cache | Ubah nama komisi | Data baru tampil setelah revalidate | P3 |

## 6. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-MIN-001 | 5 | 001 | 002, 003, 004, 065 |
| FR-MIN-002 | 12 | 010, 015, 018 | 011–014, 016, 017, 019, 020, 067 |
| FR-MIN-003 | 13 | 030, 032, 036, 039 | 031, 033, 034, 035, 037, 038, 040, 041, 066 |
| FR-MIN-004 | 10 | 050, 055, 056, 059 | 051, 052, 053, 054, 057, 058 |
| FR-MIN-005 | 6 | 060 | 061, 062, 063, 064, 068 |
