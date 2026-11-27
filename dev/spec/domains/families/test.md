# Families — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Pembuatan keluarga

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAM-001 | FR-FAM-001 | Buat keluarga valid | Anggota aktif tanpa keluarga | Pilih kepala, isi alamat, simpan | `FAM-000001`, status `ACTIVE`, baris `HEAD` aktif | P1 |
| TC-FAM-002 | FR-FAM-001 | Nama keluarga kosong | Anggota \"Budi Santoso\" | Kosongkan nama, simpan | Nama menjadi \"Keluarga Budi Santoso\" | P2 |
| TC-FAM-003 | FR-FAM-001 | Kepala sudah berkeluarga | Anggota sudah punya keluarga | Pilih sebagai kepala | 409 `FAM_MEMBER_ALREADY_ASSIGNED` dengan nama keluarga saat ini | P1 |
| TC-FAM-004 | FR-FAM-001 | Kepala tidak aktif | Anggota `INACTIVE` | Panggil API dengan ID tersebut | 422 `FAM_MEMBER_NOT_ACTIVE` | P1 |
| TC-FAM-005 | FR-FAM-001 | Alamat parsial | — | Isi kota tanpa jalan | 422 `Alamat wajib diisi bila mengisi kota atau kode pos.` | P2 |
| TC-FAM-006 | FR-FAM-001 | Nomor keluarga berurutan | Dua keluarga dibuat | Buat dua keluarga | `FAM-000002` lalu `FAM-000003` | P1 |
| TC-FAM-007 | FR-FAM-001 | Nama > 100 karakter | — | Isi 101 karakter | 422 `FAM_NAME_TOO_LONG` | P2 |
| TC-FAM-008 | FR-FAM-001 | Transaksi atomik | — | Simulasikan kegagalan saat insert `family_members` | Tidak ada keluarga tersimpan | P1 |

## 2. Anggota keluarga

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAM-010 | FR-FAM-002 | Tambah anggota | Keluarga aktif, anggota tanpa keluarga | Tambah sebagai `CHILD` | Baris aktif terbentuk, audit tercatat | P1 |
| TC-FAM-011 | FR-FAM-002 | Anggota sudah berkeluarga | Anggota di keluarga lain | Tambah | 409 `FAM_MEMBER_ALREADY_ASSIGNED` | P1 |
| TC-FAM-012 | FR-FAM-002 | Peran HEAD lewat endpoint tambah | — | Kirim `role: HEAD` | 422 `FAM_HEAD_MUST_BE_UNIQUE` | P1 |
| TC-FAM-013 | FR-FAM-002 | Tanggal bergabung masa depan | — | Isi besok | 422 `FAM_JOIN_DATE_FUTURE` | P2 |
| TC-FAM-014 | FR-FAM-002 | Anggota tidak muncul di pencarian | Anggota sudah berkeluarga | Cari nama di dialog tambah | Tidak muncul di hasil | P2 |
| TC-FAM-015 | FR-FAM-003 | Keluarkan anggota | Anggota bukan kepala | Isi tanggal dan alasan | `left_at` terisi, anggota tanpa keluarga, riwayat tampil | P1 |
| TC-FAM-016 | FR-FAM-003 | Keluarkan kepala keluarga | Anggota adalah `HEAD` | Coba keluarkan | 422 `FAM_HEAD_REMOVAL_BLOCKED` | P1 |
| TC-FAM-017 | FR-FAM-003 | Tanggal keluar sebelum bergabung | Bergabung 2024-01-01 | Isi 2023-12-31 | 422 `FAM_LEAVE_BEFORE_JOIN` | P2 |
| TC-FAM-018 | FR-FAM-003 | Alasan < 10 karakter | — | Isi 5 karakter | 422 `FAM_REASON_REQUIRED` | P2 |
| TC-FAM-019 | FR-FAM-003 | Masuk keluarga baru setelah keluar | Anggota sudah keluar | Tambah ke keluarga lain | Berhasil, baris baru aktif | P1 |
| TC-FAM-020 | FR-FAM-003 | Riwayat tidak terhapus | Anggota keluar | Buka tab riwayat | Baris lama tetap ada | P2 |

## 3. Kepala keluarga dan status

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAM-030 | FR-FAM-006 | Ganti kepala keluarga | Keluarga 3 anggota | Pilih anggota baru, isi alasan | Tepat satu `HEAD`, `head_member_id` berubah, peran lama berubah | P1 |
| TC-FAM-031 | FR-FAM-006 | Anggota dari keluarga lain | Anggota keluarga lain | Pilih sebagai kepala | 422 `FAM_HEAD_NOT_MEMBER` | P1 |
| TC-FAM-032 | FR-FAM-006 | Kepala sama | — | Pilih kepala saat ini | 422 `FAM_HEAD_UNCHANGED` | P2 |
| TC-FAM-033 | FR-FAM-006 | Alasan kosong | — | Simpan tanpa alasan | 422 `FAM_REASON_REQUIRED` | P2 |
| TC-FAM-034 | FR-FAM-006 | Atomik | — | Simulasikan kegagalan update peran lama | Tidak ada perubahan separuh | P1 |
| TC-FAM-035 | FR-FAM-007 | Nonaktifkan keluarga kosong | Tidak ada anggota aktif | Nonaktifkan + alasan | Status `INACTIVE` | P1 |
| TC-FAM-036 | FR-FAM-007 | Nonaktifkan keluarga beranggota | 2 anggota aktif | Nonaktifkan | 422 `FAM_FAMILY_HAS_ACTIVE_MEMBERS` | P1 |
| TC-FAM-037 | FR-FAM-007 | Aktifkan keluarga | Keluarga `INACTIVE` tanpa anggota | Aktifkan | 422 `FAM_NO_ACTIVE_MEMBER` | P2 |
| TC-FAM-038 | FR-FAM-007 | Aktifkan dengan anggota | Keluarga `INACTIVE` dengan anggota | Aktifkan | Status `ACTIVE` | P2 |

## 4. Alamat dan tampilan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAM-040 | FR-FAM-004 | Alamat keluarga dipakai anggota | Anggota tanpa alamat | Ubah alamat keluarga | Detail anggota menampilkan alamat keluarga | P1 |
| TC-FAM-041 | FR-FAM-004 | Alamat anggota tidak tertimpa | Anggota punya alamat sendiri | Ubah alamat keluarga | Alamat anggota tetap | P1 |
| TC-FAM-042 | FR-FAM-004 | Alamat keluarga dihapus | Keluarga punya alamat | Kosongkan semua field alamat | Anggota tanpa alamat sendiri tidak menampilkan alamat | P2 |
| TC-FAM-043 | FR-FAM-005 | Pagination | 45 keluarga | Buka daftar | 20 baris, total 45 | P1 |
| TC-FAM-044 | FR-FAM-005 | Cari nama kepala | — | Cari \"Budi\" | Keluarga dengan kepala Budi muncul | P1 |
| TC-FAM-045 | FR-FAM-005 | Keluarga nonaktif default tersembunyi | Ada keluarga `INACTIVE` | Buka daftar | Tidak tampil sampai filter status diubah | P2 |
| TC-FAM-046 | FR-FAM-005 | Jumlah anggota | Keluarga 4 anggota, 1 meninggal | Buka daftar | `activeMemberCount` = 3 | P1 |
| TC-FAM-047 | FR-FAM-005 | Riwayat anggota | Ada 1 anggota keluar | Buka tab riwayat | Baris dengan `leftAt` dan alasan tampil | P2 |
| TC-FAM-048 | FR-FAM-008 | Export tanpa NIK | 45 keluarga | Export XLSX | 45 baris, tanpa kolom NIK, audit tercatat | P2 |
| TC-FAM-049 | FR-FAM-008 | Export melebihi batas | 10.001 keluarga | Export | 422 `FAM_EXPORT_TOO_LARGE` | P3 |

## 5. Integrasi dengan anggota

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAM-050 | FR-FAM-003 | Anggota meninggal | Anggota `HEAD` keluarga | Catat meninggal di domain members | Keanggotaan keluarga ditutup otomatis, keluarga tanpa kepala | P1 |
| TC-FAM-051 | FR-FAM-003 | Anggota pindah jemaat | Anggota aktif di keluarga | Transfer keluar | Keanggotaan keluarga ditutup otomatis | P1 |
| TC-FAM-052 | FR-FAM-006 | Kepala meninggal | Keluarga dengan kepala | Catat meninggal | Sistem menolak keluar kepala, keluarga menampilkan peringatan \"Tetapkan kepala keluarga baru\" | P1 |

## 6. Otorisasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAM-060 | FR-FAM-001 | Buat tanpa permission | Login diaken | POST /families | 403 | P1 |
| TC-FAM-061 | FR-FAM-002 | Tambah anggota tanpa permission | Login pendeta | POST /families/:id/members | 403 | P1 |
| TC-FAM-062 | FR-FAM-005 | Lihat tanpa permission | User tanpa `families.read` | GET /families | 403 | P1 |
| TC-FAM-063 | FR-FAM-008 | Export tanpa permission | Login diaken | GET /families/export | 403 | P1 |
| TC-FAM-064 | FR-FAM-001 | Constraint satu keluarga aktif | — | Buat dua baris aktif untuk anggota yang sama lewat SQL | Database menolak unique partial index | P1 |

## 7. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-FAM-001 | 8 | 001, 002 | 003–007, 008 |
| FR-FAM-002 | 5 | 010 | 011, 012, 013, 014 |
| FR-FAM-003 | 6 | 015, 019 | 016, 017, 018, 020 |
| FR-FAM-004 | 3 | 040 | 041, 042 |
| FR-FAM-005 | 5 | 043, 044 | 045, 046, 047 |
| FR-FAM-006 | 5 | 030 | 031, 032, 033, 034 |
| FR-FAM-007 | 4 | 035, 038 | 036, 037 |
| FR-FAM-008 | 2 | 048 | 049 |
| Integrasi | 3 | 050, 051 | 052 |
| Otorisasi | 5 | — | 060–064 |
