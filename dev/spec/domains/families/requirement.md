# Families — Requirement

Domain data keluarga jemaat.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/families` · **Terakhir diperbarui:** 2026-11-26

## 1. Ringkasan

Domain ini mengelompokkan anggota ke dalam keluarga, menetapkan kepala keluarga, menyimpan alamat keluarga, dan mencatat riwayat keanggotaan keluarga. Satu anggota hanya boleh berada di satu keluarga aktif.

Batas domain:

- Data pribadi anggota dimiliki `members`. Domain ini hanya menyimpan `member_id` dan peran dalam keluarga.
- Alamat keluarga menjadi alamat default anggota yang tidak punya alamat sendiri.
- Status meninggal dan pindah berasal dari `members`; domain ini menutup keanggotaan sebagai reaksi.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat keluarga | `families.read` | admin_gereja, pendeta, ketua_majelis, wakil_ketua_majelis, anggota_majelis, sekretaris, diaken, pelayan_duka |
| Membuat keluarga | `families.create` | admin_gereja, sekretaris |
| Mengubah keluarga | `families.update` | admin_gereja, sekretaris |
| Menambah anggota | `families.member.assign` | admin_gereja, sekretaris |
| Mengeluarkan anggota | `families.member.remove` | admin_gereja, sekretaris |
| Export | `families.export` | admin_gereja, sekretaris |

## 3. Functional requirements

### FR-FAM-001 — Create Family

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.create` · **Priority:** Must

**Precondition:** pelaku punya `families.create`; minimal satu anggota `ACTIVE` belum punya keluarga aktif.

**Alur utama:**

1. Pelaku membuka `/cms/families/new`.
2. Pelaku mencari dan memilih kepala keluarga dari anggota aktif yang belum punya keluarga.
3. Sistem menampilkan nama anggota terpilih sebagai usulan nama keluarga: "Keluarga <nama>".
4. Pelaku dapat mengubah nama keluarga dan mengisi alamat keluarga.
5. Sistem memvalidasi dan membuat `family_number` dari sequence global.
6. Sistem menyimpan keluarga `ACTIVE` dan baris `family_members` peran `HEAD` untuk anggota terpilih.
7. Sistem mencatat `FAMILY_CREATED` dan `FAMILY_MEMBER_ADDED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota sudah punya keluarga aktif | HTTP 409 `FAM_MEMBER_ALREADY_ASSIGNED`, pesan "Anggota ini sudah terdaftar pada keluarga lain." |
| Anggota tidak `ACTIVE` | HTTP 422 `FAM_MEMBER_NOT_ACTIVE` |
| Nama keluarga kosong | Diisi otomatis dari nama kepala keluarga |
| Nama keluarga > 100 karakter | HTTP 422 `FAM_NAME_TOO_LONG` |
| Alamat tidak lengkap | HTTP 422 dengan pesan per field |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `headMemberId` | uuid | ya | anggota `ACTIVE`, belum punya keluarga aktif | `Kepala keluarga wajib dipilih.` / `Anggota ini sudah terdaftar pada keluarga lain.` |
| `name` | string | tidak | 2–100 karakter; default "Keluarga <nama kepala>" | `Nama keluarga maksimal 100 karakter.` |
| `addressStreet` | string | kondisional | maks 200; wajib bila field alamat lain diisi | `Alamat wajib diisi bila mengisi kota atau kode pos.` |
| `addressRt`, `addressRw` | string | tidak | 1–3 digit | `RT/RW harus 1–3 digit angka.` |
| `addressVillage`, `addressDistrict`, `addressCity`, `addressProvince` | string | kondisional | maks 100; kota dan provinsi wajib bila alamat diisi | `Kota/kabupaten wajib diisi.` / `Provinsi wajib diisi.` |
| `addressPostalCode` | string | tidak | 5 digit | `Kode pos harus 5 digit angka.` |
| `phone` | string | tidak | normalisasi `+62`, 9–15 digit | `Nomor telepon harus 9–15 digit, boleh diawali +62.` |

**Aturan bisnis:** BR-006 (satu keluarga aktif per anggota).

**Audit event:** `FAMILY_CREATED` — familyNumber, headMemberId, actorId.

**Acceptance criteria:**

- Given anggota aktif tanpa keluarga, When keluarga dibuat, Then `FAM-000001` terbentuk dan anggota menjadi `HEAD`.
- Given anggota sudah punya keluarga, When dipilih sebagai kepala, Then 409.
- Given nama keluarga dikosongkan, Then nama menjadi "Keluarga Budi Santoso".

---

### FR-FAM-002 — Assign Member to Family

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.member.assign` · **Priority:** Must

**Precondition:** keluarga `ACTIVE`; anggota `ACTIVE` dan belum punya keluarga aktif.

**Alur utama:**

1. Pada detail keluarga, pelaku memilih "Tambah Anggota".
2. Pelaku mencari anggota berdasarkan nama atau `member_number`.
3. Pencarian hanya menampilkan anggota tanpa keluarga aktif.
4. Pelaku memilih anggota dan peran: `SPOUSE`, `CHILD`, `OTHER`.
5. Pelaku mengisi tanggal bergabung (default hari ini).
6. Sistem menyimpan baris `family_members` dan mencatat `FAMILY_MEMBER_ADDED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota sudah punya keluarga aktif | 409 `FAM_MEMBER_ALREADY_ASSIGNED`, sebutkan nama keluarga saat ini |
| Anggota tidak aktif | 422 `FAM_MEMBER_NOT_ACTIVE` |
| Peran `HEAD` dipilih | 422 `FAM_HEAD_MUST_BE_UNIQUE`; gunakan FR-FAM-006 |
| Tanggal bergabung masa depan | 422 `FAM_JOIN_DATE_FUTURE` |
| Keluarga nonaktif | 422 `FAM_FAMILY_INACTIVE` |

**Validasi:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `memberId` | uuid, anggota ada, `ACTIVE`, tanpa keluarga aktif | `Anggota tidak ditemukan.` / `Anggota ini sudah terdaftar pada keluarga lain.` |
| `role` | `SPOUSE`, `CHILD`, `OTHER` | `Peran dalam keluarga tidak valid.` |
| `joinedAt` | tanggal, ≤ hari ini | `Tanggal bergabung tidak boleh melebihi hari ini.` |

**Audit event:** `FAMILY_MEMBER_ADDED` — familyId, memberId, role.

**Acceptance criteria:**

- Given anggota tanpa keluarga, When ditambahkan sebagai `CHILD`, Then baris aktif terbentuk.
- Given anggota sudah di keluarga lain, Then 409 dan tidak ada perubahan.
- Given pencarian anggota, Then anggota yang sudah punya keluarga tidak muncul.

---

### FR-FAM-003 — Remove Member from Family

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.member.remove` · **Priority:** Must

**Precondition:** baris `family_members` aktif ada.

**Alur utama:**

1. Pelaku memilih "Keluarkan" pada anggota keluarga.
2. Pelaku mengisi tanggal keluar (≤ hari ini) dan alasan (10–200 karakter).
3. Sistem mengisi `left_at` pada baris aktif; baris tidak dihapus.
4. Sistem mencatat `FAMILY_MEMBER_REMOVED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota yang dikeluarkan adalah satu-satunya `HEAD` | 422 `FAM_HEAD_REMOVAL_BLOCKED`, pesan "Tetapkan kepala keluarga baru terlebih dahulu." |
| Tanggal keluar sebelum tanggal bergabung | 422 `FAM_LEAVE_BEFORE_JOIN` |
| Tanggal keluar masa depan | 422 `FAM_LEAVE_DATE_FUTURE` |
| Baris sudah tidak aktif | 409 `FAM_MEMBERSHIP_INACTIVE` |
| Keluarga nonaktif | 422 `FAM_FAMILY_INACTIVE` |

**Validasi:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `leftAt` | tanggal, ≥ `joined_at`, ≤ hari ini | `Tanggal keluar tidak boleh sebelum tanggal bergabung.` |
| `reason` | 10–200 karakter | `Alasan wajib diisi, 10–200 karakter.` |

**Aturan:** riwayat tidak dihapus. Setelah keluar, anggota dapat masuk keluarga lain.

**Audit event:** `FAMILY_MEMBER_REMOVED` — familyId, memberId, leftAt, reason.

**Acceptance criteria:**

- Given anggota bukan kepala, When dikeluarkan, Then `left_at` terisi dan anggota tanpa keluarga.
- Given kepala keluarga, When dikeluarkan tanpa pengganti, Then ditolak.
- Given anggota dikeluarkan, When menambah ke keluarga lain, Then berhasil.

---

### FR-FAM-004 — Family Address

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.update` · **Priority:** Must

**Aturan:**

1. Alamat keluarga terdiri atas jalan, RT, RW, kelurahan, kecamatan, kota, provinsi, kode pos.
2. Alamat keluarga menjadi alamat default anggota yang seluruh field alamatnya kosong.
3. Anggota dengan alamat sendiri tidak terpengaruh perubahan alamat keluarga.
4. Perubahan alamat keluarga tidak mengubah data alamat anggota.
5. Bila alamat diisi sebagian, validasi sama dengan FR-FAM-001.

**Audit event:** `FAMILY_UPDATED` — field alamat yang berubah, nilai sebelum dan sesudah.

**Acceptance criteria:**

- Given anggota tanpa alamat, When alamat keluarga diubah, Then detail anggota menampilkan alamat keluarga terbaru.
- Given anggota punya alamat sendiri, When alamat keluarga diubah, Then alamat anggota tetap.

---

### FR-FAM-005 — List, Search, and Detail Family

**Aktor:** pembaca · **Permission:** `families.read` · **Priority:** Must

**Alur utama:**

1. `/cms/families` menampilkan daftar keluarga: nomor, nama, kepala keluarga, jumlah anggota aktif, kota, status.
2. Pencarian berdasarkan nama keluarga, nomor keluarga, atau nama kepala keluarga.
3. Filter: status, kota, jumlah anggota minimum.
4. Detail keluarga menampilkan data keluarga, alamat, daftar anggota aktif beserta peran dan tanggal bergabung, serta riwayat keanggotaan.

**Aturan:**

- Keluarga nonaktif tidak tampil secara default.
- Pencarian minimal 2 karakter.
- Anggota `DECEASED` dan yang sudah keluar tampil di tab riwayat, bukan di daftar anggota aktif.

**Validasi:** `search` maks 100; `sort` allowlist `name`, `familyNumber`, `createdAt`; `limit` 1–100.

**Acceptance criteria:**

- Given 45 keluarga, When membuka daftar, Then 20 keluarga pertama muncul.
- Given pencarian nama kepala keluarga, Then keluarga yang sesuai muncul.
- Given anggota keluar, Then tidak muncul di anggota aktif, muncul di riwayat.

---

### FR-FAM-006 — Change Head of Family

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.update` · **Priority:** Must

**Alur utama:**

1. Pelaku memilih "Ubah Kepala Keluarga".
2. Sistem menampilkan anggota aktif keluarga selain kepala saat ini.
3. Pelaku memilih anggota baru dan mengisi alasan.
4. Dalam satu transaksi: peran kepala lama menjadi `OTHER` (atau `SPOUSE` bila dipilih), peran anggota baru menjadi `HEAD`, dan `families.head_member_id` diperbarui.
5. Sistem mencatat `FAMILY_HEAD_CHANGED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota baru bukan anggota keluarga | 422 `FAM_HEAD_NOT_MEMBER` |
| Anggota baru tidak `ACTIVE` | 422 `FAM_MEMBER_NOT_ACTIVE` |
| Kepala baru sama dengan kepala lama | 422 `FAM_HEAD_UNCHANGED` |
| Alasan kosong | 422 `FAM_REASON_REQUIRED` |

**Aturan:** hanya satu baris `HEAD` aktif per keluarga, ditegakkan unique partial index.

**Audit event:** `FAMILY_HEAD_CHANGED` — head sebelum, head sesudah, alasan.

**Acceptance criteria:**

- Given keluarga punya 3 anggota, When kepala diganti, Then tepat satu `HEAD` aktif dan `head_member_id` sesuai.
- Given anggota dari keluarga lain, When dipilih, Then ditolak.

---

### FR-FAM-007 — Family Status

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.update` · **Priority:** Should

**Aturan transisi:**

| Dari | Ke | Syarat |
| :--- | :--- | :--- |
| `ACTIVE` | `INACTIVE` | tidak ada anggota aktif; alasan wajib |
| `INACTIVE` | `ACTIVE` | memiliki minimal satu anggota aktif |

**Aturan:**

1. Keluarga tidak pernah dihapus.
2. Menonaktifkan keluarga tidak mengubah data anggota.
3. Anggota yang keluar terakhir harus dikeluarkan lebih dulu; sistem menolak bila masih ada anggota aktif.
4. Keluarga nonaktif tidak muncul di pilihan saat menambah anggota ke keluarga.

**Audit event:** `FAMILY_DEACTIVATED`, `FAMILY_ACTIVATED`.

**Acceptance criteria:**

- Given keluarga dengan 2 anggota aktif, When dinonaktifkan, Then ditolak `FAM_FAMILY_HAS_ACTIVE_MEMBERS`.
- Given semua anggota sudah keluar, When dinonaktifkan, Then status `INACTIVE`.

---

### FR-FAM-008 — Export Families

**Aktor:** sekretaris, admin_gereja · **Permission:** `families.export` · **Priority:** Should

**Aturan:**

- Format PDF, XLSX, CSV.
- Filter mengikuti daftar keluarga.
- Kolom: Nomor Keluarga, Nama Keluarga, Kepala Keluarga, Jumlah Anggota, Alamat, Telepon.
- Tidak ada NIK.
- Maksimal 10.000 baris.
- Audit `FAMILY_EXPORTED`.

**Acceptance criteria:**

- Given 45 keluarga, When export CSV, Then 45 baris + header tanpa NIK.
- Given 10.001 baris, Then 422 `FAM_EXPORT_TOO_LARGE`.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `FAM_NOT_FOUND` | 404 | Data keluarga tidak ditemukan. |
| `FAM_MEMBER_ALREADY_ASSIGNED` | 409 | Anggota ini sudah terdaftar pada keluarga lain. |
| `FAM_MEMBER_NOT_ACTIVE` | 422 | Anggota tidak aktif dan tidak dapat ditambahkan ke keluarga. |
| `FAM_HEAD_MUST_BE_UNIQUE` | 422 | Keluarga hanya boleh memiliki satu kepala keluarga. |
| `FAM_HEAD_REMOVAL_BLOCKED` | 422 | Tetapkan kepala keluarga baru terlebih dahulu. |
| `FAM_HEAD_NOT_MEMBER` | 422 | Kepala keluarga harus anggota keluarga ini. |
| `FAM_HEAD_UNCHANGED` | 422 | Anggota tersebut sudah menjadi kepala keluarga. |
| `FAM_JOIN_DATE_FUTURE` | 422 | Tanggal bergabung tidak boleh melebihi hari ini. |
| `FAM_LEAVE_DATE_FUTURE` | 422 | Tanggal keluar tidak boleh melebihi hari ini. |
| `FAM_LEAVE_BEFORE_JOIN` | 422 | Tanggal keluar tidak boleh sebelum tanggal bergabung. |
| `FAM_MEMBERSHIP_INACTIVE` | 409 | Keanggotaan keluarga ini sudah tidak aktif. |
| `FAM_FAMILY_INACTIVE` | 422 | Keluarga tidak aktif. |
| `FAM_FAMILY_HAS_ACTIVE_MEMBERS` | 422 | Keluarga masih memiliki anggota aktif. |
| `FAM_NAME_TOO_LONG` | 422 | Nama keluarga maksimal 100 karakter. |
| `FAM_NO_ACTIVE_MEMBER` | 422 | Keluarga belum memiliki anggota aktif. |
| `FAM_REASON_REQUIRED` | 422 | Alasan wajib diisi, 10–200 karakter. |
| `FAM_EXPORT_TOO_LARGE` | 422 | Data melebihi 10.000 baris. Persempit filter. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-FAM-001 | FR-FAM-001 | `families`, `family_members` | `POST /families` |
| FR-FAM-002 | FR-FAM-002 | `family_members` | `POST /families/:id/members` |
| FR-FAM-003 | FR-FAM-002 | `family_members` | `POST /families/:id/members/:memberId/remove` |
| FR-FAM-004 | FR-FAM-003 | `families` | `PATCH /families/:id` |
| FR-FAM-005 | FR-FAM-004 | `families`, `family_members` | `GET /families`, `GET /families/:id` |
| FR-FAM-006 | baru | `families`, `family_members` | `PATCH /families/:id/head` |
| FR-FAM-007 | baru | `families` | `POST /families/:id/deactivate`, `POST /families/:id/activate` |
| FR-FAM-008 | FR-FAM-004 (laporan) | `families` | `GET /families/export` |
