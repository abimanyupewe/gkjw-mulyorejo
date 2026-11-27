# Members — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Pembuatan anggota

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-001 | FR-MBR-001 | Buat anggota valid | Login sekretaris | Isi nama, jenis kelamin, kategori | Anggota `ACTIVE`, `MBR-000001`, riwayat status pertama terbentuk | P1 |
| TC-MBR-002 | FR-MBR-001 | Field wajib kosong | Login sekretaris | Simpan form kosong | Tiga pesan wajib tampil per field, tidak ada data tersimpan | P1 |
| TC-MBR-003 | FR-MBR-001 | Nama mengandung angka | Login sekretaris | Isi "Budi 2" | `Nama lengkap 2–100 karakter dan tidak boleh memuat angka.` | P2 |
| TC-MBR-004 | FR-MBR-001 | Nama satu huruf | Login sekretaris | Isi "B" | Ditolak, minimal 2 huruf | P2 |
| TC-MBR-005 | FR-MBR-001 | Tanggal lahir masa depan | Login sekretaris | Isi besok | `Tanggal lahir tidak boleh melebihi hari ini.` | P1 |
| TC-MBR-006 | FR-MBR-001 | Tanggal lahir 1899 | Login sekretaris | Isi 31/12/1899 | `Tanggal lahir tidak valid.` | P3 |
| TC-MBR-007 | FR-MBR-001 | NIK 15 digit | Login sekretaris | Isi 15 digit | `NIK harus 16 digit angka.` | P1 |
| TC-MBR-008 | FR-MBR-001 | NIK 16 digit dengan huruf | Login sekretaris | Isi "35780123456700AB" | Ditolak format | P2 |
| TC-MBR-009 | FR-MBR-001 | NIK duplikat | Anggota lain punya NIK sama | Simpan | 409 `MBR_NIK_DUPLICATE` | P1 |
| TC-MBR-010 | FR-MBR-001 | Kategori nonaktif | Kategori dinonaktifkan | Panggil API dengan `categoryId` itu | 422 `MBR_CATEGORY_INACTIVE` | P2 |
| TC-MBR-011 | FR-MBR-001 | Telepon format 08 | Login sekretaris | Isi `081234567890` | Tersimpan `+6281234567890` | P2 |
| TC-MBR-012 | FR-MBR-001 | Telepon terlalu pendek | Login sekretaris | Isi `0812` | `Nomor telepon harus 9–15 digit...` | P2 |
| TC-MBR-013 | FR-MBR-001 | Alamat parsial | Login sekretaris | Isi kota saja tanpa jalan | `Alamat wajib diisi bila mengisi kota atau kode pos.` | P2 |
| TC-MBR-014 | FR-MBR-001 | Kode pos 4 digit | Login sekretaris | Isi `6011` | `Kode pos harus 5 digit angka.` | P3 |
| TC-MBR-015 | FR-MBR-001 | Nomor anggota berurutan | Dua anggota dibuat | Buat dua anggota | `MBR-000002` lalu `MBR-000003`, tidak ada duplikat | P1 |
| TC-MBR-016 | FR-MBR-001 | Status selalu ACTIVE | Login sekretaris | Kirim `status: DECEASED` di body | Field diabaikan, anggota `ACTIVE` | P1 |
| TC-MBR-017 | FR-MBR-001 | Audit tanpa nilai NIK | Login sekretaris | Buat anggota dengan NIK | Audit berisi `nik_present: true`, tanpa digit NIK | P1 |
| TC-MBR-018 | FR-MBR-001 | Foto gagal, data tetap | Storage error disimulasikan | Simpan anggota dengan foto | Anggota tersimpan, banner gagal foto | P2 |

## 2. Duplikat

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-020 | FR-MBR-004 | Nama dan tanggal lahir sama | Anggota "Budi Santoso" 12/04/1985 | Simpan anggota baru sama | 409 `MBR_POSSIBLE_DUPLICATE` dengan kandidat | P1 |
| TC-MBR-021 | FR-MBR-004 | Konfirmasi tanpa alasan | Muncul dialog duplikat | Kirim `duplicateAcknowledged: true` tanpa alasan | 422 `MBR_DUPLICATE_REASON_REQUIRED` | P1 |
| TC-MBR-022 | FR-MBR-004 | Konfirmasi dengan alasan | idem | Isi alasan 20 karakter | Anggota tersimpan, audit `duplicate_acknowledged` | P1 |
| TC-MBR-023 | FR-MBR-004 | Nama sama, tanggal beda | Anggota ada | Simpan nama sama tanggal beda | Level `SOFT`, tampil peringatan, boleh lanjut tanpa alasan | P2 |
| TC-MBR-024 | FR-MBR-004 | Gelar diabaikan | Anggota "Budi Santoso" | Simpan "Pdt. Budi Santoso" tanggal sama | Terdeteksi duplikat sedang | P2 |
| TC-MBR-025 | FR-MBR-004 | Duplicate-check tidak menyimpan | — | Panggil endpoint check | Tidak ada baris baru, tidak ada audit | P2 |

## 3. Ubah data

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-030 | FR-MBR-002 | Ubah nama | Anggota ada | Ubah nama, simpan | Nama berubah, audit mencatat nilai sebelum dan sesudah | P1 |
| TC-MBR-031 | FR-MBR-002 | Konflik versi | Dua pengguna membuka detail | Pengguna A simpan, lalu B simpan | B mendapat `STALE_DATA`, data A tidak tertimpa | P1 |
| TC-MBR-032 | FR-MBR-002 | Ubah member number | Anggota ada | Kirim `memberNumber` baru | Field diabaikan, nomor tetap | P1 |
| TC-MBR-033 | FR-MBR-002 | Ubah status lewat PATCH | Anggota `ACTIVE` | Kirim `status: INACTIVE` | Field diabaikan; status hanya berubah lewat endpoint status | P2 |
| TC-MBR-034 | FR-MBR-002 | NIK disensor di audit | Anggota dengan NIK | Ubah NIK | Audit mencatat `nik_changed: true` tanpa nilai | P1 |

## 4. Status dan kematian

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-040 | FR-MBR-005 | Nonaktifkan anggota | Anggota `ACTIVE` | Ubah ke `INACTIVE` + alasan | Status berubah, riwayat bertambah | P1 |
| TC-MBR-041 | FR-MBR-005 | Alasan < 10 karakter | Anggota `ACTIVE` | Simpan alasan 5 karakter | `Alasan wajib diisi, 10–200 karakter.` | P2 |
| TC-MBR-042 | FR-MBR-005 | Tanggal efektif masa depan | Anggota `ACTIVE` | Isi besok | `Tanggal efektif tidak boleh melebihi hari ini.` | P2 |
| TC-MBR-043 | FR-MBR-005 | Transisi tidak diizinkan | Anggota `INACTIVE` | Coba ke `TRANSFERRED` | `MBR_STATUS_TRANSITION_INVALID` | P1 |
| TC-MBR-044 | FR-MBR-005 | Ubah anggota meninggal | Anggota `DECEASED` | Coba ke `ACTIVE` | `MBR_STATUS_TERMINAL` | P1 |
| TC-MBR-045 | FR-MBR-012 | Catat meninggal | Anggota `ACTIVE` | Isi tanggal meninggal + konfirmasi | Status `DECEASED`, `death_confirmations` dibuat, keluarga ditutup | P1 |
| TC-MBR-046 | FR-MBR-012 | Catat meninggal oleh role tanpa permission | Login pendeta | Panggil endpoint status `DECEASED` | 403 `FORBIDDEN`, status tidak berubah | P1 |
| TC-MBR-047 | FR-MBR-012 | Konfirmasi kedua | Anggota `DECEASED` | Kirim konfirmasi lagi | 409 `MBR_DEATH_ALREADY_CONFIRMED` | P2 |
| TC-MBR-048 | FR-MBR-012 | Tanggal meninggal masa depan | Anggota `ACTIVE` | Isi besok | `Tanggal meninggal tidak boleh melebihi hari ini.` | P2 |
| TC-MBR-049 | FR-MBR-012 | Transaksi atomik | Anggota `ACTIVE` dengan keluarga | Simulasikan kegagalan penutupan keluarga | Status tidak berubah, tidak ada konfirmasi setengah jadi | P1 |

## 5. Riwayat, transfer, NIK, foto

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-050 | FR-MBR-010 | Riwayat lengkap | Anggota berubah status 3 kali | Buka tab riwayat | 4 entri termasuk pembuatan, urut terbaru | P2 |
| TC-MBR-051 | FR-MBR-010 | Riwayat tidak dapat diubah | Ada riwayat | Coba PATCH/DELETE baris riwayat | Tidak ada endpoint, ditolak | P2 |
| TC-MBR-052 | FR-MBR-011 | Transfer keluar | Anggota `ACTIVE` | Simpan transfer OUT | Status `TRANSFERRED`, baris transfer OUT | P1 |
| TC-MBR-053 | FR-MBR-011 | Transfer masuk | Anggota `TRANSFERRED` | Simpan transfer IN | Status `ACTIVE`, baris transfer IN | P1 |
| TC-MBR-054 | FR-MBR-011 | Transfer keluar, keluarga aktif | Anggota aktif di keluarga | Simpan transfer OUT | Keluarga ditutup (`left_at` terisi) | P1 |
| TC-MBR-055 | FR-MBR-011 | Transfer pada anggota meninggal | Anggota `DECEASED` | Simpan transfer | Ditolak | P2 |
| TC-MBR-056 | FR-MBR-008 | NIK tersamar di daftar | Anggota punya NIK | GET daftar | NIK `••••••••••••1234`, tidak ada nilai penuh | P1 |
| TC-MBR-057 | FR-MBR-008 | Reveal NIK | Login sekretaris | POST reveal | NIK penuh, `MEMBER_NIK_VIEWED` tercatat | P1 |
| TC-MBR-058 | FR-MBR-008 | Reveal tanpa permission | Login pendeta | POST reveal | 403, NIK tidak keluar | P1 |
| TC-MBR-059 | FR-MBR-008 | Reveal NIK kosong | Anggota tanpa NIK | POST reveal | 422 `MBR_NIK_EMPTY` | P3 |
| TC-MBR-060 | FR-MBR-009 | Upload foto valid | Anggota ada | Upload 1:1 800×800 2 MB | Foto tersimpan, signed URL tampil | P1 |
| TC-MBR-061 | FR-MBR-009 | Upload 6 MB | Anggota ada | Upload 6 MB | `UPLOAD_TOO_LARGE` | P2 |
| TC-MBR-062 | FR-MBR-009 | Upload 16:9 tanpa crop | Anggota ada | Upload 16:9 | `UPLOAD_IMAGE_ASPECT_INVALID` | P2 |
| TC-MBR-063 | FR-MBR-009 | Upload 200×200 | Anggota ada | Upload di bawah 300 px | `UPLOAD_IMAGE_DIMENSION_INVALID` | P2 |
| TC-MBR-064 | FR-MBR-009 | Hapus foto | Anggota punya foto | DELETE foto | `photo_url` null, placeholder inisial tampil | P3 |

## 6. Pencarian, export, kategori

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-070 | FR-MBR-003 | Pagination | 137 anggota | Buka daftar | 20 baris, meta total 137, totalPages 7 | P1 |
| TC-MBR-071 | FR-MBR-003 | Pencarian case-insensitive | Anggota "Budi" | Cari "BUDI" | Ditemukan | P1 |
| TC-MBR-072 | FR-MBR-003 | Pencarian berdiakritik | Anggota "Budí" | Cari "budi" | Ditemukan | P2 |
| TC-MBR-073 | FR-MBR-003 | Pencarian NIK oleh non-pemegang | Login pendeta | Cari 16 digit | Tidak ada hasil, tidak membocorkan NIK | P1 |
| TC-MBR-074 | FR-MBR-003 | Default tanpa meninggal | Ada anggota `DECEASED` | Buka daftar | Anggota meninggal tidak tampil | P2 |
| TC-MBR-075 | FR-MBR-003 | Sort tidak diizinkan | Login | `sort=nik` | 422 `SORT_FIELD_NOT_ALLOWED` | P2 |
| TC-MBR-076 | FR-MBR-003 | Limit 101 | Login | `limit=101` | 422 `VALIDATION_ERROR` | P2 |
| TC-MBR-077 | FR-MBR-007 | Export default tanpa NIK | 137 anggota | Export XLSX | 137 baris, tanpa kolom NIK, audit tercatat | P1 |
| TC-MBR-078 | FR-MBR-007 | Export dengan NIK | Login sekretaris | Centang sertakan NIK | Kolom NIK ada, audit `nik_included: true` | P1 |
| TC-MBR-079 | FR-MBR-007 | Export NIK tanpa permission | Login pendeta | Kirim `includeNik=true` | 403, tidak ada file | P1 |
| TC-MBR-080 | FR-MBR-007 | Export melebihi batas | 50.001 baris | Export | 422 `MBR_EXPORT_TOO_LARGE` | P3 |
| TC-MBR-081 | FR-MBR-006 | Tambah kategori | Login sekretaris | Buat kategori `PELAYAN` | Kategori muncul di form anggota | P2 |
| TC-MBR-082 | FR-MBR-006 | Kode kategori duplikat | Kategori `PELAYAN` ada | Buat lagi | 409 `MBR_CATEGORY_CODE_DUPLICATE` | P2 |
| TC-MBR-083 | FR-MBR-006 | Ubah kode kategori | Kategori ada | PATCH `code` | 422 `MBR_CATEGORY_CODE_IMMUTABLE` | P2 |
| TC-MBR-084 | FR-MBR-006 | Nonaktifkan kategori | Kategori dipakai 5 anggota | Nonaktifkan | Tidak muncul di form baru, tetap tampil di anggota lama | P2 |

## 7. Otorisasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-090 | FR-MBR-001 | Buat tanpa permission | Login anggota_majelis | POST /members | 403 | P1 |
| TC-MBR-091 | FR-MBR-002 | Ubah tanpa permission | Login diaken | PATCH /members/:id | 403, data tidak berubah | P1 |
| TC-MBR-092 | FR-MBR-003 | Lihat tanpa permission | User tanpa `members.read` | GET /members | 403, payload tanpa data | P1 |
| TC-MBR-093 | FR-MBR-007 | Export tanpa permission | Login diaken | GET /members/export | 403 | P1 |
| TC-MBR-094 | FR-MBR-001 | Data scope | — | Cek query | MVP hanya `all`; tidak ada kebocoran lintas scope | P3 |

## 8. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-MBR-001 | 17 | 001, 011, 015 | 002–010, 012–014, 016, 018 |
| FR-MBR-002 | 5 | 030 | 031, 032, 033, 034 |
| FR-MBR-003 | 7 | 070, 071 | 072, 073, 074, 075, 076 |
| FR-MBR-004 | 6 | 022 | 020, 021, 023, 024, 025 |
| FR-MBR-005 | 5 | 040 | 041, 042, 043, 044 |
| FR-MBR-006 | 4 | 081 | 082, 083, 084 |
| FR-MBR-007 | 4 | 077, 078 | 079, 080 |
| FR-MBR-008 | 4 | 057 | 056, 058, 059 |
| FR-MBR-009 | 5 | 060 | 061, 062, 063, 064 |
| FR-MBR-010 | 2 | 050 | 051 |
| FR-MBR-011 | 4 | 052, 053 | 054, 055 |
| FR-MBR-012 | 5 | 045 | 046, 047, 048, 049 |
