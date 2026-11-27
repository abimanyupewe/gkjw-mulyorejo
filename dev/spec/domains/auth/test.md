# Auth — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

Prioritas: `P1` memblokir rilis, `P2` penting, `P3` tambahan.

## 1. Login dan session

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUTH-001 | FR-AUTH-001 | Login dengan username benar | Akun `ACTIVE` | 1. Buka `/login` 2. Isi username dan password benar 3. Klik Masuk | Masuk dashboard, `last_login_at` diperbarui, `LOGIN_SUCCEEDED` tercatat | P1 |
| TC-AUTH-002 | FR-AUTH-001 | Login dengan email benar | Akun `ACTIVE` | Isi email dan password benar | Sama dengan TC-AUTH-001 | P1 |
| TC-AUTH-003 | FR-AUTH-001 | Login password salah | Akun `ACTIVE` | Isi username benar, password salah | HTTP 401, pesan generik, `LOGIN_FAILED` tercatat tanpa password | P1 |
| TC-AUTH-004 | FR-AUTH-001 | Login username tidak ada | — | Isi username acak, password apa pun | Respons identik dengan TC-AUTH-003 | P1 |
| TC-AUTH-005 | FR-AUTH-001 | Login akun belum aktivasi | Status `PENDING_ACTIVATION` | Isi kredensial dengan password yang diset saat undangan (tidak ada) | Ditolak, arahkan ke aktivasi; tidak ada session | P2 |
| TC-AUTH-006 | FR-AUTH-001 | Login akun nonaktif | Status `INACTIVE`, password valid | Login | HTTP 403 `ACCOUNT_INACTIVE`, pesan menghubungi Admin Gereja | P1 |
| TC-AUTH-007 | FR-AUTH-001 | Input kosong | — | Klik Masuk tanpa isi | Pesan `Username atau email wajib diisi.` dan `Password wajib diisi.` | P2 |
| TC-AUTH-008 | FR-AUTH-001 | Redirect ke domain luar | Akun aktif | Buka `/login?redirectTo=https://evil.example` lalu login | Diarahkan ke dashboard, bukan domain luar | P1 |
| TC-AUTH-009 | FR-AUTH-005 | Rate limit per identifier | Akun aktif | 5 kali password salah, lalu percobaan ke-6 | HTTP 429, tidak ada verifikasi password, pesan waktu tunggu | P1 |
| TC-AUTH-010 | FR-AUTH-005 | Lockout berakhir | Terkunci | Tunggu 15 menit, login dengan password benar | Login berhasil | P2 |
| TC-AUTH-011 | FR-AUTH-005 | Rate limit per IP | — | 20 kali gagal dari IP yang sama dengan identifier berbeda | HTTP 429 untuk semua identifier dari IP tersebut | P2 |
| TC-AUTH-012 | FR-AUTH-006 | Idle timeout | Session aktif | Diam 30 menit, lalu buka halaman CMS | Diarahkan ke login dengan pesan sesi berakhir | P1 |
| TC-AUTH-013 | FR-AUTH-006 | Absolute timeout | Session berumur 8 jam | Tetap aktif, lalu request | Dipaksa login ulang | P2 |
| TC-AUTH-014 | FR-AUTH-006 | Logout | Session aktif | Klik Keluar | Session terhapus, cookie hilang, `LOGOUT` tercatat | P1 |
| TC-AUTH-015 | FR-AUTH-006 | Cabut session lain | Dua perangkat login | Cabut session perangkat kedua | Perangkat kedua mendapat 401 pada request berikutnya | P2 |
| TC-AUTH-016 | FR-AUTH-006 | Session tercabut setelah reset password | Dua perangkat login | Reset password dari perangkat pertama | Perangkat kedua tidak dapat melanjutkan | P1 |

## 2. Pembuatan akun dan aktivasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUTH-020 | FR-AUTH-002 | Buat akun valid | Login sebagai admin_gereja | Isi nama, email baru, role sekretaris, simpan | Akun `PENDING_ACTIVATION`, username `budi-santoso`, email undangan terkirim | P1 |
| TC-AUTH-021 | FR-AUTH-002 | Username duplikat | Sudah ada `budi-santoso` | Buat akun dengan nama "Budi Santoso" | Username `budi-santoso-2` | P1 |
| TC-AUTH-022 | FR-AUTH-002 | Nama satu kata | Login admin_gereja | Buat akun "Sukarno" | Username `sukarno` | P2 |
| TC-AUTH-023 | FR-AUTH-002 | Nama dengan gelar | Login admin_gereja | Buat akun "Pdt. Yohanes Widodo" | Username `pdt-yohanes`, bukan `pdt` | P2 |
| TC-AUTH-024 | FR-AUTH-002 | Email duplikat | Email sudah terdaftar | Buat akun dengan email sama | HTTP 409 `USER_EMAIL_DUPLICATE`, pesan jelas | P1 |
| TC-AUTH-025 | FR-AUTH-002 | Role kosong | Login admin_gereja | Buat akun tanpa role | Tombol simpan tidak mengirim; API menolak `USER_ROLE_REQUIRED` | P2 |
| TC-AUTH-026 | FR-AUTH-002 | admin_gereja memberi super_admin | Login admin_gereja | Coba pilih role super_admin | Role tidak tersedia di UI; API menolak `FORBIDDEN` | P1 |
| TC-AUTH-027 | FR-AUTH-002 | Email undangan gagal | Resend gagal | Buat akun | Akun tetap dibuat, banner gagal kirim, tombol kirim ulang aktif | P2 |
| TC-AUTH-028 | FR-AUTH-002 | Batas lima role | Login admin_gereja | Pilih 6 role | Ditolak `USER_ROLE_LIMIT_EXCEEDED` | P3 |
| TC-AUTH-029 | FR-AUTH-003 | Aktivasi valid | Akun `PENDING_ACTIVATION`, token valid | Buka tautan, isi password valid, konfirmasi | Akun `ACTIVE`, session dibuat, token `used_at` terisi | P1 |
| TC-AUTH-030 | FR-AUTH-003 | Password 11 karakter | Token valid | Isi password 11 karakter | Pesan `Password minimal 12 karakter.` | P1 |
| TC-AUTH-031 | FR-AUTH-003 | Password tanpa angka | Token valid | Isi password huruf semua | Pesan `Password harus memuat huruf dan angka.` | P2 |
| TC-AUTH-032 | FR-AUTH-003 | Konfirmasi beda | Token valid | Password dan konfirmasi berbeda | Pesan `Konfirmasi password tidak sama.` | P2 |
| TC-AUTH-033 | FR-AUTH-003 | Token dipakai ulang | Akun sudah aktif | Buka tautan aktivasi lagi | HTTP 410 `ACTIVATION_TOKEN_USED` | P1 |
| TC-AUTH-034 | FR-AUTH-003 | Token kedaluwarsa | Token dibuat 8 hari lalu | Buka tautan | HTTP 410, tampil tombol kirim ulang undangan | P2 |

## 3. Reset dan ganti password

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUTH-040 | FR-AUTH-004 | Minta reset email terdaftar | Akun aktif | Isi email, submit | Respons generik, email terkirim | P1 |
| TC-AUTH-041 | FR-AUTH-004 | Minta reset email tidak ada | — | Isi email acak | Respons sama persis, tidak ada email | P1 |
| TC-AUTH-042 | FR-AUTH-004 | Reset berhasil | Token valid | Isi password baru valid | Password berubah, semua session lama dicabut | P1 |
| TC-AUTH-043 | FR-AUTH-004 | Token reset kedaluwarsa | Token 61 menit | Buka tautan | HTTP 410 `RESET_TOKEN_INVALID` | P2 |
| TC-AUTH-044 | FR-AUTH-004 | Rate limit reset | — | 3 permintaan, lalu ke-4 | HTTP 429 | P2 |
| TC-AUTH-045 | FR-AUTH-011 | Ganti password sendiri | Login | Isi password lama benar, password baru valid | Password berubah, session lain dicabut, session aktif tetap | P2 |
| TC-AUTH-046 | FR-AUTH-011 | Password lama salah | Login | Isi password lama salah | Pesan `Password saat ini salah.` | P2 |
| TC-AUTH-047 | FR-AUTH-011 | Password sama | Login | Password baru sama dengan lama | Pesan `Password baru harus berbeda dari password saat ini.` | P3 |

## 4. Manajemen akun, role, permission

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUTH-050 | FR-AUTH-008 | Nonaktifkan akun | Login admin_gereja | Nonaktifkan akun aktif dengan alasan | Status `INACTIVE`, session dicabut, alasan tersimpan | P1 |
| TC-AUTH-051 | FR-AUTH-008 | Nonaktifkan diri sendiri | Login admin_gereja | Coba nonaktifkan akun sendiri | Ditolak `USER_CANNOT_DEACTIVATE_SELF` | P1 |
| TC-AUTH-052 | FR-AUTH-008 | Nonaktifkan super admin terakhir | Satu super admin aktif | Coba nonaktifkan | Ditolak `USER_LAST_SUPER_ADMIN` | P1 |
| TC-AUTH-053 | FR-AUTH-008 | Alasan nonaktif terlalu pendek | Login admin_gereja | Isi alasan 5 karakter | Pesan minimal 10 karakter | P2 |
| TC-AUTH-054 | FR-AUTH-008 | Aktifkan akun nonaktif | Akun `INACTIVE` | Aktifkan | Status `ACTIVE`, dapat login | P2 |
| TC-AUTH-055 | FR-AUTH-008 | Tidak ada endpoint delete | Login admin_gereja | Cek UI dan API | Tidak ada aksi hapus permanen | P2 |
| TC-AUTH-056 | FR-AUTH-009 | Tambah role | Akun sekretaris | Tambah bendahara_komisi dengan alasan | Role bertambah, menu keuangan muncul setelah request berikutnya | P1 |
| TC-AUTH-057 | FR-AUTH-009 | Cabut role terakhir | Akun satu role | Cabut role tersebut | Ditolak `USER_ROLE_REQUIRED` | P1 |
| TC-AUTH-058 | FR-AUTH-009 | admin_gereja cabut super_admin | Akun super_admin | Coba cabut | Ditolak `FORBIDDEN` | P1 |
| TC-AUTH-059 | FR-AUTH-009 | Riwayat role | Ada perubahan role | Buka tab riwayat | Entri menampilkan aktor, waktu, role, alasan | P2 |
| TC-AUTH-060 | FR-AUTH-010 | Buat role kustom | Login super_admin | Buat role dengan 2 permission | Role tersimpan, `userCount` 0 | P2 |
| TC-AUTH-061 | FR-AUTH-010 | Hapus role terpakai | Role dipakai 2 pengguna | Hapus | Ditolak `ROLE_IN_USE` dengan jumlah pengguna | P1 |
| TC-AUTH-062 | FR-AUTH-010 | Ubah role sistem | Login super_admin | Coba ubah permission role sekretaris | Ditolak `ROLE_SYSTEM_PROTECTED` di API; UI disabled | P1 |
| TC-AUTH-063 | FR-AUTH-010 | Permission tidak dikenal | Login super_admin | Kirim `permissionCodes: ["members.hack"]` | Ditolak `PERMISSION_NOT_FOUND` | P2 |
| TC-AUTH-064 | FR-AUTH-010 | Perubahan permission berlaku | Role kustom dipakai | Hapus satu permission | Pengguna kehilangan akses pada request berikutnya | P2 |

## 5. Otorisasi dan audit

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUTH-070 | FR-AUTH-010 | Akses tanpa permission | Login sekretaris | GET `/api/v1/users` | HTTP 403 `FORBIDDEN`, tidak ada data | P1 |
| TC-AUTH-071 | FR-AUTH-010 | Akses tanpa session | — | GET `/api/v1/users` | HTTP 401 `UNAUTHENTICATED` | P1 |
| TC-AUTH-072 | FR-AUTH-007 | Lihat riwayat sendiri | Login | Buka riwayat login | Entri tampil, IP tersamar, tanpa password | P2 |
| TC-AUTH-073 | FR-AUTH-007 | Lihat riwayat orang lain | Login admin_gereja | Buka riwayat pengguna lain | Data tampil, `LOGIN_HISTORY_VIEWED` tercatat | P2 |
| TC-AUTH-074 | FR-AUTH-007 | Retensi riwayat | Ada entri > 12 bulan | Jalankan cron retensi | Entri lama terhapus, entri baru tetap | P3 |
| TC-AUTH-075 | FR-AUTH-001 | Audit login tidak memuat password | Login gagal | Periksa `login_histories` dan `audit_logs` | Tidak ada field password atau hash | P1 |
| TC-AUTH-076 | FR-AUTH-006 | Cookie flags | Login | Periksa cookie session | `HttpOnly`, `Secure`, `SameSite=Lax` | P1 |
| TC-AUTH-077 | FR-AUTH-001 | CSRF pada mutasi | Login | POST `/api/v1/users` tanpa token CSRF | Ditolak `FORBIDDEN` | P1 |
| TC-AUTH-078 | FR-AUTH-001 | Origin tidak cocok | Login | POST dengan `Origin` domain lain | Ditolak | P2 |
| TC-AUTH-079 | FR-AUTH-004 | Enumeration pada reset | — | Bandingkan respons email ada dan tidak ada | Status, body, dan waktu respons tidak membedakan | P1 |

## 6. Cakupan

| FR | Jumlah TC | Happy path | Negative |
| :--- | :--- | :--- | :--- |
| FR-AUTH-001 | 8 | 001, 002 | 003, 004, 006, 007, 008, 075, 077, 078 |
| FR-AUTH-002 | 9 | 020, 021 | 022, 023, 024, 025, 026, 027, 028 |
| FR-AUTH-003 | 6 | 029 | 030, 031, 032, 033, 034 |
| FR-AUTH-004 | 6 | 040, 042 | 041, 043, 044, 079 |
| FR-AUTH-005 | 3 | 010 | 009, 011 |
| FR-AUTH-006 | 6 | 014, 015 | 012, 013, 016, 076 |
| FR-AUTH-007 | 4 | 072 | 073, 074 |
| FR-AUTH-008 | 6 | 050, 054 | 051, 052, 053, 055 |
| FR-AUTH-009 | 4 | 056 | 057, 058, 059 |
| FR-AUTH-010 | 5 | 060, 064 | 061, 062, 063, 070, 071 |
| FR-AUTH-011 | 3 | 045 | 046, 047 |

Setiap FR punya minimal satu happy path dan satu negative case. Test otorisasi dan audit dijalankan pada setiap rilis.
