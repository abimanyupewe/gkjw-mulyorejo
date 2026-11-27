# Organization — Requirement

Struktur organisasi jemaat, periode kepengurusan, penugasan posisi, dan penugasan pendeta.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/organization` · **Terakhir diperbarui:** 2026-11-26

## 1. Ringkasan

Domain ini mencatat siapa menjabat apa dalam struktur organisasi jemaat pada periode tertentu, serta penugasan pendeta yang dikelola terpisah dari keanggotaan jemaat. Data historis dipertahankan; tidak ada penghapusan periode atau penugasan.

Batas domain:

- Posisi struktural bukan role CMS. Role menentukan permission; posisi hanya data organisasi. Satu orang boleh memegang posisi struktural tanpa punya akun CMS, dan sebaliknya.
- Data pribadi anggota dimiliki domain `members`. Domain ini hanya menyimpan `member_id` dan menampilkan nama/foto dari sana.
- Komisi dan jabatan di dalam komisi ada di domain `ministries`.
- Tampilan publik memakai data domain ini, tetapi konfigurasi tema dan navigasi ada di domain `website-config`.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat struktur, periode, penugasan | `organization.read` | admin_gereja, pendeta, ketua_majelis, wakil_ketua_majelis, anggota_majelis, sekretaris |
| Mengelola posisi | `organization.manage` | admin_gereja |
| Mengelola periode | `organization.manage` | admin_gereja |
| Menetapkan dan mengakhiri penugasan | `organization.manage` | admin_gereja |
| Mengelola penugasan pendeta | `organization.manage` | admin_gereja |
| Menentukan tampilan publik | `organization.publish` | admin_gereja |

Sekretaris dan majelis hanya membaca. Perubahan struktur adalah kewenangan Admin Gereja.

## 3. Functional requirements

### FR-ORG-001 — Position Management

**Aktor:** admin_gereja · **Permission:** `organization.manage`, `organization.read` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/organization/positions`.
2. Sistem menampilkan daftar posisi: kode, nama, tingkat, jumlah pemegang aktif, status, tampil publik.
3. Pelaku memilih \"Tambah Posisi\" atau mengubah posisi yang ada.
4. Pelaku mengisi kode, nama, deskripsi, tingkat, kapasitas pemegang, dan opsi tampil publik.
5. Sistem memvalidasi dan menyimpan.
6. Sistem mencatat `ORG_POSITION_CREATED` atau `ORG_POSITION_UPDATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode posisi duplikat | HTTP 409 `ORG_POSITION_CODE_DUPLICATE` |
| Kode diubah setelah posisi punya penugasan | HTTP 422 `ORG_POSITION_CODE_IMMUTABLE` |
| Menonaktifkan posisi yang masih punya penugasan aktif | HTTP 409 `ORG_POSITION_IN_USE`, sebutkan jumlah pemegang |
| Kapasitas dikurangi di bawah jumlah pemegang aktif | HTTP 422 `ORG_POSITION_CAPACITY_BELOW_USAGE` |
| Tingkat posisi tidak dikenal | HTTP 422 `VALIDATION_ERROR` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 2–30 karakter, `^[A-Z][A-Z0-9_]{1,29}$`, unik, immutable | `Kode posisi 2–30 karakter huruf kapital, angka, atau garis bawah.` / `Kode posisi sudah dipakai.` / `Kode posisi tidak dapat diubah setelah ada penugasan.` |
| `name` | string | ya | 2–100 karakter | `Nama posisi wajib diisi.` / `Nama posisi maksimal 100 karakter.` |
| `description` | string | tidak | maks 255 karakter | `Deskripsi maksimal 255 karakter.` |
| `level` | enum | ya | `MAJELIS`, `PENGURUS`, `PELAYANAN`, `LAINNYA` | `Tingkat posisi wajib dipilih.` |
| `maxHolders` | integer | ya | 1–20, default 1 | `Jumlah pemegang harus 1–20 orang.` |
| `isPublic` | boolean | ya | default false | — |
| `sortOrder` | integer | tidak | 0–999 | `Urutan tampilan 0–999.` |

**Aturan bisnis:**

- `maxHolders > 1` dipakai untuk posisi seperti \"Anggota Majelis\".
- Posisi nonaktif tidak dapat dipakai pada penugasan baru, tetapi tetap tampil pada riwayat.
- Posisi tidak pernah dihapus.
- Posisi dengan `isPublic = false` tidak tampil di website publik meskipun periodenya dipublikasikan.

**Audit event:** `ORG_POSITION_CREATED`, `ORG_POSITION_UPDATED` — code, name, maxHolders, isActive, isPublic.

**Acceptance criteria:**

- Given kode `KETUA_MAJELIS` belum ada, When posisi dibuat, Then posisi aktif dengan kapasitas default 1.
- Given posisi dipakai 3 penugasan aktif, When dinonaktifkan, Then ditolak 409.
- Given kode posisi punya penugasan, When kode diubah, Then ditolak 422.

---

### FR-ORG-002 — Period Management

**Aktor:** admin_gereja · **Permission:** `organization.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/organization/periods`.
2. Sistem menampilkan daftar periode: nama, tanggal mulai, tanggal akhir, status aktif, status publikasi, jumlah penugasan.
3. Pelaku membuat periode baru dengan nama, tanggal mulai, tanggal akhir.
4. Sistem memvalidasi tidak ada tumpang tindih dengan periode lain.
5. Pelaku dapat menandai satu periode sebagai aktif.
6. Sistem mencatat `ORG_PERIOD_CREATED`, `ORG_PERIOD_ACTIVATED`, atau `ORG_PERIOD_UPDATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Tanggal akhir ≤ tanggal mulai | HTTP 422 `ORG_PERIOD_DATE_INVALID` |
| Rentang melebihi 10 tahun | HTTP 422 `ORG_PERIOD_TOO_LONG` |
| Tumpang tindih dengan periode lain | HTTP 409 `ORG_PERIOD_OVERLAP` |
| Menandai aktif saat sudah ada periode aktif lain | Periode lama otomatis menjadi tidak aktif, dicatat `ORG_PERIOD_DEACTIVATED`, dengan konfirmasi pengguna |
| Mengubah tanggal periode yang sudah punya penugasan | Diizinkan hanya bila seluruh penugasan tetap berada di dalam rentang baru; selain itu `ORG_PERIOD_ASSIGNMENT_OUT_OF_RANGE` |
| Menghapus periode | Tidak tersedia. Tidak ada endpoint delete |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `name` | string | ya | 4–100 karakter, unik | `Nama periode wajib diisi (4–100 karakter).` / `Nama periode sudah dipakai.` |
| `startDate` | date | ya | `2000-01-01` ≤ tanggal | `Tanggal mulai tidak valid.` |
| `endDate` | date | ya | > `startDate`, ≤ `startDate` + 10 tahun | `Tanggal akhir harus setelah tanggal mulai.` / `Rentang periode maksimal 10 tahun.` |
| `isActive` | boolean | tidak | hanya satu periode aktif | `Sudah ada periode aktif. Nonaktifkan periode tersebut terlebih dahulu.` (peringatan, bukan blokir) |
| `isPublished` | boolean | tidak | hanya periode aktif yang dapat dipublikasikan | `Hanya periode aktif yang dapat dipublikasikan.` |

**Aturan bisnis:**

- Periode aktif adalah periode yang dipakai sebagai default pada form penugasan dan tampilan CMS.
- Publikasi struktur memakai periode aktif yang `is_published = true`; bila tidak ada, website menampilkan pesan \"Struktur organisasi belum tersedia.\"
- Periode yang sudah lewat tetap tersimpan dan dapat dilihat sebagai arsip.
- Periode tidak dapat dihapus meskipun tidak punya penugasan.

**Audit event:** `ORG_PERIOD_CREATED`, `ORG_PERIOD_UPDATED`, `ORG_PERIOD_ACTIVATED`, `ORG_PERIOD_DEACTIVATED`, `ORG_PERIOD_PUBLISHED`.

**Acceptance criteria:**

- Given periode 2020–2025 ada, When membuat periode 2024–2030, Then ditolak karena tumpang tindih.
- Given dua periode tidak tumpang tindih, When salah satu diaktifkan, Then hanya satu yang aktif.
- Given periode aktif dipublikasikan, When website dibuka, Then struktur periode tersebut tampil.

---

### FR-ORG-003 — Structural Assignment

**Aktor:** admin_gereja · **Permission:** `organization.manage` · **Priority:** Must

**Precondition:** periode aktif tersedia; posisi aktif tersedia; anggota berstatus `ACTIVE`.

**Alur utama:**

1. Pelaku membuka detail periode atau halaman penugasan.
2. Pelaku memilih posisi, anggota, tanggal mulai, nomor SK (opsional), dan catatan.
3. Sistem memeriksa: anggota belum punya posisi struktural aktif lain (BR-007), posisi belum penuh, tanggal berada di dalam periode.
4. Sistem menyimpan penugasan aktif.
5. Sistem mencatat `ORG_ASSIGNMENT_CREATED`.

**Mengakhiri penugasan:**

1. Pelaku memilih \"Akhiri Penugasan\".
2. Pelaku mengisi tanggal berakhir dan alasan.
3. Sistem mengisi `end_date`, menandai `is_active = false`, mencatat `ORG_ASSIGNMENT_ENDED`.
4. Data tetap tampil pada riwayat periode.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota sudah punya posisi struktural aktif | HTTP 409 `ORG_ASSIGNMENT_CONFLICT`, sebutkan posisi dan periode saat ini |
| Posisi sudah penuh | HTTP 409 `ORG_POSITION_FULL` |
| Tanggal mulai di luar periode | HTTP 422 `ORG_ASSIGNMENT_OUTSIDE_PERIOD` |
| Anggota tidak `ACTIVE` | HTTP 422 `ORG_MEMBER_NOT_ACTIVE` |
| Anggota `DECEASED`/`TRANSFERRED` | HTTP 422 `ORG_MEMBER_NOT_ACTIVE` |
| Tanggal berakhir sebelum mulai | HTTP 422 `ORG_ASSIGNMENT_DATE_INVALID` |
| Posisi nonaktif | HTTP 422 `ORG_POSITION_INACTIVE` |
| Anggota sudah punya penugasan aktif pada posisi yang sama | HTTP 409 `ORG_ASSIGNMENT_DUPLICATE` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `periodId` | uuid | ya | periode ada, boleh nonaktif untuk pencatatan historis | `Periode wajib dipilih.` |
| `positionId` | uuid | ya | posisi aktif, kapasitas tersedia | `Posisi wajib dipilih.` / `Posisi ini sudah penuh.` |
| `memberId` | uuid | ya | anggota `ACTIVE`, tanpa posisi struktural aktif | `Anggota wajib dipilih.` / `Anggota sudah menjabat posisi lain.` |
| `startDate` | date | ya | di dalam rentang periode, ≤ tanggal akhir periode | `Tanggal mulai harus di dalam periode.` |
| `endDate` | date | tidak | ≥ `startDate`, ≤ tanggal akhir periode | `Tanggal berakhir tidak boleh sebelum tanggal mulai.` |
| `decreeNumber` | string | tidak | maks 50 karakter | `Nomor SK maksimal 50 karakter.` |
| `notes` | string | tidak | maks 500 karakter | `Catatan maksimal 500 karakter.` |
| `reason` | string | ya saat mengakhiri | 10–200 karakter | `Alasan wajib diisi, 10–200 karakter.` |

**Aturan bisnis:** BR-007. Satu anggota hanya punya satu posisi struktural aktif secara global, lintas periode dan lintas posisi. Pengecualian: posisi dengan `max_holders > 1` tetap dihitung satu per anggota; anggota tidak boleh mengisi dua kursi.

**Audit event:** `ORG_ASSIGNMENT_CREATED`, `ORG_ASSIGNMENT_ENDED` — periodId, positionId, memberId, decreeNumber.

**Acceptance criteria:**

- Given anggota belum menjabat, When ditugaskan sebagai Ketua Majelis, Then penugasan aktif dibuat.
- Given anggota sudah menjabat Wakil Ketua, When ditugaskan sebagai Ketua, Then ditolak 409.
- Given posisi kapasitas 1 sudah terisi, When anggota kedua ditugaskan, Then ditolak 409.
- Given penugasan diakhiri, When struktur periode dibuka, Then anggota hilang dari daftar aktif dan muncul di riwayat.

---

### FR-ORG-004 — Public Organization Display

**Aktor:** admin_gereja (publish), publik (lihat) · **Permission:** `organization.publish` · **Priority:** Must

**Alur utama:**

1. Admin memastikan periode aktif sudah `is_published = true`.
2. Admin menandai posisi yang boleh tampil publik (`isPublic`).
3. Website publik memuat struktur dari periode aktif yang dipublikasikan.
4. Halaman menampilkan: foto (bila diizinkan), nama, posisi, urutan, dan periode.
5. Data di-cache dan diinvalidasi saat ada perubahan penugasan, posisi, atau periode.

**Aturan tampilan publik:**

| Data | Ditampilkan | Syarat |
| :--- | :--- | :--- |
| Nama anggota | ya | anggota `ACTIVE`, penugasan aktif |
| Foto | ya | `members.photo_url` tersedia dan admin memilih tampil |
| Posisi | ya | `positions.is_public = true` |
| Tingkat/level | tidak | — |
| Nomor SK | tidak | — |
| Catatan | tidak | — |
| Alamat/kontak | tidak | — |
| Periode | ya | nama periode |
| Penugasan historis | tidak | hanya periode aktif yang dipublikasikan |
| Penugasan pendeta | ya | nama dan jenis penugasan, tanpa data pribadi |

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Tidak ada periode aktif dipublikasikan | Tampilkan \"Struktur organisasi belum tersedia.\" |
| Periode dipublikasikan tetapi tidak ada penugasan | Tampilkan pesan kosong yang sama, bukan halaman error |
| Anggota penugasan berubah nonaktif | Penugasan tetap aktif secara data; tampilan publik menyembunyikan anggota nonaktif dan menampilkan peringatan di CMS |
| Foto gagal dimuat | Tampilkan inisial nama |

**Aturan bisnis:** struktur publik hanya baca. Tidak ada data pribadi selain nama dan foto. Nomor SK dan catatan internal tidak pernah dikirim ke klien publik.

**Audit event:** `ORG_PERIOD_PUBLISHED`, `ORG_PERIOD_UNPUBLISHED`.

**Acceptance criteria:**

- Given periode aktif dipublikasikan dan 5 posisi publik, When halaman publik dibuka, Then hanya posisi publik yang tampil, urut `sort_order`.
- Given periode tidak dipublikasikan, Then halaman publik menampilkan pesan kosong.
- Given respons publik, Then tidak ada field `nik`, `address`, `decreeNumber`, atau `notes`.

---

### FR-ORG-005 — Pastor Assignment

**Aktor:** admin_gereja · **Permission:** `organization.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/organization/pastors`.
2. Sistem menampilkan daftar penugasan pendeta: nama, jenis, mulai, berakhir, status.
3. Pelaku menambah penugasan: nama pendeta, jenis, tanggal mulai, tanggal akhir (opsional), nomor SK (opsional), catatan.
4. Pelaku dapat menautkan penugasan ke anggota jemaat (`memberId`) bila pendeta adalah anggota; tautan bersifat opsional (BR-010).
5. Sistem menyimpan dan mencatat `PASTOR_ASSIGNMENT_CREATED`.

**Jenis penugasan:** `PENDETA_JEMAAT`, `PENDETA_PEMBANTU`, `PENDETA_TAMU`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Nama pendeta kosong | HTTP 422 `PASTOR_NAME_REQUIRED` |
| Sudah ada `PENDETA_JEMAAT` aktif | HTTP 409 `ORG_PASTOR_ACTIVE_EXISTS`, tawarkan mengakhiri penugasan lama |
| `memberId` diisi tetapi anggota tidak `ACTIVE` | HTTP 422 `ORG_MEMBER_NOT_ACTIVE` |
| `memberId` diisi tetapi nama berbeda dari nama anggota | Diizinkan; nama penugasan tetap dipakai, tampilkan catatan bahwa nama berbeda |
| Tanggal akhir < tanggal mulai | HTTP 422 `ORG_PASTOR_DATE_INVALID` |
| Tanggal akhir di masa lalu saat membuat penugasan baru | Diizinkan untuk pencatatan historis, status langsung `INACTIVE` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `pastorName` | string | ya | 2–100 karakter, boleh memuat gelar | `Nama pendeta wajib diisi.` / `Nama pendeta maksimal 100 karakter.` |
| `type` | enum | ya | salah satu jenis | `Jenis penugasan wajib dipilih.` |
| `memberId` | uuid | tidak | anggota ada dan `ACTIVE` bila diisi | `Anggota tidak ditemukan.` / `Anggota tidak aktif.` |
| `startDate` | date | ya | ≥ `2000-01-01` | `Tanggal mulai tidak valid.` |
| `endDate` | date | tidak | ≥ `startDate` | `Tanggal berakhir tidak boleh sebelum tanggal mulai.` |
| `decreeNumber` | string | tidak | maks 50 karakter | `Nomor SK maksimal 50 karakter.` |
| `notes` | string | tidak | maks 500 karakter | `Catatan maksimal 500 karakter.` |

**Aturan bisnis:** BR-010. Penugasan pendeta tidak membuat akun CMS dan tidak mengubah status keanggotaan. Menautkan `memberId` tidak memberi permission apa pun.

**Audit event:** `PASTOR_ASSIGNMENT_CREATED`, `PASTOR_ASSIGNMENT_UPDATED`, `PASTOR_ASSIGNMENT_ENDED`.

**Acceptance criteria:**

- Given belum ada pendeta jemaat aktif, When penugasan `PENDETA_JEMAAT` dibuat, Then tersimpan aktif.
- Given sudah ada pendeta jemaat aktif, When membuat yang kedua, Then 409.
- Given pendeta bukan anggota jemaat, When penugasan dibuat tanpa `memberId`, Then berhasil.
- Given penugasan diakhiri, When daftar dibuka, Then muncul di riwayat dengan tanggal berakhir.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `ORG_PERIOD_NOT_FOUND` | 404 | Periode tidak ditemukan. |
| `ORG_PERIOD_OVERLAP` | 409 | Periode tumpang tindih dengan periode lain. |
| `ORG_PERIOD_DATE_INVALID` | 422 | Tanggal akhir harus setelah tanggal mulai. |
| `ORG_PERIOD_TOO_LONG` | 422 | Rentang periode maksimal 10 tahun. |
| `ORG_PERIOD_ASSIGNMENT_OUT_OF_RANGE` | 422 | Ada penugasan di luar rentang periode baru. |
| `ORG_PERIOD_NAME_DUPLICATE` | 409 | Nama periode sudah dipakai. |
| `ORG_POSITION_CODE_DUPLICATE` | 409 | Kode posisi sudah dipakai. |
| `ORG_POSITION_CODE_IMMUTABLE` | 422 | Kode posisi tidak dapat diubah setelah ada penugasan. |
| `ORG_POSITION_IN_USE` | 409 | Posisi masih dipakai pada penugasan aktif. |
| `ORG_POSITION_CAPACITY_BELOW_USAGE` | 422 | Kapasitas lebih kecil dari jumlah pemegang aktif. |
| `ORG_POSITION_INACTIVE` | 422 | Posisi tidak aktif. |
| `ORG_POSITION_FULL` | 409 | Posisi ini sudah penuh. |
| `ORG_ASSIGNMENT_CONFLICT` | 409 | Anggota sudah menjabat posisi struktural lain. |
| `ORG_ASSIGNMENT_OUTSIDE_PERIOD` | 422 | Tanggal penugasan harus di dalam periode. |
| `ORG_ASSIGNMENT_DUPLICATE` | 409 | Anggota sudah ditugaskan pada posisi ini. |
| `ORG_ASSIGNMENT_DATE_INVALID` | 422 | Tanggal berakhir tidak boleh sebelum tanggal mulai. |
| `ORG_MEMBER_NOT_ACTIVE` | 422 | Anggota tidak aktif. |
| `ORG_MEMBER_NOT_FOUND` | 404 | Data anggota tidak ditemukan. |
| `ORG_PASTOR_ACTIVE_EXISTS` | 409 | Sudah ada pendeta jemaat aktif. |
| `ORG_PASTOR_DATE_INVALID` | 422 | Tanggal berakhir tidak boleh sebelum tanggal mulai. |
| `PASTOR_NAME_REQUIRED` | 422 | Nama pendeta wajib diisi. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-ORG-001 | FR-ORG-001, FR-ORG-003 | `organization_positions` | `GET/POST/PATCH /organization/positions` |
| FR-ORG-002 | FR-ORG-002 | `organization_periods` | `GET/POST/PATCH /organization/periods` |
| FR-ORG-003 | FR-ORG-003 | `organization_assignments` | `POST /organization/assignments`, `POST /organization/assignments/:id/end` |
| FR-ORG-004 | FR-ORG-004 | `organization_periods`, `organization_positions`, `organization_assignments` | `POST /organization/periods/:id/publish` |
| FR-ORG-005 | FR-ORG-005 | `pastor_assignments` | `GET/POST/PATCH /organization/pastors` |
