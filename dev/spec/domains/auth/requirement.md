# Auth — Requirement

Domain autentikasi dan pengelolaan akun CMS.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/auth`, `src/modules/access` · **Terakhir diperbarui:** 2026-11-26

## 1. Ringkasan

Domain ini menangani login, aktivasi akun, reset password, session, riwayat login, pengelolaan akun oleh administrator, serta pengelolaan role dan permission. Tidak ada registrasi publik. Akun hanya dibuat `super_admin` atau `admin_gereja`.

Batas domain:

- Profil anggota jemaat bukan bagian domain ini. Domain ini hanya mengelola akun CMS.
- Penentuan hak akses per aksi ada di `03-roles-permissions/permission-matrix.md`.
- Notifikasi email memakai domain `notifications`; domain ini hanya memicu event.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Login, logout, reset password | publik atau session sendiri | semua pengguna |
| Melihat riwayat login sendiri | — | semua pengguna |
| Mengubah password sendiri | — | semua pengguna |
| Melihat daftar akun | `users.read` | admin_gereja |
| Membuat akun | `users.create` | admin_gereja |
| Mengubah data akun | `users.update` | admin_gereja |
| Mengaktifkan / menonaktifkan akun | `users.activate`, `users.deactivate` | admin_gereja |
| Memberi / mencabut role | `users.role.assign` | admin_gereja, super_admin |
| Melihat riwayat login pengguna lain | `users.login_history.read` | admin_gereja |
| Melihat daftar role | `roles.read` | admin_gereja |
| Mengelola role dan permission | `roles.manage` | super_admin |

## 3. Functional requirements

### FR-AUTH-001 — CMS Login

**Aktor:** CMS user · **Permission:** publik · **Priority:** Must

**Precondition:** akun berstatus `ACTIVE`.

**Alur utama:**

1. Pengguna membuka `/login`.
2. Pengguna mengisi `identifier` (username atau email) dan `password`.
3. Sistem memvalidasi format input.
4. Sistem memeriksa rate limit.
5. Sistem mencari akun berdasarkan username atau email (case-insensitive).
6. Sistem memverifikasi password dengan Argon2id.
7. Sistem membuat session dan memperbarui `last_login_at`.
8. Sistem mencatat `LOGIN_SUCCEEDED` di audit log dan `login_histories`.
9. Sistem mengarahkan ke dashboard atau ke `redirectTo` yang diminta, bila sah.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Input kosong atau format salah | HTTP 422 `VALIDATION_ERROR`, pesan per field |
| Kredensial salah | HTTP 401 `INVALID_CREDENTIALS`, pesan generik, catat `LOGIN_FAILED` |
| Akun `PENDING_ACTIVATION` dengan password benar | HTTP 403 `ACCOUNT_NOT_ACTIVATED`, arahkan ke halaman aktivasi |
| Akun `INACTIVE` dengan password benar | HTTP 403 `ACCOUNT_INACTIVE`, pesan "Akun Anda dinonaktifkan. Hubungi Admin Gereja." |
| Melebihi batas percobaan | HTTP 429 `RATE_LIMITED`, pesan sisa waktu tunggu |
| `redirectTo` mengarah ke domain lain | Abaikan, arahkan ke dashboard |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `identifier` | string | ya | 3–254 karakter, tanpa spasi di awal/akhir | `Username atau email wajib diisi.` / `Username atau email maksimal 254 karakter.` |
| `password` | string | ya | 1–128 karakter | `Password wajib diisi.` |

**Aturan bisnis:** BR-001 (tidak ada registrasi publik), BR-004 (dashboard tidak memberi permission).

**Audit event:** `LOGIN_SUCCEEDED`, `LOGIN_FAILED` — aktor (bila dikenali), identifier yang dicoba, IP, user agent, alasan gagal. Password tidak pernah dicatat.

**Acceptance criteria:**

- Given akun aktif dan password benar, When login, Then session dibuat dan pengguna masuk dashboard.
- Given password salah, When login, Then pesan tidak membedakan username dan password.
- Given 5 kali gagal untuk username yang sama dalam 15 menit, When percobaan ke-6, Then HTTP 429.

---

### FR-AUTH-002 — Account Creation and Invitation

**Aktor:** super_admin, admin_gereja · **Permission:** `users.create` · **Priority:** Must

**Precondition:** pelaku punya `users.create`; email belum terdaftar.

**Alur utama:**

1. Pelaku membuka `/cms/users/new`.
2. Pelaku mengisi nama lengkap, email, nomor telepon (opsional), dan minimal satu role.
3. Sistem membuat username otomatis dari dua kata pertama nama.
4. Sistem menyimpan akun dengan status `PENDING_ACTIVATION` dan password kosong.
5. Sistem membuat token aktivasi (32 byte acak, hash disimpan) berlaku 7 hari.
6. Sistem memicu email undangan.
7. Sistem mencatat `USER_CREATED` dan `INVITATION_SENT`.
8. Sistem menampilkan halaman detail akun dengan status "Menunggu Aktivasi".

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Email sudah terdaftar | HTTP 409 `USER_EMAIL_DUPLICATE`, pesan "Email sudah terdaftar pada akun lain." |
| Role kosong | HTTP 422 `USER_ROLE_REQUIRED`, pesan "Pilih minimal satu role." |
| Role `super_admin` diberikan oleh admin_gereja | HTTP 403 `FORBIDDEN`, pesan "Hanya Super Admin yang dapat memberikan role Super Admin." |
| Email gagal terkirim | Akun tetap dibuat, status invitation `FAILED`, tombol "Kirim ulang undangan" aktif, pesan "Akun dibuat, tetapi email undangan gagal dikirim." |
| Nama hanya satu kata | Username memakai satu kata tersebut |
| Username bentrok | Tambahkan suffix `-2`, `-3`, sampai `-99`, lalu suffix acak 4 karakter |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `fullName` | string | ya | 2–100 karakter, huruf/spasi/titik/koma/apostrof/tanda hubung, minimal 2 huruf | `Nama lengkap wajib diisi.` / `Nama lengkap 2–100 karakter dan tidak boleh memuat angka.` |
| `email` | string | ya | format email, maks 254, disimpan lowercase, unik | `Email wajib diisi.` / `Format email tidak valid.` / `Email sudah terdaftar pada akun lain.` |
| `phone` | string | tidak | 9–15 digit setelah normalisasi `+62` | `Nomor telepon harus 9–15 digit, boleh diawali +62.` |
| `roleIds` | array uuid | ya | 1–5 item, role harus ada dan aktif | `Pilih minimal satu role.` / `Role tidak ditemukan.` |

**Aturan username:** lowercase; diakritik dihapus; karakter selain `a-z0-9` menjadi `-`; `-` berulang digabung; maksimal 20 karakter; bila hasil < 3 karakter, pakai `user`; kata terlarang (`admin`, `superadmin`, `root`, `system`, `gkjw`, `operator`) diberi suffix `-2`.

**Aturan bisnis:** BR-002. Username tidak dapat diubah setelah akun dibuat. Email dapat diubah.

**Audit event:** `USER_CREATED` (actor, userId, roles), `INVITATION_SENT`.

**Acceptance criteria:**

- Given email baru dan role valid, When akun dibuat, Then akun `PENDING_ACTIVATION` dan email undangan terkirim.
- Given nama "Budi Santoso", When akun dibuat, Then username `budi-santoso`.
- Given username sudah dipakai, When akun kedua dibuat, Then username `budi-santoso-2`.

---

### FR-AUTH-003 — Account Activation

**Aktor:** penerima undangan · **Permission:** publik (token) · **Priority:** Must

**Alur utama:**

1. Pengguna membuka tautan `/activate?token=...`.
2. Sistem memvalidasi token: ada, belum dipakai, belum kedaluwarsa.
3. Pengguna menetapkan password dan konfirmasi password.
4. Sistem menyimpan hash password, menandai token `used_at`, mengubah status akun menjadi `ACTIVE`, mengisi `activated_at`.
5. Sistem membuat session dan mengarahkan ke dashboard.
6. Sistem mencatat `ACCOUNT_ACTIVATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Token tidak ada | HTTP 400 `ACTIVATION_TOKEN_INVALID`, pesan "Tautan aktivasi tidak valid." |
| Token kedaluwarsa | HTTP 410 `ACTIVATION_TOKEN_EXPIRED`, tampilkan tombol "Kirim ulang undangan" |
| Token sudah dipakai | HTTP 410 `ACTIVATION_TOKEN_USED`, arahkan ke login |
| Password tidak memenuhi kebijakan | HTTP 422 dengan pesan per aturan |
| Konfirmasi tidak cocok | HTTP 422 `PASSWORD_CONFIRMATION_MISMATCH` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `password` | string | ya | 12–128 karakter, minimal 1 huruf dan 1 angka | `Password minimal 12 karakter.` / `Password harus memuat huruf dan angka.` / `Password maksimal 128 karakter.` |
| `passwordConfirmation` | string | ya | sama dengan `password` | `Konfirmasi password tidak sama.` |

**Audit event:** `ACCOUNT_ACTIVATED`, `PASSWORD_SET`.

**Acceptance criteria:**

- Given token valid, When password memenuhi kebijakan, Then akun aktif dan session dibuat.
- Given token sudah dipakai, When dibuka lagi, Then ditolak.
- Given password 11 karakter, When disimpan, Then ditolak dengan pesan panjang minimal.

---

### FR-AUTH-004 — Password Reset

**Aktor:** CMS user · **Permission:** publik · **Priority:** Must

**Alur utama:**

1. Pengguna membuka `/forgot-password` dan mengisi email.
2. Sistem selalu merespons sama: "Jika email terdaftar, kami telah mengirim tautan reset password."
3. Bila email terdaftar dan akun aktif, sistem membuat token reset berlaku 60 menit dan mengirim email.
4. Pengguna membuka `/reset-password?token=...`, menetapkan password baru.
5. Sistem menandai token terpakai, menyimpan password baru, dan mencabut seluruh session aktif pengguna.
6. Sistem mencatat `PASSWORD_RESET_REQUESTED` dan `PASSWORD_RESET_COMPLETED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Email tidak terdaftar | Respons sukses palsu, tidak ada email |
| Permintaan > 3 per email per 60 menit | HTTP 429 `RATE_LIMITED`, pesan generik |
| Token kedaluwarsa atau tidak valid | HTTP 410 `RESET_TOKEN_INVALID`, tampilkan tautan minta ulang |
| Token sudah dipakai | HTTP 410 `RESET_TOKEN_USED` |
| Akun nonaktif | Tidak mengirim email, respons tetap generik |

**Validasi:** sama dengan FR-AUTH-003 untuk field password.

**Aturan bisnis:** BR-001.

**Audit event:** `PASSWORD_RESET_REQUESTED`, `PASSWORD_RESET_COMPLETED` (tanpa token), `SESSION_REVOKED_ALL`.

**Acceptance criteria:**

- Given email terdaftar, When reset diminta, Then email terkirim dan respons tidak membedakan email terdaftar atau tidak.
- Given reset berhasil, When pengguna membuka session lama, Then session lama tidak berlaku.

---

### FR-AUTH-005 — Login Rate Limiting

**Aktor:** sistem · **Permission:** — · **Priority:** Must

**Aturan:**

| Kunci | Ambang | Durasi | Efek |
| :--- | :--- | :--- | :--- |
| username/email | 5 gagal | 15 menit | Kunci login untuk identifier tersebut |
| IP | 20 gagal | 15 menit | Tolak semua login dari IP |
| IP + identifier | 10 gagal | 60 menit | Tolak kombinasi |

- Hitungan disimpan di Upstash Redis dengan TTL sesuai durasi.
- Login berhasil menghapus hitungan untuk identifier tersebut, tidak menghapus hitungan IP.
- Pesan selalu generik dan menyebut waktu tunggu.
- Ambang dapat dikonfigurasi lewat environment variable; nilai default di atas.

**Audit event:** `LOGIN_BLOCKED`.

**Acceptance criteria:**

- Given 5 gagal, When percobaan ke-6, Then HTTP 429 dan tidak ada pemeriksaan password.
- Given lockout berakhir, When login dengan password benar, Then berhasil.

---

### FR-AUTH-006 — Session Management

**Aktor:** sistem dan CMS user · **Permission:** — · **Priority:** Must

**Aturan:**

| Parameter | Nilai |
| :--- | :--- |
| Idle timeout | 30 menit tanpa aktivitas |
| Absolute timeout | 8 jam sejak login |
| Pembaruan `last_active_at` | maksimal sekali per 60 detik |
| Cookie | `HttpOnly`, `Secure` (kecuali localhost), `SameSite=Lax`, path `/` |
| Session setelah reset password | semua session pengguna dicabut |
| Session setelah akun dinonaktifkan | semua session pengguna dicabut |
| Logout | session dihapus, cookie dihapus, catat `LOGOUT` |

**Alur logout:**

1. Pengguna memilih "Keluar".
2. Sistem menghapus session di database dan cookie.
3. Sistem mencatat `LOGOUT`.
4. Pengguna diarahkan ke `/login`.

**Halaman session aktif (`/cms/profile/sessions`):**

- Menampilkan perangkat, browser, IP tersamar (`103.20.xxx.xxx`), lokasi perkiraan bila tersedia, waktu login terakhir, dan penanda "Perangkat ini".
- Pengguna dapat mencabut session lain. Pencabutan session sendiri mengarahkan ke login.

**Audit event:** `SESSION_CREATED`, `SESSION_REVOKED`, `SESSION_EXPIRED`, `LOGOUT`.

**Acceptance criteria:**

- Given tidak ada aktivitas 30 menit, When request berikutnya, Then diarahkan ke login dengan pesan "Sesi berakhir karena tidak ada aktivitas."
- Given session berumur 8 jam, When masih aktif, Then tetap dipaksa login ulang.
- Given pengguna mencabut session lain, Then perangkat tersebut tidak dapat melanjutkan request.

---

### FR-AUTH-007 — Login History

**Aktor:** CMS user, admin_gereja · **Permission:** sendiri; `users.login_history.read` untuk pengguna lain · **Priority:** Must

**Alur utama:**

1. Pengguna membuka `/cms/profile/login-history`.
2. Sistem menampilkan 20 entri terbaru: waktu (WIB), hasil, IP tersamar, perangkat.
3. Pengguna dapat memfilter hasil (`SUCCESS`, `FAILED`, `BLOCKED`) dan rentang tanggal.

**Aturan:**

- Riwayat disimpan 12 bulan (ADR-002), lalu dihapus oleh cron bulanan.
- IP lengkap hanya disimpan untuk kebutuhan keamanan dan tidak ditampilkan penuh.
- Riwayat tidak dapat dihapus pengguna.

**Audit event:** `LOGIN_HISTORY_VIEWED` hanya untuk akses pengguna lain.

**Acceptance criteria:**

- Given login gagal, When pengguna membuka riwayat, Then entri gagal terlihat tanpa password.
- Given admin_gereja membuka riwayat pengguna lain, Then tercatat di audit log.

---

### FR-AUTH-008 — Account Management

**Aktor:** super_admin, admin_gereja · **Permission:** `users.read`, `users.update`, `users.activate`, `users.deactivate` · **Priority:** Must

**Aksi yang dicakup:**

1. Daftar akun dengan filter status, role, pencarian nama/username/email.
2. Detail akun: data akun, role, status, riwayat login terakhir, riwayat perubahan role.
3. Ubah nama, email, nomor telepon.
4. Aktifkan akun (`INACTIVE` → `ACTIVE`).
5. Nonaktifkan akun (`ACTIVE` → `INACTIVE`) dengan alasan wajib 10–200 karakter.
6. Kirim ulang undangan untuk akun `PENDING_ACTIVATION`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Menonaktifkan akun sendiri | HTTP 422 `USER_CANNOT_DEACTIVATE_SELF` |
| Menonaktifkan `super_admin` terakhir | HTTP 422 `USER_LAST_SUPER_ADMIN` |
| Mengubah email menjadi milik akun lain | HTTP 409 `USER_EMAIL_DUPLICATE` |
| Mengaktifkan akun yang belum aktivasi | Ditolak, arahkan kirim ulang undangan |
| Menghapus akun | Tidak tersedia. Tidak ada endpoint delete |

**Validasi:** sama dengan FR-AUTH-002 untuk `fullName`, `email`, `phone`; plus `reason` 10–200 karakter untuk penonaktifan.

**Aturan bisnis:** akun dengan keterkaitan data historis tidak dihapus permanen (PRD §6.3). Nonaktifkan adalah satu-satunya cara mencabut akses.

**Audit event:** `USER_UPDATED`, `USER_ACTIVATED`, `USER_DEACTIVATED`, `INVITATION_RESENT`.

**Acceptance criteria:**

- Given admin_gereja menonaktifkan akun, When pengguna tersebut login, Then ditolak dengan pesan akun dinonaktifkan.
- Given akun dinonaktifkan, Then seluruh session aktifnya dicabut.
- Given akun adalah super_admin terakhir, When dinonaktifkan, Then ditolak.

---

### FR-AUTH-009 — Multiple Roles and Role Assignment

**Aktor:** admin_gereja, super_admin · **Permission:** `users.role.assign` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka tab "Role" pada detail akun.
2. Pelaku menambah atau mencabut role, wajib mengisi alasan (10–200 karakter).
3. Sistem memvalidasi batas kewenangan: hanya super_admin yang boleh memberi atau mencabut `super_admin`.
4. Sistem menyimpan perubahan, mencatat riwayat di `user_role_histories`, dan mencatat `USER_ROLE_GRANTED` atau `USER_ROLE_REVOKED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Mencabut role terakhir | HTTP 422 `USER_ROLE_REQUIRED`, pesan "Akun harus memiliki minimal satu role." |
| admin_gereja memberi `super_admin` | HTTP 403 `FORBIDDEN` |
| Mencabut `super_admin` dari akun terakhir | HTTP 422 `USER_LAST_SUPER_ADMIN` |
| Kombinasi melanggar separation of duties | Simpan, tetapi tampilkan peringatan di detail akun |

**Aturan:** permission efektif dihitung ulang pada request berikutnya. Tidak ada logout paksa.

**Audit event:** `USER_ROLE_GRANTED`, `USER_ROLE_REVOKED` — role, alasan, nilai sebelum dan sesudah.

**Acceptance criteria:**

- Given pengguna punya role sekretaris dan ditambah bendahara_komisi, When membuka menu, Then menu keuangan komisi muncul.
- Given role dicabut, When pengguna membuka halaman terkait, Then mendapat 403 dan bukan data.

---

### FR-AUTH-010 — Permission and Role Management

**Aktor:** super_admin · **Permission:** `roles.manage`, `roles.read` · **Priority:** Must

**Alur utama:**

1. Super Admin membuka `/cms/settings/roles`.
2. Sistem menampilkan daftar role beserta jumlah pengguna dan jumlah permission.
3. Super Admin dapat membuat role kustom, mengubah nama dan deskripsi, dan memilih permission dari daftar yang tersedia.
4. Sistem menolak perubahan pada role sistem (`is_system = true`): kode, penghapusan, dan pencabutan permission inti.
5. Setiap perubahan mencatat `ROLE_CREATED`, `ROLE_UPDATED`, `ROLE_PERMISSIONS_CHANGED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Menghapus role yang masih dipakai | HTTP 409 `ROLE_IN_USE`, sebutkan jumlah pengguna |
| Menghapus role sistem | HTTP 422 `ROLE_SYSTEM_PROTECTED` |
| Memberi permission yang tidak ada | HTTP 422 `PERMISSION_NOT_FOUND` |
| Mengubah `super_admin` | HTTP 422 `ROLE_SYSTEM_PROTECTED` |

**Aturan:** role kustom tidak boleh memakai kode role sistem. Permission bersifat read-only di UI; penambahan permission adalah perubahan kode.

**Audit event:** perubahan role dan permission beserta nilai sebelum dan sesudah.

**Acceptance criteria:**

- Given role kustom dipakai 2 pengguna, When dihapus, Then ditolak.
- Given super_admin mengubah permission role kustom, When pengguna dengan role itu login, Then permission baru berlaku.

---

### FR-AUTH-011 — Change Own Password

**Aktor:** CMS user · **Permission:** — · **Priority:** Should

**Alur utama:**

1. Pengguna membuka `/cms/profile/security`.
2. Pengguna mengisi password saat ini, password baru, konfirmasi.
3. Sistem memverifikasi password saat ini, memvalidasi kebijakan, menyimpan hash baru.
4. Sistem mencabut semua session lain, mempertahankan session saat ini.
5. Sistem mencatat `PASSWORD_CHANGED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Password saat ini salah | HTTP 422 `CURRENT_PASSWORD_INVALID` |
| Password baru sama dengan lama | HTTP 422 `PASSWORD_UNCHANGED` |
| Konfirmasi tidak cocok | HTTP 422 `PASSWORD_CONFIRMATION_MISMATCH` |

**Audit event:** `PASSWORD_CHANGED`.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `INVALID_CREDENTIALS` | 401 | Username/email atau password salah. |
| `ACCOUNT_NOT_ACTIVATED` | 403 | Akun belum diaktivasi. Periksa email undangan Anda. |
| `ACCOUNT_INACTIVE` | 403 | Akun Anda dinonaktifkan. Hubungi Admin Gereja. |
| `USER_EMAIL_DUPLICATE` | 409 | Email sudah terdaftar pada akun lain. |
| `USER_ROLE_REQUIRED` | 422 | Pilih minimal satu role. |
| `USER_ROLE_LIMIT_EXCEEDED` | 422 | Maksimal 5 role per akun. |
| `USER_ROLE_NOT_FOUND` | 422 | Role tidak ditemukan. |
| `USER_LAST_SUPER_ADMIN` | 422 | Tidak dapat menghapus Super Admin terakhir. |
| `USER_CANNOT_DEACTIVATE_SELF` | 422 | Anda tidak dapat menonaktifkan akun sendiri. |
| `ROLE_IN_USE` | 409 | Role masih dipakai oleh sejumlah pengguna. |
| `ROLE_SYSTEM_PROTECTED` | 422 | Role sistem tidak dapat diubah. |
| `ACTIVATION_TOKEN_INVALID` | 400 | Tautan aktivasi tidak valid. |
| `ACTIVATION_TOKEN_EXPIRED` | 410 | Tautan aktivasi sudah kedaluwarsa. |
| `RESET_TOKEN_INVALID` | 410 | Tautan reset password tidak valid atau sudah kedaluwarsa. |
| `CURRENT_PASSWORD_INVALID` | 422 | Password saat ini salah. |
| `PASSWORD_UNCHANGED` | 422 | Password baru harus berbeda dari password saat ini. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-AUTH-001 | FR-AUTH-001 | `users`, `sessions`, `login_histories` | `POST /auth/login` |
| FR-AUTH-002 | FR-AUTH-002 | `users`, `account_tokens`, `user_roles` | `POST /users` |
| FR-AUTH-003 | FR-AUTH-003 | `account_tokens` | `POST /auth/activate` |
| FR-AUTH-004 | FR-AUTH-004 | `account_tokens`, `sessions` | `POST /auth/forgot-password`, `POST /auth/reset-password` |
| FR-AUTH-005 | FR-AUTH-005 | Redis | — |
| FR-AUTH-006 | FR-AUTH-006 | `sessions` | `POST /auth/logout`, `GET /auth/sessions` |
| FR-AUTH-007 | FR-AUTH-007 | `login_histories` | `GET /auth/login-history` |
| FR-AUTH-008 | FR-AUTH-008 | `users` | `GET/PATCH /users`, `POST /users/:id/deactivate` |
| FR-AUTH-009 | FR-AUTH-009 | `user_roles`, `user_role_histories` | `PUT /users/:id/roles` |
| FR-AUTH-010 | FR-AUTH-010 | `roles`, `permissions`, `role_permissions` | `GET/POST/PATCH /roles` |
| FR-AUTH-011 | — (baru) | `users` | `POST /auth/change-password` |
