# Ministries — Requirement

Kategori pelayanan, data komisi, periode, keanggotaan, dan jabatan di dalam komisi.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/ministries` · **Terakhir diperbarui:** 2026-11-26

## 1. Ringkasan

Domain ini mengelola komisi dan kelompok pelayanan: kategori, identitas komisi, periode kepengurusan komisi, keanggotaan, serta jabatan di dalam komisi.

Batas domain:

- Jabatan komisi bukan posisi struktural majelis. BR-007 (satu posisi struktural aktif) tidak berlaku di sini; BR-009 menyatakan keanggotaan komisi tidak mengharuskan posisi struktural.
- Anggota boleh mengikuti beberapa komisi sekaligus (BR-008).
- Kas dan transaksi komisi ada di domain `finance`. Domain ini hanya menyediakan identitas komisi dan periode.
- Data pribadi anggota dimiliki domain `members`. Domain ini menyimpan `member_id` dan menampilkan nama dari sana.
- Komisi yang dinonaktifkan tidak dapat menerima transaksi baru, anggota baru, atau periode baru. Aturan penegakan di `finance` memakai status ini.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat komisi, anggota, jabatan | `ministries.read` | admin_gereja, pendeta, ketua_majelis, wakil_ketua_majelis, anggota_majelis, sekretaris, diaken |
| Mengelola kategori, komisi, periode, jabatan | `ministries.manage` | admin_gereja |
| Menambah dan mengeluarkan anggota komisi | `ministries.member.manage` | admin_gereja, sekretaris |

## 3. Functional requirements

### FR-MIN-001 — Ministry Category

**Aktor:** admin_gereja · **Permission:** `ministries.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/ministries/categories`.
2. Sistem menampilkan daftar kategori: kode, nama, jumlah komisi, status.
3. Pelaku menambah atau mengubah kategori, atau menonaktifkannya.
4. Sistem mencatat `MINISTRY_CATEGORY_CREATED`, `MINISTRY_CATEGORY_UPDATED`, `MINISTRY_CATEGORY_DEACTIVATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode duplikat | HTTP 409 `MIN_CATEGORY_CODE_DUPLICATE` |
| Kode diubah setelah dipakai komisi | HTTP 422 `MIN_CATEGORY_CODE_IMMUTABLE` |
| Menonaktifkan kategori yang masih punya komisi aktif | HTTP 409 `MIN_CATEGORY_IN_USE` |
| Menghapus kategori | Tidak tersedia |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 2–30, `^[A-Z][A-Z0-9_]{1,29}$`, unik | `Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.` / `Kode kategori sudah dipakai.` |
| `name` | string | ya | 2–100 | `Nama kategori wajib diisi.` / `Nama kategori maksimal 100 karakter.` |
| `description` | string | tidak | maks 255 | `Deskripsi maksimal 255 karakter.` |
| `sortOrder` | integer | tidak | 0–999 | `Urutan tampilan 0–999.` |

**Aturan:** kategori nonaktif tidak muncul saat membuat komisi baru; komisi lama tetap memakai kategori tersebut.

**Acceptance criteria:**

- Given kategori baru dibuat, When membuat komisi, Then kategori muncul di pilihan.
- Given kategori dipakai komisi aktif, When dinonaktifkan, Then ditolak.

---

### FR-MIN-002 — Ministry and Period Management

**Aktor:** admin_gereja · **Permission:** `ministries.manage` · **Priority:** Must

**Alur utama (komisi):**

1. Pelaku membuka `/cms/ministries` dan memilih \"Tambah Komisi\".
2. Pelaku mengisi kode, nama, kategori, deskripsi, tanggal berdiri, dan opsi tampil publik.
3. Sistem memvalidasi dan menyimpan komisi `ACTIVE`.
4. Sistem mencatat `MINISTRY_CREATED`.

**Alur utama (periode):**

1. Pada detail komisi, pelaku menambah periode: nama, tanggal mulai, tanggal akhir.
2. Sistem memvalidasi tidak ada tumpang tindih dalam komisi yang sama.
3. Pelaku menandai satu periode aktif per komisi.
4. Sistem mencatat `MINISTRY_PERIOD_CREATED` dan `MINISTRY_PERIOD_ACTIVATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode komisi duplikat | HTTP 409 `MIN_CODE_DUPLICATE` |
| Kode komisi diubah setelah ada anggota | HTTP 422 `MIN_CODE_IMMUTABLE` |
| Kategori nonaktif | HTTP 422 `MIN_CATEGORY_INACTIVE` |
| Tanggal berdiri masa depan | HTTP 422 `MIN_ESTABLISHED_DATE_FUTURE` |
| Periode tumpang tindih dalam komisi yang sama | HTTP 409 `MIN_PERIOD_OVERLAP` |
| Periode aktif kedua | Periode lama otomatis nonaktif setelah konfirmasi |
| Menonaktifkan komisi yang masih punya anggota aktif | HTTP 409 `MIN_HAS_ACTIVE_MEMBERS` |
| Menonaktifkan komisi yang masih punya periode aktif | HTTP 409 `MIN_HAS_ACTIVE_PERIOD` |
| Menghapus komisi | Tidak tersedia |

**Validasi komisi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 2–30, `^[A-Z][A-Z0-9_]{1,29}$`, unik, immutable setelah ada anggota | `Kode komisi 2–30 karakter huruf kapital, angka, atau garis bawah.` / `Kode komisi sudah dipakai.` / `Kode komisi tidak dapat diubah setelah ada anggota.` |
| `name` | string | ya | 2–100 | `Nama komisi wajib diisi.` |
| `categoryId` | uuid | ya | kategori aktif | `Kategori komisi wajib dipilih.` / `Kategori komisi tidak aktif.` |
| `description` | string | tidak | maks 500 | `Deskripsi maksimal 500 karakter.` |
| `establishedDate` | date | tidak | ≥ 1900-01-01, ≤ hari ini | `Tanggal berdiri tidak boleh melebihi hari ini.` |
| `isPublic` | boolean | tidak | default true | — |
| `sortOrder` | integer | tidak | 0–999 | `Urutan tampilan 0–999.` |

**Validasi periode:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `name` | string | ya | 4–100, unik dalam komisi | `Nama periode wajib diisi.` / `Nama periode sudah dipakai di komisi ini.` |
| `startDate` | date | ya | ≥ tanggal berdiri komisi bila ada | `Tanggal mulai tidak boleh sebelum tanggal berdirinya komisi.` |
| `endDate` | date | ya | > `startDate`, ≤ start + 10 tahun | `Tanggal akhir harus setelah tanggal mulai.` / `Rentang periode maksimal 10 tahun.` |

**Aturan bisnis:** komisi nonaktif tidak muncul di form transaksi keuangan baru dan tidak dapat menerima anggota baru. Periode aktif dipakai sebagai default saat menambah anggota dan jabatan.

**Audit event:** `MINISTRY_CREATED`, `MINISTRY_UPDATED`, `MINISTRY_DEACTIVATED`, `MINISTRY_PERIOD_CREATED`, `MINISTRY_PERIOD_ACTIVATED`.

**Acceptance criteria:**

- Given kode `MUSIK` belum ada, When komisi dibuat, Then komisi aktif dengan kategori yang dipilih.
- Given komisi punya 3 anggota aktif, When dinonaktifkan, Then ditolak.
- Given dua periode tidak tumpang tindih, When periode kedua diaktifkan, Then hanya satu aktif.
- Given komisi nonaktif, When membuka form transaksi komisi, Then komisi tidak muncul.

---

### FR-MIN-003 — Ministry Membership

**Aktor:** admin_gereja, sekretaris · **Permission:** `ministries.member.manage` · **Priority:** Must

**Precondition:** komisi `ACTIVE`; periode aktif tersedia; anggota `ACTIVE`.

**Alur utama (tambah):**

1. Pada detail komisi, pelaku memilih \"Tambah Anggota\".
2. Pelaku mencari anggota berdasarkan nama atau `member_number`.
3. Pelaku memilih periode, tanggal bergabung (default hari ini), dan catatan (opsional).
4. Sistem memvalidasi anggota belum menjadi anggota aktif komisi yang sama.
5. Sistem menyimpan keanggotaan aktif.
6. Sistem mencatat `MINISTRY_MEMBER_ADDED`.

**Alur utama (keluarkan):**

1. Pelaku memilih \"Keluarkan\" pada baris anggota.
2. Pelaku mengisi tanggal keluar dan alasan (10–200 karakter).
3. Sistem mengisi `left_at`, menandai tidak aktif, dan mencatat `MINISTRY_MEMBER_REMOVED`.
4. Bila anggota masih memegang jabatan aktif di komisi itu, sistem meminta jabatan diakhiri lebih dulu.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota sudah anggota aktif komisi yang sama | HTTP 409 `MIN_MEMBER_ALREADY_JOINED` |
| Anggota tidak `ACTIVE` | HTTP 422 `MIN_MEMBER_NOT_ACTIVE` |
| Anggota mengikuti komisi lain | Diizinkan (BR-008) |
| Tanggal bergabung di luar periode | HTTP 422 `MIN_JOIN_OUTSIDE_PERIOD` |
| Tanggal keluar sebelum bergabung | HTTP 422 `MIN_LEAVE_BEFORE_JOIN` |
| Anggota masih punya jabatan aktif | HTTP 409 `MIN_MEMBER_HAS_ACTIVE_POSITION` |
| Komisi nonaktif | HTTP 422 `MIN_MINISTRY_INACTIVE` |
| Periode nonaktif dipilih untuk anggota baru | HTTP 422 `MIN_PERIOD_INACTIVE` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `memberId` | uuid | ya | anggota `ACTIVE`, belum anggota aktif komisi | `Anggota wajib dipilih.` / `Anggota ini sudah menjadi anggota komisi.` |
| `periodId` | uuid | ya | periode aktif komisi | `Periode wajib dipilih.` / `Periode tidak aktif.` |
| `joinedAt` | date | ya | di dalam periode, ≤ hari ini | `Tanggal bergabung harus di dalam periode.` |
| `leftAt` | date | ya saat keluar | ≥ `joined_at`, ≤ hari ini | `Tanggal keluar tidak boleh sebelum tanggal bergabung.` |
| `reason` | string | ya saat keluar | 10–200 | `Alasan wajib diisi, 10–200 karakter.` |

**Aturan bisnis:** BR-008, BR-009. Keanggotaan komisi tidak memberi permission CMS dan tidak memengaruhi posisi struktural.

**Audit event:** `MINISTRY_MEMBER_ADDED`, `MINISTRY_MEMBER_REMOVED`.

**Acceptance criteria:**

- Given anggota belum di komisi, When ditambahkan, Then keanggotaan aktif terbentuk.
- Given anggota sudah di komisi yang sama, Then 409.
- Given anggota sudah di komisi lain, When ditambahkan ke komisi ini, Then berhasil.
- Given anggota masih menjabat, When dikeluarkan, Then ditolak sampai jabatan diakhiri.

---

### FR-MIN-004 — Ministry Position Assignment

**Aktor:** admin_gereja · **Permission:** `ministries.manage` · **Priority:** Must

**Alur utama:**

1. Pada detail komisi, pelaku membuka tab \"Jabatan\".
2. Pelaku menambah jabatan komisi: kode, nama, kapasitas pemegang, urutan tampilan.
3. Pelaku menetapkan anggota yang sudah menjadi anggota komisi pada periode yang sama ke jabatan tersebut.
4. Sistem memvalidasi kapasitas, keanggotaan, dan konflik jabatan.
5. Sistem mencatat `MINISTRY_POSITION_CREATED` dan `MINISTRY_ASSIGNMENT_CREATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Jabatan penuh | HTTP 409 `MIN_POSITION_FULL` |
| Anggota bukan anggota komisi pada periode itu | HTTP 422 `MIN_ASSIGNMENT_NOT_MEMBER` |
| Anggota sudah memegang jabatan aktif lain di komisi yang sama | HTTP 409 `MIN_ASSIGNMENT_CONFLICT` |
| Jabatan milik komisi lain | HTTP 422 `MIN_POSITION_MISMATCH` |
| Tanggal penugasan di luar periode | HTTP 422 `MIN_ASSIGNMENT_OUTSIDE_PERIOD` |
| Menghapus jabatan yang punya penugasan | HTTP 409 `MIN_POSITION_IN_USE` |
| Mengakhiri jabatan | Diizinkan; isi tanggal berakhir + alasan |

**Validasi jabatan:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `code` | 2–30, `^[A-Z][A-Z0-9_]{1,29}$`, unik dalam komisi | `Kode jabatan sudah dipakai di komisi ini.` |
| `name` | 2–100 | `Nama jabatan wajib diisi.` |
| `maxHolders` | 1–20 | `Jumlah pemegang harus 1–20 orang.` |

**Validasi penugasan:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `membershipId` | keanggotaan aktif, periode sama | `Anggota bukan anggota aktif komisi pada periode ini.` |
| `positionId` | jabatan aktif milik komisi yang sama | `Jabatan tidak sesuai dengan komisi.` |
| `startDate` | di dalam periode, ≤ hari ini | `Tanggal mulai harus di dalam periode.` |
| `endDate` | ≥ start, ≤ akhir periode | `Tanggal berakhir tidak boleh sebelum tanggal mulai.` |

**Aturan bisnis:**

- Satu anggota maksimal satu jabatan aktif per komisi. Boleh memegang jabatan di komisi berbeda.
- Kapasitas jabatan berlaku per periode.
- Jabatan komisi tidak memicu permission atau akses data tambahan.

**Audit event:** `MINISTRY_POSITION_CREATED`, `MINISTRY_ASSIGNMENT_CREATED`, `MINISTRY_ASSIGNMENT_ENDED`.

**Acceptance criteria:**

- Given anggota komisi, When dijadikan Ketua Komisi, Then penugasan aktif.
- Given jabatan kapasitas 1 terisi, When anggota kedua ditugaskan, Then 409.
- Given anggota bukan anggota komisi, Then 422.
- Given penugasan diakhiri, Then jabatan kosong dan riwayat tersimpan.

---

### FR-MIN-005 — Ministry List, Detail, and Public Display

**Aktor:** pembaca internal dan publik · **Permission:** `ministries.read` untuk CMS · **Priority:** Must

**Alur utama:**

1. `/cms/ministries` menampilkan daftar komisi: kode, nama, kategori, jumlah anggota aktif, status.
2. Pencarian berdasarkan nama atau kode; filter kategori dan status.
3. Detail komisi menampilkan: data komisi, periode, anggota aktif per periode, jabatan, dan riwayat.
4. Website publik menampilkan komisi dengan `is_public = true` dan `status = ACTIVE`: nama, deskripsi, kategori, jumlah anggota, dan daftar jabatan publik.

**Aturan tampilan publik:**

| Data | Ditampilkan | Syarat |
| :--- | :--- | :--- |
| Nama dan deskripsi komisi | ya | `is_public`, `ACTIVE` |
| Kategori | ya | — |
| Jumlah anggota aktif | ya | angka saja |
| Nama pemegang jabatan | ya | penugasan aktif pada periode aktif |
| Nama seluruh anggota | tidak | hanya pemegang jabatan |
| Kontak, alamat, NIK | tidak | — |
| Periode internal yang tidak aktif | tidak | — |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Komisi nonaktif | Tidak tampil di publik; tetap tampil di CMS dengan filter status |
| Komisi publik tanpa anggota | Tampil dengan \"Belum ada anggota\" |
| Tidak ada komisi publik | Halaman publik menampilkan pesan kosong, bukan error |

**Validasi query:** `search` 2–100; `sort` allowlist `name`, `code`, `sortOrder`, `createdAt`; `limit` 1–100.

**Audit event:** tidak ada untuk pembacaan.

**Acceptance criteria:**

- Given 6 komisi, 2 nonaktif, When membuka CMS, Then default menampilkan 4 komisi aktif.
- Given komisi nonpublik, When membuka website, Then komisi tersebut tidak tampil.
- Given detail komisi, Then hanya jabatan periode aktif yang tampil sebagai jabatan saat ini.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `MIN_NOT_FOUND` | 404 | Data komisi tidak ditemukan. |
| `MIN_CATEGORY_CODE_DUPLICATE` | 409 | Kode kategori sudah dipakai. |
| `MIN_CATEGORY_CODE_IMMUTABLE` | 422 | Kode kategori tidak dapat diubah. |
| `MIN_CATEGORY_IN_USE` | 409 | Kategori masih dipakai komisi aktif. |
| `MIN_CATEGORY_INACTIVE` | 422 | Kategori komisi tidak aktif. |
| `MIN_CODE_DUPLICATE` | 409 | Kode komisi sudah dipakai. |
| `MIN_CODE_IMMUTABLE` | 422 | Kode komisi tidak dapat diubah setelah ada anggota. |
| `MIN_ESTABLISHED_DATE_FUTURE` | 422 | Tanggal berdiri tidak boleh melebihi hari ini. |
| `MIN_PERIOD_OVERLAP` | 409 | Periode tumpang tindih dengan periode lain di komisi ini. |
| `MIN_PERIOD_INACTIVE` | 422 | Periode tidak aktif. |
| `MIN_HAS_ACTIVE_MEMBERS` | 409 | Komisi masih memiliki anggota aktif. |
| `MIN_HAS_ACTIVE_PERIOD` | 409 | Komisi masih memiliki periode aktif. |
| `MIN_MINISTRY_INACTIVE` | 422 | Komisi tidak aktif. |
| `MIN_MEMBER_ALREADY_JOINED` | 409 | Anggota ini sudah menjadi anggota komisi. |
| `MIN_MEMBER_NOT_ACTIVE` | 422 | Anggota tidak aktif. |
| `MIN_MEMBER_HAS_ACTIVE_POSITION` | 409 | Anggota masih memegang jabatan aktif di komisi ini. |
| `MIN_JOIN_OUTSIDE_PERIOD` | 422 | Tanggal bergabung harus di dalam periode. |
| `MIN_LEAVE_BEFORE_JOIN` | 422 | Tanggal keluar tidak boleh sebelum tanggal bergabung. |
| `MIN_POSITION_FULL` | 409 | Jabatan ini sudah penuh. |
| `MIN_POSITION_IN_USE` | 409 | Jabatan masih dipakai. |
| `MIN_POSITION_MISMATCH` | 422 | Jabatan tidak sesuai dengan komisi. |
| `MIN_ASSIGNMENT_NOT_MEMBER` | 422 | Anggota bukan anggota aktif komisi pada periode ini. |
| `MIN_ASSIGNMENT_CONFLICT` | 409 | Anggota sudah memegang jabatan lain di komisi ini. |
| `MIN_ASSIGNMENT_OUTSIDE_PERIOD` | 422 | Tanggal penugasan harus di dalam periode. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-MIN-001 | FR-MIN-001 | `ministry_categories` | `GET/POST/PATCH /ministries/categories` |
| FR-MIN-002 | FR-MIN-002 | `ministries`, `ministry_periods` | `GET/POST/PATCH /ministries`, `POST /ministries/:id/periods` |
| FR-MIN-003 | FR-MIN-003 | `ministry_memberships` | `POST /ministries/:id/members`, `POST /ministries/:id/members/:membershipId/remove` |
| FR-MIN-004 | FR-MIN-004 | `ministry_positions`, `ministry_assignments` | `POST /ministries/:id/positions`, `POST /ministries/:id/assignments` |
| FR-MIN-005 | — (pendukung FR-ORG-004) | seluruh tabel domain | `GET /ministries`, `GET /public/ministries` |
