# Auth — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Akses | FR |
| :--- | :--- | :--- | :--- |
| Login | `/login` | publik | FR-AUTH-001 |
| Lupa password | `/forgot-password` | publik | FR-AUTH-004 |
| Reset password | `/reset-password?token=` | publik | FR-AUTH-004 |
| Aktivasi akun | `/activate?token=` | publik | FR-AUTH-003 |
| Profil keamanan | `/cms/profile/security` | session | FR-AUTH-011 |
| Session aktif | `/cms/profile/sessions` | session | FR-AUTH-006 |
| Riwayat login sendiri | `/cms/profile/login-history` | session | FR-AUTH-007 |
| Daftar pengguna | `/cms/users` | `users.read` | FR-AUTH-008 |
| Tambah pengguna | `/cms/users/new` | `users.create` | FR-AUTH-002 |
| Detail pengguna | `/cms/users/:id` | `users.read` | FR-AUTH-008, FR-AUTH-009 |
| Riwayat login pengguna | `/cms/users/:id/login-history` | `users.login_history.read` | FR-AUTH-007 |
| Daftar role | `/cms/settings/roles` | `roles.read` | FR-AUTH-010 |
| Detail role | `/cms/settings/roles/:id` | `roles.read` | FR-AUTH-010 |

## 2. Login

Layout: dua kolom di desktop. Kiri panel brand dengan nama gereja dan satu kalimat sambutan, kanan form. Mobile: form saja, logo di atas.

Urutan field:

1. `identifier` — label "Username atau email", placeholder `budi-santoso`, autofocus.
2. `password` — label "Password", tombol ikon tampilkan/sembunyikan, `autocomplete="current-password"`.
3. Tautan "Lupa password?" rata kanan di bawah password.
4. Tombol utama "Masuk", lebar penuh.
5. Teks kecil "Akun dibuat oleh Admin Gereja. Hubungi Admin Gereja bila Anda belum memiliki akun."

State:

| State | Tampilan |
| :--- | :--- |
| Default | Form kosong, tidak ada error |
| Loading | Tombol "Masuk" berubah "Memproses…", semua field disabled |
| Error kredensial | Banner merah di atas form: "Username/email atau password salah." Fokus kembali ke password |
| Rate limited | Banner merah: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." Tombol disabled |
| Akun nonaktif | Banner merah: "Akun Anda dinonaktifkan. Hubungi Admin Gereja." |
| Akun belum aktivasi | Banner kuning + tautan "Kirim ulang undangan" |
| Session berakhir | Banner abu: "Sesi berakhir karena tidak ada aktivitas. Silakan masuk kembali." |

Pesan error field:

| Kondisi | Pesan |
| :--- | :--- |
| Kosong | `Username atau email wajib diisi.` |
| Terlalu panjang | `Username atau email maksimal 254 karakter.` |
| Password kosong | `Password wajib diisi.` |

## 3. Lupa password dan reset password

Lupa password:

1. Field `email`, label "Email terdaftar".
2. Tombol "Kirim tautan reset".
3. Setelah submit: tampilkan panel sukses dengan teks persis "Jika email terdaftar, kami telah mengirim tautan reset password." Tanpa membedakan email ada atau tidak.
4. Tautan "Kembali ke halaman masuk".

Reset password:

1. Field `password` dan `passwordConfirmation`.
2. Indikator kekuatan: daftar syarat dengan centang (minimal 12 karakter, memuat huruf, memuat angka).
3. Tombol "Simpan password".
4. Sukses: halaman dengan pesan "Password berhasil diperbarui. Silakan masuk kembali." dan tombol ke login.
5. Token invalid atau kedaluwarsa: panel error dengan tombol "Minta tautan baru".

## 4. Aktivasi akun

1. Menampilkan nama dan email akun yang diundang (read-only) di atas form.
2. Field password dan konfirmasi, indikator syarat sama dengan reset.
3. Tombol "Aktifkan akun".
4. Sukses: masuk ke dashboard, toast "Akun berhasil diaktifkan."
5. Token kedaluwarsa: panel "Tautan aktivasi sudah kedaluwarsa." dengan tombol "Kirim ulang undangan" yang meminta email.

## 5. Daftar pengguna

Tata letak:

1. Judul "Pengguna" + deskripsi "Akun yang dapat mengakses CMS."
2. Tombol utama "Tambah Pengguna" (hanya bila `users.create`).
3. Baris filter: pencarian (nama/username/email), select status, select role, tombol "Reset filter".
4. Tabel kolom: Nama, Username, Email, Role, Status, Login terakhir, Aksi.
5. Pagination di bawah.

Aturan tabel:

- Nama menampilkan nama lengkap, username di bawahnya dengan warna `text-muted`.
- Role ditampilkan sebagai badge; lebih dari 2 role: badge pertama + `+2`.
- Status memakai badge: `Aktif` (hijau), `Menunggu Aktivasi` (kuning), `Nonaktif` (abu).
- Aksi baris: "Lihat", menu `⋯` berisi "Riwayat login", "Nonaktifkan", "Kirim ulang undangan" sesuai permission dan status.

State:

| State | Tampilan |
| :--- | :--- |
| Empty | "Belum ada pengguna." + tombol "Tambah Pengguna" |
| Empty hasil filter | "Tidak ada pengguna yang cocok dengan filter." + "Reset filter" |
| Loading | Skeleton 5 baris |
| Error | "Gagal memuat daftar pengguna. Coba lagi." + tombol |
| Forbidden | Halaman 403 |

## 6. Tambah pengguna

Form satu kolom, lebar 640 px, tiga section.

Section "Data pengguna":

1. Nama lengkap (wajib), bantuan "Username dibuat otomatis dari dua kata pertama."
2. Email (wajib), bantuan "Undangan aktivasi dikirim ke email ini."
3. Nomor telepon (opsional).

Section "Role":

4. Checklist role, dikelompokkan: Operasional, Keuangan, Pelayanan, Konten.
5. Role `super_admin` hanya muncul untuk `super_admin`.
6. Bantuan: "Pengguna dapat memiliki lebih dari satu role."

Section "Pratinjau":

7. Kotak pratinjau username yang dihasilkan, diperbarui saat nama diketik. Tidak dapat diedit.
8. Checkbox konfirmasi: "Saya sudah memastikan email dan role benar."

Aksi: "Batal", "Simpan dan Kirim Undangan".

Pesan error:

| Kondisi | Pesan |
| :--- | :--- |
| Nama kosong | `Nama lengkap wajib diisi.` |
| Nama mengandung angka | `Nama lengkap 2–100 karakter dan tidak boleh memuat angka.` |
| Email kosong | `Email wajib diisi.` |
| Email tidak valid | `Format email tidak valid.` |
| Email duplikat | `Email sudah terdaftar pada akun lain.` |
| Role kosong | `Pilih minimal satu role.` |
| Role super_admin oleh admin_gereja | `Hanya Super Admin yang dapat memberikan role Super Admin.` |
| Email gagal terkirim | Banner kuning: "Akun dibuat, tetapi email undangan gagal dikirim." + tombol "Kirim ulang" |

## 7. Detail pengguna

Tab:

| Tab | Isi |
| :--- | :--- |
| Profil | Nama, username (read-only), email, telepon, status, tanggal dibuat, aktivasi terakhir |
| Role | Daftar role aktif, tombol "Kelola role", peringatan separation of duties bila ada |
| Riwayat login | 10 entri terbaru + tautan "Lihat semua" |
| Riwayat role | Perubahan role: tanggal, aktor, role, alasan |

Aksi header:

- "Nonaktifkan" (merah) bila `ACTIVE` dan pelaku punya permission.
- "Aktifkan" bila `INACTIVE`.
- "Kirim ulang undangan" bila `PENDING_ACTIVATION`.

Dialog nonaktifkan:

- Judul "Nonaktifkan akun?"
- Body: "Budi Santoso tidak akan dapat masuk. Seluruh session aktifnya dicabut. Data historis tetap tersimpan."
- Field alasan (wajib, 10–200 karakter).
- Tombol "Batal" dan "Nonaktifkan" (merah).

Kelola role:

- Checklist role, field alasan wajib.
- Bila mencabut semua role: tombol simpan disabled + pesan `Pilih minimal satu role.`
- Bila kombinasi melanggar separation of duties: banner kuning "Kombinasi role ini melanggar pemisahan tugas keuangan." Tombol simpan tetap aktif, dengan konfirmasi tambahan.

## 8. Daftar dan detail role

Daftar role:

1. Tabel: Nama, Kode, Jumlah pengguna, Jumlah permission, Tipe (Sistem/Kustom).
2. Tombol "Tambah Role" hanya untuk `super_admin`.
3. Role sistem diberi label "Sistem" dan aksi edit disabled dengan tooltip "Role sistem tidak dapat diubah."

Detail role:

1. Data role: nama, kode, deskripsi.
2. Daftar permission dikelompokkan per modul, checkbox.
3. Untuk role sistem: checkbox disabled, banner "Role sistem dikelola melalui kode dan tidak dapat diubah dari sini."
4. Tombol "Simpan perubahan" dengan dialog konfirmasi: "Perubahan permission berlaku pada 12 pengguna. Lanjutkan?"

## 9. Profil keamanan

1. Form ubah password: password saat ini, password baru, konfirmasi.
2. Daftar syarat password dengan indikator.
3. Setelah sukses: toast "Password diperbarui. Perangkat lain telah dikeluarkan."
4. Tautan ke "Session aktif" dan "Riwayat login".

## 10. Session aktif

1. Daftar kartu: nama perangkat, IP tersamar, waktu aktivitas terakhir, badge "Perangkat ini".
2. Tombol "Cabut" pada session lain.
3. Dialog: "Cabut session ini? Perangkat tersebut harus masuk kembali."
4. Session sendiri tidak menampilkan tombol cabut; gunakan "Keluar".

## 11. Riwayat login

1. Filter: hasil (Semua/Berhasil/Gagal/Diblokir), rentang tanggal.
2. Tabel: Waktu (WIB), Hasil, Perangkat, IP.
3. Mobile: daftar kartu.
4. Tidak ada aksi hapus.

## 12. Teks yang dilarang

- "Kredensial tidak valid untuk kombinasi ini" — terlalu teknis.
- "Akun tidak ditemukan" pada halaman lupa password — membocorkan keberadaan akun.
- "Error 500" atau nama tabel di UI — tidak boleh muncul.
- "Anda tidak berhak" tanpa menyebut apa yang bisa dilakukan.
