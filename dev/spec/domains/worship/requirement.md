# Worship — Requirement

Kategori ibadah, jadwal, petugas, revisi, rekap kehadiran, dan laporan ibadah.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/worship` · **Terakhir diperbarui:** 2026-11-26

## 1. Ringkasan

Domain ini mengelola jadwal ibadah jemaat: kategori, jadwal per tanggal, petugas yang melayani, riwayat revisi, rekap kehadiran, dan laporan.

Batas domain:

- Petugas ibadah boleh berasal dari anggota jemaat atau dari luar jemaat. Identitas petugas harus dari satu sumber saja (FR-WOR-003).
- Kehadiran dicatat sebagai angka rekap, bukan daftar hadir per orang. Pencatatan per orang tidak termasuk MVP.
- Jadwal yang dipublikasikan tampil di website publik. Rekap kehadiran tidak pernah tampil publik.
- Notifikasi perubahan jadwal dikirim lewat domain `notifications`; domain ini hanya memicu event.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat jadwal, petugas, rekap | `worship.read` | admin_gereja, pendeta, ketua_majelis, wakil_ketua_majelis, anggota_majelis, sekretaris, diaken, pelayan_duka |
| Mengelola kategori, jadwal, petugas | `worship.manage` | admin_gereja, pendeta |
| Mencatat dan mengubah rekap kehadiran | `worship.attendance.record` | admin_gereja, pendeta, sekretaris |
| Publikasi jadwal | `worship.publish` | admin_gereja, pendeta |
| Export laporan | `worship.read` + `reporting.export` | admin_gereja, pendeta, ketua_majelis, sekretaris, bendahara_umum, bendahara_komisi |

Catatan: `reporting.export` sudah mencakup `pendeta` agar laporan ibadah dapat diekspor. Sekretaris boleh mencatat kehadiran tetapi tidak boleh membuat atau merevisi jadwal.

## 3. Functional requirements

### FR-WOR-001 — Worship Category

**Aktor:** admin_gereja, pendeta · **Permission:** `worship.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/worship/categories`.
2. Sistem menampilkan daftar kategori: kode, nama, hari default, jam default, jumlah jadwal, status.
3. Pelaku menambah atau mengubah kategori, atau menonaktifkannya.
4. Sistem mencatat `WORSHIP_CATEGORY_CREATED`, `WORSHIP_CATEGORY_UPDATED`, `WORSHIP_CATEGORY_DEACTIVATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode duplikat | HTTP 409 `WOR_CATEGORY_CODE_DUPLICATE` |
| Kode diubah setelah dipakai jadwal | HTTP 422 `WOR_CATEGORY_CODE_IMMUTABLE` |
| Menonaktifkan kategori yang punya jadwal `DRAFT` atau `PUBLISHED` ke depan | HTTP 409 `WOR_CATEGORY_IN_USE` |
| Menghapus kategori | Tidak tersedia |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 2–30, `^[A-Z][A-Z0-9_]{1,29}$`, unik | `Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.` / `Kode kategori sudah dipakai.` |
| `name` | string | ya | 2–100 | `Nama kategori wajib diisi.` |
| `defaultDay` | enum | tidak | `SENIN`..`MINGGU` | `Hari default tidak valid.` |
| `defaultTime` | time | tidak | `HH:MM`, 04:00–21:00 | `Jam default tidak valid.` |
| `description` | string | tidak | maks 255 | `Deskripsi maksimal 255 karakter.` |
| `sortOrder` | integer | tidak | 0–999 | `Urutan tampilan 0–999.` |

**Aturan:** kategori nonaktif tidak muncul saat membuat jadwal baru; jadwal lama tetap menyimpan kategori tersebut. Hari dan jam default hanya membantu pengisian form, bukan aturan.

**Acceptance criteria:**

- Given kategori `IBADAH_MINGGU` belum ada, When dibuat, Then kategori aktif tampil di form jadwal.
- Given kategori dipakai jadwal mendatang, When dinonaktifkan, Then 409.
- Given kategori hanya dipakai jadwal lampau, When dinonaktifkan, Then berhasil dan jadwal lampau tetap utuh.

---

### FR-WOR-002 — Worship Schedule

**Aktor:** admin_gereja, pendeta · **Permission:** `worship.manage`, `worship.publish` · **Priority:** Must

**Status jadwal:**

| Status | Arti | Transisi keluar |
| :--- | :--- | :--- |
| `DRAFT` | Belum tampil publik | ke `PUBLISHED`, `CANCELLED` |
| `PUBLISHED` | Tampil di website | ke `COMPLETED`, `CANCELLED`; tetap `PUBLISHED` saat direvisi |
| `COMPLETED` | Ibadah sudah berlangsung | terminal |
| `CANCELLED` | Ibadah dibatalkan | terminal |

**Alur utama (buat):**

1. Pelaku membuka `/cms/worship` dan memilih "Tambah Jadwal".
2. Pelaku mengisi kategori, tanggal, jam mulai, jam selesai, lokasi, tema, dan catatan.
3. Sistem memvalidasi dan menyimpan sebagai `DRAFT`.
4. Sistem mencatat `WORSHIP_SCHEDULE_CREATED`.

**Alur utama (publikasi):**

1. Pelaku membuka jadwal `DRAFT` dan memilih "Publikasikan".
2. Sistem memeriksa minimal satu petugas berperan `PENGKHOTBAH` sudah diisi.
3. Status menjadi `PUBLISHED`, `published_at` terisi.
4. Sistem mencatat `WORSHIP_SCHEDULE_PUBLISHED` dan memicu notifikasi jadwal baru.

**Alur utama (revisi jadwal `PUBLISHED`):**

1. Pelaku mengubah field jadwal.
2. Sistem mewajibkan alasan perubahan (10–200 karakter).
3. Sistem menyimpan snapshot sebelum dan sesudah ke `schedule_revisions`.
4. Sistem mencatat `WORSHIP_SCHEDULE_REVISED`.
5. Bila tanggal, jam, atau lokasi berubah, sistem memicu notifikasi perubahan jadwal.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Tanggal di luar rentang 2000-01-01 s.d. hari ini + 2 tahun | HTTP 422 `WOR_DATE_OUT_OF_RANGE` |
| Jam selesai ≤ jam mulai | HTTP 422 `WOR_TIME_INVALID` |
| Durasi < 30 menit atau > 6 jam | HTTP 422 `WOR_DURATION_INVALID` |
| Kategori nonaktif | HTTP 422 `WOR_CATEGORY_INACTIVE` |
| Jadwal ganda: kategori sama, tanggal sama, jam mulai sama | HTTP 409 `WOR_SCHEDULE_DUPLICATE` |
| Publikasi tanpa pengkhotbah | HTTP 422 `WOR_PREACHER_REQUIRED` |
| Revisi `PUBLISHED` tanpa alasan | HTTP 422 `WOR_REVISION_REASON_REQUIRED` |
| Mengubah jadwal `COMPLETED`/`CANCELLED` | HTTP 409 `WOR_SCHEDULE_LOCKED` |
| Membatalkan tanpa alasan | HTTP 422 `WOR_CANCEL_REASON_REQUIRED` |
| Menghapus jadwal | Tidak tersedia; gunakan `CANCELLED` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `categoryId` | uuid | ya | kategori aktif | `Kategori ibadah wajib dipilih.` / `Kategori ibadah tidak aktif.` |
| `serviceDate` | date | ya | 2000-01-01 s.d. hari ini + 2 tahun | `Tanggal ibadah di luar rentang yang diizinkan.` |
| `startTime` | time | ya | 04:00–21:00 | `Jam mulai tidak valid.` |
| `endTime` | time | ya | > `startTime` | `Jam selesai harus setelah jam mulai.` |
| `location` | string | ya | 2–150 | `Lokasi wajib diisi.` |
| `theme` | string | ya | 3–200 | `Tema wajib diisi (3–200 karakter).` |
| `notes` | string | tidak | maks 1000 | `Catatan maksimal 1000 karakter.` |
| `reason` | string | ya saat revisi `PUBLISHED` atau pembatalan | 10–200 | `Alasan wajib diisi, 10–200 karakter.` |

**Aturan bisnis:**

- Durasi wajar 30 menit–6 jam; di luar itu ditolak untuk mencegah salah input.
- Jadwal lampau boleh dibuat untuk pencatatan historis, tetapi langsung `COMPLETED` bila tanggalnya sebelum hari ini dan disimpan sebagai `DRAFT`? Tidak: jadwal lampau disimpan `DRAFT` sampai pelaku menandai `COMPLETED`. Data historis wajib lengkap petugas dan kehadiran.
- Perubahan jadwal `PUBLISHED` tidak mengubah status.
- Publikasi ulang tidak diperlukan setelah revisi; jadwal tetap tampil dengan data baru.
- Pembatalan jadwal `PUBLISHED` memicu notifikasi pembatalan.

**Audit event:** `WORSHIP_SCHEDULE_CREATED`, `WORSHIP_SCHEDULE_UPDATED`, `WORSHIP_SCHEDULE_PUBLISHED`, `WORSHIP_SCHEDULE_REVISED`, `WORSHIP_SCHEDULE_COMPLETED`, `WORSHIP_SCHEDULE_CANCELLED`.

**Acceptance criteria:**

- Given data valid, When jadwal dibuat, Then tersimpan `DRAFT` dan belum tampil publik.
- Given jadwal `DRAFT` tanpa pengkhotbah, When dipublikasikan, Then 422.
- Given jadwal `PUBLISHED` diubah jamnya dengan alasan, Then revisi tercatat dan notifikasi terkirim.
- Given jadwal `COMPLETED`, When diubah, Then 409.
- Given dua jadwal kategori dan waktu sama, When disimpan, Then 409.

---

### FR-WOR-003 — Worship Officers

**Aktor:** admin_gereja, pendeta · **Permission:** `worship.manage` · **Priority:** Must

**Peran petugas dan kapasitas per jadwal:**

| Peran | Kapasitas | Boleh eksternal |
| :--- | :--- | :--- |
| `PENGKHOTBAH` | 1 | ya |
| `LITURGI` | 1 | ya |
| `DOA` | 1 | ya |
| `PEMBACAAN_ALKITAB` | 1 | ya |
| `PUJIAN` | 20 | tidak wajib anggota |
| `MULTIMEDIA` | 2 | ya |
| `USHER` | 10 | ya |
| `LAINNYA` | 5 | ya |

**Alur utama:**

1. Pada detail jadwal, pelaku membuka tab "Petugas".
2. Pelaku memilih peran, lalu memilih anggota jemaat **atau** mengisi nama petugas eksternal.
3. Pelaku dapat mengisi keterangan tambahan (mis. asal jemaat untuk petugas tamu).
4. Sistem memvalidasi identitas tunggal, kapasitas peran, dan aturan satu tugas per anggota per jadwal.
5. Sistem menyimpan dan mencatat `WORSHIP_OFFICER_ADDED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| `memberId` dan `externalName` sama-sama diisi | HTTP 422 `WOR_OFFICER_IDENTITY_CONFLICT` |
| Keduanya kosong | HTTP 422 `WOR_OFFICER_IDENTITY_REQUIRED` |
| Anggota tidak `ACTIVE` | HTTP 422 `WOR_MEMBER_NOT_ACTIVE` |
| Anggota sudah punya tugas lain pada jadwal yang sama | HTTP 409 `WOR_OFFICER_DUPLICATE_MEMBER` (BR-011) |
| Peran sudah penuh | HTTP 409 `WOR_OFFICER_ROLE_FULL` |
| Petugas eksternal tanpa nama | HTTP 422 `WOR_OFFICER_NAME_REQUIRED` |
| Menghapus petugas dari jadwal `PUBLISHED` | Diizinkan dengan alasan; tercatat sebagai revisi |
| Menghapus petugas dari jadwal `COMPLETED` | HTTP 409 `WOR_SCHEDULE_LOCKED` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `role` | enum | ya | salah satu peran | `Peran petugas wajib dipilih.` |
| `memberId` | uuid | kondisional | wajib bila tidak ada `externalName`; anggota `ACTIVE` | `Pilih anggota atau isi nama petugas eksternal.` / `Anggota tidak aktif.` |
| `externalName` | string | kondisional | 2–100; wajib bila `memberId` kosong | `Nama petugas wajib diisi.` |
| `externalOrigin` | string | tidak | maks 100, hanya bila eksternal | `Asal petugas maksimal 100 karakter.` |
| `externalContact` | string | tidak | maks 50, hanya bila eksternal; tidak tampil publik | `Kontak petugas maksimal 50 karakter.` |
| `note` | string | tidak | maks 200 | `Keterangan maksimal 200 karakter.` |

**Aturan bisnis:**

- BR-011: satu anggota maksimal satu tugas pada satu jadwal. Petugas eksternal tanpa `memberId` tidak dapat dideteksi duplikatnya; sistem hanya memperingatkan bila nama identik dalam jadwal yang sama dan pelaku harus mengonfirmasi.
- Peran `PENGKHOTBAH` wajib ada sebelum jadwal dapat dipublikasikan.
- Perubahan petugas pada jadwal `PUBLISHED` menghasilkan revisi dengan alasan.
- `externalContact` bersifat Confidential dan tidak pernah dikirim ke API publik.

**Audit event:** `WORSHIP_OFFICER_ADDED`, `WORSHIP_OFFICER_UPDATED`, `WORSHIP_OFFICER_REMOVED`.

**Acceptance criteria:**

- Given anggota aktif dan belum bertugas, When ditambahkan sebagai Liturgi, Then tersimpan.
- Given anggota sudah bertugas sebagai Pujian, When ditambahkan sebagai Multimedia pada jadwal sama, Then 409.
- Given `memberId` dan `externalName` diisi, Then 422.
- Given peran Pengkhotbah sudah terisi, When menambah pengkhotbah kedua, Then 409.
- Given petugas eksternal, Then `memberId` null dan nama tampil publik tanpa kontak.

---

### FR-WOR-004 — Worship Schedule Revision

**Aktor:** admin_gereja, pendeta · **Permission:** `worship.manage` · **Priority:** Must

**Alur utama:**

1. Setiap perubahan pada jadwal `PUBLISHED` (field jadwal atau petugas) meminta alasan 10–200 karakter.
2. Sistem menyimpan `schedule_revisions` berisi `changed_fields`, snapshot `before`, snapshot `after`, alasan, dan pelaku.
3. Pelaku membuka tab "Riwayat Revisi" untuk melihat daftar revisi berurutan menurun.
4. Setiap baris menampilkan waktu, pelaku, field yang berubah, nilai sebelum → sesudah, dan alasan.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Revisi tanpa perubahan nilai | HTTP 422 `WOR_NO_CHANGES` |
| Revisi jadwal `DRAFT` | Tidak membuat baris revisi; hanya audit log biasa |
| Revisi jadwal `COMPLETED`/`CANCELLED` | HTTP 409 `WOR_SCHEDULE_LOCKED` |
| Melihat riwayat | Semua pembaca `worship.read` |

**Aturan bisnis:**

- `schedule_revisions` bersifat append-only. Tidak ada edit atau hapus.
- Snapshot disimpan sebagai JSONB dan tidak memuat `externalContact`.
- Revisi minimal memuat satu field berubah.
- Notifikasi hanya dipicu untuk perubahan `serviceDate`, `startTime`, `endTime`, `location`, atau `status` menjadi `CANCELLED`.

**Audit event:** `WORSHIP_SCHEDULE_REVISED` (dengan `revisionId`).

**Acceptance criteria:**

- Given jadwal `PUBLISHED`, When tema diubah dengan alasan, Then satu baris revisi bertambah.
- Given perubahan hanya spasi, Then dianggap tidak ada perubahan (422).
- Given revisi `DRAFT`, Then tidak ada baris `schedule_revisions`.
- Given jadwal `CANCELLED`, Then riwayat revisi tetap dapat dibaca.

---

### FR-WOR-005 — Worship Attendance Summary

**Aktor:** admin_gereja, pendeta, sekretaris · **Permission:** `worship.attendance.record` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka detail jadwal yang tanggalnya sudah lewat atau hari ini.
2. Pelaku memilih "Catat Kehadiran".
3. Pelaku mengisi jumlah anggota hadir dan jumlah tamu.
4. Sistem menghitung total, menyimpan rekap, dan mencatat `WORSHIP_ATTENDANCE_RECORDED`.
5. Sistem menandai jadwal `COMPLETED` bila belum.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Jadwal di masa depan (tanggal > hari ini) | HTTP 422 `WOR_ATTENDANCE_FUTURE` |
| Rekap sudah ada | HTTP 409 `WOR_ATTENDANCE_EXISTS`; gunakan endpoint ubah |
| Jumlah negatif atau bukan bilangan bulat | HTTP 422 `VALIDATION_ERROR` |
| Jumlah > 10.000 per kolom | HTTP 422 `WOR_ATTENDANCE_TOO_LARGE` |
| Mengubah rekap > 7 hari setelah dicatat | Wajib `reason` 10–200 karakter |
| Jadwal `CANCELLED` | HTTP 422 `WOR_ATTENDANCE_CANCELLED` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `memberCount` | integer | ya | 0–10.000 | `Jumlah anggota hadir harus 0–10.000.` |
| `guestCount` | integer | ya | 0–10.000 | `Jumlah tamu hadir harus 0–10.000.` |
| `notes` | string | tidak | maks 500 | `Catatan maksimal 500 karakter.` |
| `reason` | string | kondisional | wajib bila ubah > 7 hari | `Alasan wajib diisi untuk perubahan setelah 7 hari.` |

**Aturan bisnis:**

- Satu rekap per jadwal.
- `total_count` dihitung `member_count + guest_count` dan disimpan sebagai generated column.
- Rekap kehadiran bersifat Internal; tidak pernah tampil publik.
- `rumus` pelaporan: rata-rata kehadiran = total / jumlah jadwal berlangsung dalam filter.

**Audit event:** `WORSHIP_ATTENDANCE_RECORDED`, `WORSHIP_ATTENDANCE_UPDATED` — simpan nilai lama dan baru.

**Acceptance criteria:**

- Given jadwal kemarin, When rekap 120 anggota dan 15 tamu dicatat, Then total 135 dan jadwal `COMPLETED`.
- Given jadwal besok, Then 422.
- Given rekap sudah ada, When mencatat lagi, Then 409.
- Given rekap diubah setelah 10 hari tanpa alasan, Then 422.
- Given jadwal `CANCELLED`, Then rekap ditolak.

---

### FR-WOR-006 — Worship Reports

**Aktor:** pembaca dengan `worship.read` dan `reporting.export` · **Permission:** `worship.read` · **Priority:** Should

**Alur utama:**

1. Pelaku membuka `/cms/worship/reports`.
2. Pelaku memilih rentang tanggal (default 6 bulan terakhir), kategori, dan pengelompokan (`BULAN`, `KATEGORI`, `LOKASI`).
3. Sistem menampilkan ringkasan: jumlah jadwal, jumlah jadwal dibatalkan, total kehadiran, rata-rata kehadiran, jumlah jadwal tanpa rekap.
4. Pelaku menekan "Export CSV" atau "Export XLSX".
5. Sistem membuat berkas dan mencatat `REPORT_EXPORTED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Rentang > 5 tahun | HTTP 422 `WOR_REPORT_RANGE_TOO_LONG` |
| Tanggal akhir < tanggal mulai | HTTP 422 `VALIDATION_ERROR` |
| Export tanpa `reporting.export` | HTTP 403 |
| Data kosong | Tampilkan state kosong; export tetap menghasilkan berkas header saja |
| Export > 50.000 baris | HTTP 422 `REPORT_TOO_LARGE`; minta persempit filter |

**Aturan bisnis:**

- Laporan hanya memuat jadwal `PUBLISHED` dan `COMPLETED`; `DRAFT` tidak dihitung.
- `CANCELLED` dihitung terpisah, tidak masuk rata-rata kehadiran.
- Data kehadiran yang kosong dihitung sebagai 0 pada total, tetapi jumlah jadwal tanpa rekap dilaporkan terpisah.
- Export mengikuti permission dan dicatat di audit log.

**Acceptance criteria:**

- Given 20 jadwal `COMPLETED` dalam 6 bulan, When laporan dibuka, Then total kehadiran sama dengan jumlah seluruh rekap.
- Given filter kategori, Then hanya jadwal kategori tersebut dihitung.
- Given export, Then berkas memuat kolom tanggal, kategori, tema, lokasi, jumlah anggota, jumlah tamu, total.
- Given pengguna tanpa `reporting.export`, Then tombol export tidak tampil dan endpoint menolak 403.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `WOR_CATEGORY_NOT_FOUND` | 404 | Kategori ibadah tidak ditemukan. |
| `WOR_CATEGORY_CODE_DUPLICATE` | 409 | Kode kategori sudah dipakai. |
| `WOR_CATEGORY_CODE_IMMUTABLE` | 422 | Kode kategori tidak dapat diubah. |
| `WOR_CATEGORY_IN_USE` | 409 | Kategori masih dipakai jadwal mendatang. |
| `WOR_CATEGORY_INACTIVE` | 422 | Kategori ibadah tidak aktif. |
| `WOR_SCHEDULE_NOT_FOUND` | 404 | Jadwal ibadah tidak ditemukan. |
| `WOR_SCHEDULE_DUPLICATE` | 409 | Jadwal dengan kategori dan waktu yang sama sudah ada. |
| `WOR_SCHEDULE_LOCKED` | 409 | Jadwal yang sudah selesai atau dibatalkan tidak dapat diubah. |
| `WOR_DATE_OUT_OF_RANGE` | 422 | Tanggal ibadah di luar rentang yang diizinkan. |
| `WOR_TIME_INVALID` | 422 | Jam selesai harus setelah jam mulai. |
| `WOR_DURATION_INVALID` | 422 | Durasi ibadah harus 30 menit–6 jam. |
| `WOR_PREACHER_REQUIRED` | 422 | Pengkhotbah wajib diisi sebelum jadwal dipublikasikan. |
| `WOR_REVISION_REASON_REQUIRED` | 422 | Alasan revisi wajib diisi. |
| `WOR_CANCEL_REASON_REQUIRED` | 422 | Alasan pembatalan wajib diisi. |
| `WOR_NO_CHANGES` | 422 | Tidak ada perubahan untuk disimpan. |
| `WOR_OFFICER_IDENTITY_CONFLICT` | 422 | Pilih anggota atau isi nama eksternal, bukan keduanya. |
| `WOR_OFFICER_IDENTITY_REQUIRED` | 422 | Pilih anggota atau isi nama petugas eksternal. |
| `WOR_OFFICER_NAME_REQUIRED` | 422 | Nama petugas wajib diisi. |
| `WOR_OFFICER_DUPLICATE_MEMBER` | 409 | Anggota sudah bertugas pada jadwal ini. |
| `WOR_OFFICER_ROLE_FULL` | 409 | Peran ini sudah penuh. |
| `WOR_MEMBER_NOT_ACTIVE` | 422 | Anggota tidak aktif. |
| `WOR_ATTENDANCE_FUTURE` | 422 | Kehadiran belum dapat dicatat untuk jadwal mendatang. |
| `WOR_ATTENDANCE_EXISTS` | 409 | Rekap kehadiran untuk jadwal ini sudah ada. |
| `WOR_ATTENDANCE_CANCELLED` | 422 | Jadwal dibatalkan, kehadiran tidak dapat dicatat. |
| `WOR_ATTENDANCE_TOO_LARGE` | 422 | Jumlah kehadiran melebihi batas. |
| `WOR_REPORT_RANGE_TOO_LONG` | 422 | Rentang laporan maksimal 5 tahun. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-WOR-001 | FR-WOR-001 | `worship_categories` | `GET/POST/PATCH /worship/categories` |
| FR-WOR-002 | FR-WOR-002 | `worship_schedules` | `GET/POST/PATCH /worship/schedules`, `POST /worship/schedules/:id/publish` |
| FR-WOR-003 | FR-WOR-003 | `worship_officers` | `POST /worship/schedules/:id/officers` |
| FR-WOR-004 | FR-WOR-004 | `schedule_revisions` | `GET /worship/schedules/:id/revisions` |
| FR-WOR-005 | FR-WOR-005 | `worship_attendance_summaries` | `POST /worship/schedules/:id/attendance` |
| FR-WOR-006 | FR-WOR-006 | seluruh tabel domain | `GET /worship/reports`, `GET /worship/reports/export` |
