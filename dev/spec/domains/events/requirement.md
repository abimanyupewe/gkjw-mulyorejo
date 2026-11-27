# Events — Requirement

Pengelolaan event jemaat: kategori, jadwal, pendaftaran, peserta, status peserta, dan notifikasi perubahan.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/events` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan

Domain ini mengelola kegiatan jemaat di luar ibadah rutin: retret, seminar, bakti sosial, paduan suara gabungan, dan sejenisnya. Setiap event dapat memiliki beberapa jadwal, periode pendaftaran, kuota, serta peserta dari anggota maupun eksternal.

Batas domain:

- Jadwal ibadah ada di domain `worship`; event tidak menggantikan ibadah rutin.
- Notifikasi dikirim melalui domain `notifications`; domain ini hanya memicu event notifikasi.
- Kehadiran event dicatat per peserta (status `ATTENDED`/`NO_SHOW`), berbeda dengan rekap angka pada domain `worship`.
- Pendaftaran publik tidak memerlukan akun. Data peserta eksternal disimpan terbatas pada nama, kontak, dan asal.
- Keuangan event (biaya, pembayaran) tidak termasuk MVP domain ini.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat event dan peserta | `events.read` | admin_gereja, pendeta, ketua_majelis, wakil_ketua_majelis, anggota_majelis, sekretaris, diaken, pengelola_konten |
| Membuat, mengubah, membatalkan event | `events.manage` | admin_gereja, sekretaris |
| Membuka dan menutup pendaftaran, mengatur kuota | `events.registration.manage` | admin_gereja, sekretaris |
| Mengelola peserta dan statusnya | `events.participant.manage` | admin_gereja, sekretaris |
| Mendaftar lewat website | publik, tanpa akun | — |

Pendeta dan majelis hanya membaca. Pengelola konten dapat membaca untuk keperluan publikasi, tidak dapat mengubah data peserta.

## 3. Functional requirements

### FR-EVT-001 — Event Management

**Aktor:** admin_gereja, sekretaris · **Permission:** `events.manage` · **Priority:** Must

**Kategori event (enum tetap untuk MVP):** `IBADAH`, `PELAYANAN`, `PENDIDIKAN`, `SOSIAL`, `LAINNYA`.

**Status event:**

| Status | Arti | Transisi keluar |
| :--- | :--- | :--- |
| `DRAFT` | Belum tampil publik | ke `PUBLISHED`, `CANCELLED` |
| `PUBLISHED` | Tampil di website, pendaftaran dapat dibuka | ke `COMPLETED`, `CANCELLED` |
| `COMPLETED` | Seluruh jadwal selesai | terminal |
| `CANCELLED` | Event dibatalkan | terminal |

**Alur utama:**

1. Pelaku membuka `/cms/events` dan memilih "Tambah Event".
2. Pelaku mengisi judul, kategori, deskripsi, dan menambahkan minimal satu jadwal.
3. Sistem menyimpan sebagai `DRAFT` dengan slug unik.
4. Pelaku mempublikasikan event; sistem memvalidasi minimal satu jadwal dan deskripsi.
5. Sistem mencatat `EVENT_CREATED`, `EVENT_PUBLISHED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Judul kosong | HTTP 422 `VALIDATION_ERROR` |
| Slug bentrok | Sistem menambahkan sufiks `-2`, `-3`; pengguna dapat mengubah manual |
| Publikasi tanpa jadwal | HTTP 422 `EVT_SCHEDULE_REQUIRED` |
| Publikasi tanpa deskripsi | HTTP 422 `EVT_DESCRIPTION_REQUIRED` |
| Mengubah event `COMPLETED`/`CANCELLED` | HTTP 409 `EVT_EVENT_LOCKED` |
| Membatalkan event tanpa alasan | HTTP 422 `EVT_CANCEL_REASON_REQUIRED` |
| Menghapus event | Tidak tersedia; gunakan `CANCELLED` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `title` | string | ya | 3–150 | `Judul event wajib diisi (3–150 karakter).` |
| `slug` | string | ya | 3–160, `^[a-z0-9]+(?:-[a-z0-9]+)*$`, unik | `Slug hanya huruf kecil, angka, dan tanda hubung.` |
| `category` | enum | ya | salah satu kategori | `Kategori event wajib dipilih.` |
| `description` | text | ya saat publikasi | maks 5.000 karakter | `Deskripsi maksimal 5.000 karakter.` |
| `coverImageUrl` | string | tidak | URL dari media library, 16:9 | `Gambar sampul tidak valid.` |
| `isPublic` | boolean | tidak | default true | — |
| `reason` | string | ya saat membatalkan | 10–200 | `Alasan pembatalan wajib diisi, 10–200 karakter.` |

**Aturan bisnis:**

- Event dengan status `PUBLISHED` dan `isPublic = true` tampil di website selama belum `COMPLETED`.
- Event yang seluruh jadwalnya sudah lewat ditandai `COMPLETED` oleh job harian; pelaku juga dapat menandai manual.
- Pembatalan event menutup pendaftaran dan membatalkan seluruh peserta aktif dengan status `CANCELLED` serta alasan `EVENT_CANCELLED`.

**Audit event:** `EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_PUBLISHED`, `EVENT_COMPLETED`, `EVENT_CANCELLED`.

**Acceptance criteria:**

- Given data valid dengan satu jadwal, When event dibuat lalu dipublikasikan, Then event tampil di website.
- Given event tanpa jadwal, When dipublikasikan, Then 422.
- Given event `PUBLISHED` dibatalkan, Then seluruh peserta aktif menjadi `CANCELLED` dan notifikasi terkirim.
- Given event `COMPLETED`, When diubah, Then 409.

---

### FR-EVT-002 — Event Schedule

**Aktor:** admin_gereja, sekretaris · **Permission:** `events.manage` · **Priority:** Must

**Alur utama:**

1. Pada detail event, pelaku menambah jadwal: judul sesi (opsional), tanggal, jam mulai, jam selesai, lokasi, catatan.
2. Event dapat memiliki lebih dari satu jadwal; urutan ditentukan tanggal dan jam.
3. Pelaku dapat mengubah atau menghapus jadwal selama event `DRAFT`/`PUBLISHED`.
4. Perubahan jadwal pada event `PUBLISHED` memicu notifikasi ke peserta aktif (FR-EVT-006).

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Menghapus jadwal terakhir dari event `PUBLISHED` | HTTP 422 `EVT_LAST_SCHEDULE` |
| Jadwal tumpang tindih dalam event yang sama (tanggal dan jam beririsan) | HTTP 409 `EVT_SCHEDULE_OVERLAP` |
| Jam selesai ≤ jam mulai | HTTP 422 `EVT_SCHEDULE_TIME_INVALID` |
| Tanggal jadwal di luar rentang event | Boleh; event memakai rentang otomatis dari jadwal pertama dan terakhir |
| Mengubah jadwal event selesai | HTTP 409 `EVT_EVENT_LOCKED` |
| Lokasi kosong | HTTP 422 `VALIDATION_ERROR` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `title` | string | tidak | maks 100 | `Judul sesi maksimal 100 karakter.` |
| `scheduleDate` | date | ya | 2000-01-01 s.d. hari ini + 3 tahun | `Tanggal jadwal di luar rentang yang diizinkan.` |
| `startTime` | time | ya | 04:00–23:00 | `Jam mulai tidak valid.` |
| `endTime` | time | ya | > `startTime`, durasi ≤ 12 jam | `Jam selesai harus setelah jam mulai.` |
| `location` | string | ya | 2–200 | `Lokasi wajib diisi.` |
| `notes` | string | tidak | maks 500 | `Catatan maksimal 500 karakter.` |

**Aturan bisnis:** jadwal tidak boleh beririsan dalam event yang sama. Notifikasi hanya dipicu bila `scheduleDate`, `startTime`, `endTime`, atau `location` berubah pada event `PUBLISHED`.

**Audit event:** `EVENT_SCHEDULE_CREATED`, `EVENT_SCHEDULE_UPDATED`, `EVENT_SCHEDULE_DELETED`.

**Acceptance criteria:**

- Given event `DRAFT`, When dua jadwal ditambahkan, Then keduanya tersimpan dan urut berdasarkan waktu.
- Given dua jadwal beririsan, Then 409.
- Given event `PUBLISHED` dan jadwal diubah, Then notifikasi terkirim ke peserta aktif.
- Given jadwal terakhir dihapus dari event `PUBLISHED`, Then 422.

---

### FR-EVT-003 — Event Registration

**Aktor:** admin_gereja, sekretaris · **Permission:** `events.registration.manage` · **Priority:** Must

**Alur utama:**

1. Pada detail event `PUBLISHED`, pelaku membuka tab "Pendaftaran".
2. Pelaku mengisi periode pendaftaran (`opensAt`, `closesAt`) dan kuota (opsional).
3. Pelaku membuka pendaftaran; status efektif menjadi `OPEN` bila waktu sekarang berada dalam periode dan kuota belum penuh.
4. Sistem mencatat `EVENT_REGISTRATION_OPENED`.
5. Pelaku dapat menutup pendaftaran lebih awal; sistem mencatat `EVENT_REGISTRATION_CLOSED`.

**Status efektif pendaftaran:**

| Status | Kondisi |
| :--- | :--- |
| `SCHEDULED` | `is_open = true`, sekarang < `opens_at` |
| `OPEN` | `is_open = true`, dalam periode, kuota belum penuh |
| `FULL` | `is_open = true`, dalam periode, kuota tercapai |
| `CLOSED` | `is_open = false` atau sekarang > `closes_at` |

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| `opensAt` ≥ `closesAt` | HTTP 422 `EVT_REGISTRATION_PERIOD_INVALID` |
| `closesAt` melewati jadwal terakhir event | HTTP 422 `EVT_REGISTRATION_AFTER_SCHEDULE` |
| Kuota 0 | HTTP 422 `EVT_QUOTA_INVALID` |
| Kuota diturunkan di bawah jumlah peserta aktif | HTTP 409 `EVT_QUOTA_BELOW_REGISTERED` |
| Membuka pendaftaran event `DRAFT` | HTTP 422 `EVT_EVENT_NOT_PUBLISHED` |
| Membuka pendaftaran event `CANCELLED`/`COMPLETED` | HTTP 409 `EVT_EVENT_LOCKED` |
| Mempublikasikan event tanpa konfigurasi pendaftaran | Diizinkan; pendaftaran dianggap `CLOSED` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `opensAt` | timestamptz | ya | ≥ sekarang saat dibuka | `Waktu buka pendaftaran tidak valid.` |
| `closesAt` | timestamptz | ya | > `opensAt`, ≤ jadwal terakhir | `Waktu tutup harus setelah waktu buka dan sebelum jadwal terakhir.` |
| `quota` | integer | tidak | 1–10.000; null = tanpa batas | `Kuota harus 1–10.000.` |

**Aturan bisnis:**

- Kuota dihitung dari peserta berstatus `REGISTERED`, `CONFIRMED`, `ATTENDED`, atau `NO_SHOW`; peserta `CANCELLED` tidak dihitung.
- Pemeriksaan kuota dilakukan atomik dengan lock pada baris konfigurasi pendaftaran.
- Perubahan kuota tidak membatalkan peserta yang sudah terdaftar.
- Event tanpa konfigurasi pendaftaran tidak menampilkan tombol daftar di website.

**Audit event:** `EVENT_REGISTRATION_CONFIGURED`, `EVENT_REGISTRATION_OPENED`, `EVENT_REGISTRATION_CLOSED`, `EVENT_QUOTA_UPDATED`.

**Acceptance criteria:**

- Given event `PUBLISHED` dan periode valid, When pendaftaran dibuka, Then status efektif `OPEN`.
- Given kuota 10 dan 10 peserta aktif, Then status efektif `FULL` dan pendaftaran baru ditolak.
- Given kuota diturunkan menjadi 5 padahal 8 peserta aktif, Then 409.
- Given `closesAt` setelah jadwal terakhir, Then 422.

---

### FR-EVT-004 — Event Participant

**Aktor:** admin_gereja, sekretaris · **Permission:** `events.participant.manage`; publik untuk mendaftar · **Priority:** Must

**Alur utama (pendaftaran publik):**

1. Pengunjung membuka halaman event dengan pendaftaran `OPEN`.
2. Pengunjung mengisi nama, email atau nomor telepon, asal (opsional), dan nomor anggota (opsional).
3. Pengunjung menyetujui pernyataan pemrosesan data.
4. Sistem memvalidasi kuota, duplikat, dan rate limit.
5. Sistem menyimpan peserta dengan status `REGISTERED` dan mencatat `EVENT_PARTICIPANT_REGISTERED`.
6. Sistem mengirim email konfirmasi pendaftaran bila email diisi.

**Alur utama (pendaftaran manual oleh staf):**

1. Pada tab "Peserta", pelaku memilih "Tambah Peserta".
2. Pelaku memilih anggota jemaat **atau** mengisi peserta eksternal.
3. Pelaku dapat langsung menetapkan status `CONFIRMED`.
4. Sistem menyimpan dan mencatat `EVENT_PARTICIPANT_ADDED`.

**Pembatalan peserta:**

1. Pelaku memilih "Batalkan" pada baris peserta.
2. Pelaku mengisi alasan.
3. Status menjadi `CANCELLED`, `cancelled_at` dan alasan terisi.
4. Kuota terbuka kembali.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Pendaftaran `CLOSED`/`SCHEDULED`/`FULL` | HTTP 422 `EVT_REGISTRATION_NOT_OPEN` |
| Kuota penuh saat bersamaan | HTTP 409 `EVT_QUOTA_FULL` |
| Anggota sudah terdaftar aktif | HTTP 409 `EVT_PARTICIPANT_DUPLICATE` |
| `memberId` dan `externalName` sama-sama diisi | HTTP 422 `EVT_PARTICIPANT_IDENTITY_CONFLICT` |
| Keduanya kosong | HTTP 422 `EVT_PARTICIPANT_IDENTITY_REQUIRED` |
| Anggota tidak `ACTIVE` | HTTP 422 `EVT_MEMBER_NOT_ACTIVE` |
| Email tidak valid | HTTP 422 `EVT_EMAIL_INVALID` |
| Tanpa email dan tanpa telepon untuk pendaftaran publik | HTTP 422 `EVT_CONTACT_REQUIRED` |
| Membatalkan peserta yang sudah `CANCELLED` | HTTP 409 `EVT_PARTICIPANT_ALREADY_CANCELLED` |
| Rate limit pendaftaran terlampaui | HTTP 429 `RATE_LIMITED` |
| Event dibatalkan | Seluruh peserta aktif menjadi `CANCELLED` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `memberId` | uuid | kondisional | anggota `ACTIVE`; wajib bila tidak ada nama eksternal | `Anggota tidak aktif.` / `Pilih anggota atau isi nama peserta.` |
| `externalName` | string | kondisional | 2–100 | `Nama peserta wajib diisi.` |
| `externalEmail` | string | kondisional | format email, maks 150 | `Format email tidak valid.` |
| `externalPhone` | string | kondisional | 8–20 digit, `+` opsional | `Nomor telepon tidak valid.` |
| `externalOrigin` | string | tidak | maks 100 | `Asal peserta maksimal 100 karakter.` |
| `notes` | string | tidak | maks 500 | `Catatan maksimal 500 karakter.` |
| `reason` | string | ya saat membatalkan | 10–200 | `Alasan pembatalan wajib diisi.` |
| `consent` | boolean | ya untuk pendaftaran publik | harus true | `Persetujuan pemrosesan data wajib dicentang.` |

**Aturan bisnis:** anggota terdaftar tetap menyimpan snapshot nama pada `display_name` agar riwayat tidak berubah saat data anggota diperbarui. Pendaftaran publik tidak pernah menampilkan daftar peserta ke publik.

**Audit event:** `EVENT_PARTICIPANT_REGISTERED`, `EVENT_PARTICIPANT_ADDED`, `EVENT_PARTICIPANT_CANCELLED`.

**Acceptance criteria:**

- Given pendaftaran `OPEN` dan kuota tersedia, When pendaftaran publik valid, Then peserta `REGISTERED` dan email konfirmasi terkirim.
- Given anggota sudah terdaftar, When mendaftar lagi, Then 409.
- Given kuota penuh, Then 409.
- Given pembatalan, Then kuota terbuka dan peserta tidak dihitung lagi.
- Given event dibatalkan, Then seluruh peserta aktif `CANCELLED`.

---

### FR-EVT-005 — Event Participant Status

**Aktor:** admin_gereja, sekretaris · **Permission:** `events.participant.manage` · **Priority:** Must

**Status peserta:** `REGISTERED`, `CONFIRMED`, `CANCELLED`, `ATTENDED`, `NO_SHOW`.

**Transisi yang diizinkan:**

| Dari | Ke | Syarat |
| :--- | :--- | :--- |
| `REGISTERED` | `CONFIRMED` | setelah verifikasi kontak |
| `REGISTERED` | `CANCELLED` | alasan wajib |
| `REGISTERED` | `ATTENDED` | tanggal event sudah lewat/hari ini |
| `REGISTERED` | `NO_SHOW` | tanggal event sudah lewat |
| `CONFIRMED` | `ATTENDED` | tanggal event sudah lewat/hari ini |
| `CONFIRMED` | `NO_SHOW` | tanggal event sudah lewat |
| `CONFIRMED` | `CANCELLED` | alasan wajib, sebelum event dimulai |
| `CANCELLED` | — | terminal |
| `ATTENDED` | — | terminal |
| `NO_SHOW` | `ATTENDED` | koreksi oleh admin_gereja, alasan wajib |

**Alur utama:**

1. Pelaku membuka tab "Peserta" dan memilih aksi status pada baris peserta.
2. Sistem memvalidasi transisi.
3. Sistem menyimpan perubahan dan mencatat `EVENT_PARTICIPANT_STATUS_CHANGED` dengan status lama dan baru.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Transisi tidak diizinkan | HTTP 409 `EVT_STATUS_TRANSITION_INVALID` |
| Menandai `ATTENDED` sebelum tanggal event | HTTP 422 `EVT_EVENT_NOT_STARTED` |
| Membatalkan peserta setelah event dimulai | HTTP 422 `EVT_EVENT_ALREADY_STARTED` |
| Koreksi `NO_SHOW` → `ATTENDED` oleh selain admin_gereja | HTTP 403 |
| Koreksi tanpa alasan | HTTP 422 `VALIDATION_ERROR` |

**Aturan bisnis:** status peserta tidak memengaruhi kuota kecuali `CANCELLED`. Rekap kehadiran event = jumlah `ATTENDED` dibagi jumlah peserta non-`CANCELLED`.

**Audit event:** `EVENT_PARTICIPANT_STATUS_CHANGED`.

**Acceptance criteria:**

- Given peserta `REGISTERED`, When dikonfirmasi, Then `CONFIRMED` dan tercatat.
- Given tanggal event belum tiba, When menandai hadir, Then 422.
- Given peserta `CANCELLED`, When mengubah status, Then 409.
- Given `NO_SHOW` dikoreksi menjadi `ATTENDED` dengan alasan, Then berhasil dan tercatat.

---

### FR-EVT-006 — Event Notifications

**Aktor:** sistem · **Permission:** — · **Priority:** Should

**Pemicu notifikasi:**

| Pemicu | Penerima | Kanal |
| :--- | :--- | :--- |
| Event dipublikasikan | publik (opsional), pengguna CMS terkait | in-app |
| Jadwal event `PUBLISHED` berubah tanggal/jam/lokasi | peserta `REGISTERED` dan `CONFIRMED` dengan email | email |
| Event dibatalkan | seluruh peserta non-`CANCELLED` dengan email | email |
| Pendaftaran dibuka | publik (opsional) | pengumuman website |
| Pendaftaran peserta berhasil | peserta dengan email | email |
| Status peserta berubah menjadi `CONFIRMED` | peserta dengan email | email |

**Aturan:**

- Notifikasi dibuat sebagai job asinkron; kegagalan pengiriman tidak menggagalkan transaksi utama.
- Setiap pengiriman dicatat di `notification_deliveries` domain `notifications` dengan status `SENT`, `FAILED`, atau `SKIPPED` (tanpa email).
- Isi email memakai template `event_schedule_changed`, `event_cancelled`, `event_registration_confirmed`.
- Perubahan judul, deskripsi, atau gambar tidak memicu notifikasi.
- Peserta eksternal tanpa email tidak dapat dihubungi; status pengiriman `SKIPPED`.

**Acceptance criteria:**

- Given jadwal event `PUBLISHED` diubah, Then satu job notifikasi per peserta aktif dengan email.
- Given event dibatalkan, Then email pembatalan terkirim dan peserta `CANCELLED`.
- Given peserta tanpa email, Then pengiriman tercatat `SKIPPED` tanpa error.
- Given pengiriman email gagal, Then status peserta dan data event tetap tersimpan.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `EVT_EVENT_NOT_FOUND` | 404 | Event tidak ditemukan. |
| `EVT_EVENT_LOCKED` | 409 | Event yang sudah selesai atau dibatalkan tidak dapat diubah. |
| `EVT_EVENT_NOT_PUBLISHED` | 422 | Event belum dipublikasikan. |
| `EVT_SCHEDULE_REQUIRED` | 422 | Event harus memiliki minimal satu jadwal. |
| `EVT_DESCRIPTION_REQUIRED` | 422 | Deskripsi wajib diisi sebelum publikasi. |
| `EVT_CANCEL_REASON_REQUIRED` | 422 | Alasan pembatalan wajib diisi. |
| `EVT_SCHEDULE_OVERLAP` | 409 | Jadwal event beririsan dengan jadwal lain. |
| `EVT_SCHEDULE_TIME_INVALID` | 422 | Jam selesai harus setelah jam mulai. |
| `EVT_LAST_SCHEDULE` | 422 | Jadwal terakhir tidak dapat dihapus dari event yang dipublikasikan. |
| `EVT_REGISTRATION_PERIOD_INVALID` | 422 | Waktu tutup harus setelah waktu buka. |
| `EVT_REGISTRATION_AFTER_SCHEDULE` | 422 | Pendaftaran harus ditutup sebelum jadwal terakhir. |
| `EVT_REGISTRATION_NOT_OPEN` | 422 | Pendaftaran belum atau tidak dibuka. |
| `EVT_QUOTA_INVALID` | 422 | Kuota harus 1–10.000. |
| `EVT_QUOTA_FULL` | 409 | Kuota pendaftaran sudah penuh. |
| `EVT_QUOTA_BELOW_REGISTERED` | 409 | Kuota lebih kecil dari jumlah peserta aktif. |
| `EVT_PARTICIPANT_DUPLICATE` | 409 | Peserta sudah terdaftar pada event ini. |
| `EVT_PARTICIPANT_IDENTITY_CONFLICT` | 422 | Pilih anggota atau isi nama peserta, bukan keduanya. |
| `EVT_PARTICIPANT_IDENTITY_REQUIRED` | 422 | Pilih anggota atau isi nama peserta. |
| `EVT_PARTICIPANT_ALREADY_CANCELLED` | 409 | Peserta sudah dibatalkan. |
| `EVT_MEMBER_NOT_ACTIVE` | 422 | Anggota tidak aktif. |
| `EVT_CONTACT_REQUIRED` | 422 | Email atau nomor telepon wajib diisi. |
| `EVT_EMAIL_INVALID` | 422 | Format email tidak valid. |
| `EVT_STATUS_TRANSITION_INVALID` | 409 | Perubahan status peserta tidak diizinkan. |
| `EVT_EVENT_NOT_STARTED` | 422 | Event belum dimulai. |
| `EVT_EVENT_ALREADY_STARTED` | 422 | Event sudah dimulai. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-EVT-001 | FR-EVT-001 | `events` | `GET/POST/PATCH /events`, `POST /events/:id/publish` |
| FR-EVT-002 | FR-EVT-002 | `event_schedules` | `POST/PATCH/DELETE /events/:id/schedules` |
| FR-EVT-003 | FR-EVT-003 | `event_registrations` | `PUT /events/:id/registration`, `POST .../open`, `POST .../close` |
| FR-EVT-004 | FR-EVT-004 | `event_participants` | `POST /events/:id/participants`, `POST /public/events/:slug/registrations` |
| FR-EVT-005 | FR-EVT-005 | `event_participants` | `POST /events/:id/participants/:pid/status` |
| FR-EVT-006 | FR-EVT-006 | `event_participants`, `notifications` | job internal |
