# Members — Requirement

Domain data anggota jemaat.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/members` · **Terakhir diperbarui:** 2026-11-26

## 1. Ringkasan

Domain ini mengelola identitas anggota jemaat: data pribadi, kategori keanggotaan, status, foto, kontak, riwayat status, dan perpindahan jemaat. Data anggota tidak pernah dihapus permanen.

Batas domain:

- Hubungan keluarga ada di domain `families`. Domain ini hanya menyimpan `member_id` yang dipakai keluarga.
- Kematian dikonfirmasi lewat domain `administration` (`death_confirmations`). Domain ini memicu dan membaca hasilnya.
- Kehadiran ibadah tidak menyimpan presensi per anggota; hanya rekap (domain `worship`).
- Akun CMS bukan anggota jemaat. Tidak ada relasi wajib antara `users` dan `members`.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat daftar dan detail | `members.read` | admin_gereja, pendeta, ketua_majelis, wakil_ketua_majelis, anggota_majelis, sekretaris, diaken, pelayan_duka |
| Menambah anggota | `members.create` | admin_gereja, sekretaris |
| Mengubah anggota | `members.update` | admin_gereja, sekretaris |
| Mengubah status | `members.status.change` | admin_gereja, sekretaris |
| Konfirmasi meninggal | `members.status.deceased.confirm` | admin_gereja, sekretaris, pelayan_duka |
| Melihat NIK | `members.nik.read` | admin_gereja, sekretaris |
| Export | `members.export` | admin_gereja, sekretaris |
| Upload foto | `members.photo.upload` | admin_gereja, sekretaris |

## 3. Functional requirements

### FR-MBR-001 — Create Member

**Aktor:** sekretaris, admin_gereja · **Permission:** `members.create` · **Priority:** Must

**Precondition:** pelaku punya `members.create`; kategori anggota aktif tersedia.

**Alur utama:**

1. Pelaku membuka `/cms/members/new`.
2. Pelaku mengisi data wajib: nama lengkap, jenis kelamin, kategori.
3. Pelaku dapat mengisi data opsional: tempat/tanggal lahir, NIK, kontak, alamat, foto, catatan.
4. Sistem memvalidasi field.
5. Sistem menjalankan pemeriksaan duplikat.
6. Bila tidak ada duplikat atau pelaku mengonfirmasi, sistem membuat `member_number` dari sequence global.
7. Sistem menyimpan anggota dengan status `ACTIVE` dan mencatat `MEMBER_CREATED`.
8. Sistem menampilkan detail anggota dengan toast "Anggota berhasil ditambahkan."

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Field wajib kosong atau format salah | HTTP 422 `VALIDATION_ERROR` dengan pesan per field |
| NIK sudah dipakai | HTTP 409 `MBR_NIK_DUPLICATE`, pesan "NIK sudah terdaftar pada anggota lain." |
| Duplikat nama + tanggal lahir | HTTP 409 `MBR_POSSIBLE_DUPLICATE`, sertakan maksimal 5 kandidat; simpan hanya bila `duplicateAcknowledged = true` |
| Foto gagal diunggah | Anggota tetap tersimpan tanpa foto, banner "Anggota tersimpan, tetapi foto gagal diunggah." |
| Kategori tidak aktif | HTTP 422 `MBR_CATEGORY_INACTIVE` |
| Pelaku tidak punya permission | HTTP 403 `FORBIDDEN` |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `fullName` | string | ya | 2–100 karakter; huruf, spasi, titik, koma, apostrof, tanda hubung; minimal 2 huruf; tanpa angka; spasi ganda dirapikan | `Nama lengkap wajib diisi.` / `Nama lengkap 2–100 karakter dan tidak boleh memuat angka.` |
| `gender` | enum | ya | `MALE` atau `FEMALE` | `Jenis kelamin wajib dipilih.` |
| `birthPlace` | string | tidak | maks 100 karakter, tanpa angka | `Tempat lahir maksimal 100 karakter dan tidak boleh memuat angka.` |
| `birthDate` | date | tidak | `1900-01-01` ≤ tanggal ≤ hari ini; usia ≤ 120 tahun | `Tanggal lahir tidak boleh melebihi hari ini.` / `Tanggal lahir tidak valid.` |
| `nik` | string | tidak | tepat 16 digit angka; unik | `NIK harus 16 digit angka.` / `NIK sudah terdaftar pada anggota lain.` |
| `categoryId` | uuid | ya | kategori ada dan `is_active = true` | `Kategori anggota wajib dipilih.` / `Kategori anggota tidak aktif.` |
| `phone` | string | tidak | normalisasi `+62`, 9–15 digit | `Nomor telepon harus 9–15 digit, boleh diawali +62.` |
| `email` | string | tidak | format email, maks 254, disimpan lowercase | `Format email tidak valid.` |
| `addressStreet` | string | kondisional | maks 200; wajib bila salah satu field alamat lain diisi | `Alamat wajib diisi bila mengisi kota atau kode pos.` |
| `addressRt` / `addressRw` | string | tidak | 1–3 digit | `RT/RW harus 1–3 digit angka.` |
| `addressVillage` | string | tidak | maks 100 | `Kelurahan/desa maksimal 100 karakter.` |
| `addressDistrict` | string | tidak | maks 100 | `Kecamatan maksimal 100 karakter.` |
| `addressCity` | string | kondisional | maks 100; wajib bila alamat diisi | `Kota/kabupaten wajib diisi.` |
| `addressProvince` | string | kondisional | maks 100; wajib bila alamat diisi | `Provinsi wajib diisi.` |
| `addressPostalCode` | string | tidak | 5 digit angka | `Kode pos harus 5 digit angka.` |
| `photo` | file | tidak | sesuai `upload-security.md`: jpg/jpeg/png/webp, maks 5 MB, 1:1, min 300×300 | `Foto maksimal 5 MB.` / `Foto harus berbentuk persegi (1:1).` |
| `notes` | string | tidak | maks 500 karakter | `Catatan maksimal 500 karakter.` |
| `duplicateAcknowledged` | boolean | tidak | default false | — |

**Aturan bisnis:**

- `member_number` dibuat sistem, format `MBR-` + 6 digit, sekuensial global, tidak pernah dipakai ulang (BR-014 semangat yang sama).
- Status saat dibuat selalu `ACTIVE`, tidak dapat dipilih pengguna.
- NIK bukan field wajib; ketiadaannya bukan alasan menolak pencatatan.
- Anggota otomatis dicatat di riwayat status dengan `from_status = null`, `to_status = ACTIVE`.

**Audit event:** `MEMBER_CREATED` — field yang dicatat: memberNumber, fullName, categoryId, status, actorId. NIK tidak dicatat nilainya, hanya `nik_present: true/false`.

**Acceptance criteria:**

- Given data wajib valid dan tidak ada duplikat, When disimpan, Then anggota `ACTIVE` dengan `MBR-000001` terbentuk.
- Given NIK 15 digit, When disimpan, Then ditolak dengan pesan 16 digit.
- Given nama dan tanggal lahir sama dengan anggota lain, When disimpan tanpa konfirmasi, Then HTTP 409 dengan kandidat.
- Given `duplicateAcknowledged = true`, When disimpan, Then anggota tetap dibuat dan audit mencatat `duplicate_acknowledged: true`.

---

### FR-MBR-002 — Update Member

**Aktor:** sekretaris, admin_gereja · **Permission:** `members.update` · **Priority:** Must

**Precondition:** anggota ada dan pelaku punya permission.

**Alur utama:**

1. Pelaku membuka detail anggota dan memilih "Ubah".
2. Form terisi data saat ini; NIK ditampilkan tersamar kecuali pelaku punya `members.nik.read`.
3. Pelaku mengubah field.
4. Sistem memvalidasi dan memeriksa duplikat NIK.
5. Sistem menyimpan perubahan dan mencatat `MEMBER_UPDATED` dengan nilai sebelum dan sesudah untuk field yang berubah.

**Aturan:**

- `member_number`, `status`, dan `created_at` tidak dapat diubah lewat endpoint ini.
- Perubahan status memakai FR-MBR-005.
- Perubahan NIK dicatat di audit sebagai `nik_changed: true` tanpa nilai.
- Perubahan nama dan tanggal lahir memicu pemeriksaan duplikat ulang.
- Perubahan tidak menimpa `updated_at` milik pengguna lain tanpa konfirmasi (optimistic locking, `STALE_DATA`).

**Validasi:** sama dengan FR-MBR-001, ditambah `expectedUpdatedAt` wajib.

**Audit event:** `MEMBER_UPDATED` — daftar field berubah, nilai sebelum dan sesudah (NIK disensor).

**Acceptance criteria:**

- Given dua pengguna membuka anggota yang sama, When pengguna kedua menyimpan setelah pengguna pertama, Then `STALE_DATA` dan data pengguna pertama tidak tertimpa.
- Given pelaku tanpa `members.nik.read`, When membuka form, Then NIK tampil `••••••••••••1234`.

---

### FR-MBR-003 — List and Search Members

**Aktor:** semua pembaca · **Permission:** `members.read` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/members`.
2. Sistem menampilkan 20 anggota pertama diurutkan nama.
3. Pelaku dapat mencari berdasarkan nama, `member_number`, atau NIK (NIK hanya bila punya permission).
4. Pelaku dapat memfilter status, kategori, jenis kelamin, rentang usia, dan keberadaan keluarga.
5. Pelaku dapat mengurutkan nama, `member_number`, tanggal lahir, atau `updated_at`.

**Aturan:**

- Pencarian minimal 2 karakter; di bawah itu diabaikan.
- Pencarian nama case-insensitive dan toleran diakritik.
- Pencarian NIK hanya cocok persis 16 digit dan hanya untuk pelaku dengan `members.nik.read`.
- Anggota `DECEASED` tidak ditampilkan secara default; tersedia lewat filter status.
- Hasil mengikuti data scope. Pada MVP semua pembaca memakai scope `all`.

**Validasi:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `search` | maks 100 karakter | `Kata kunci maksimal 100 karakter.` |
| `status` | salah satu enum status | `Status tidak valid.` |
| `sort` | allowlist: `fullName`, `memberNumber`, `birthDate`, `updatedAt` | `Pengurutan tidak didukung.` |
| `limit` | 1–100 | `Jumlah data per halaman maksimal 100.` |

**Audit event:** tidak ada untuk pembacaan daftar. Pencarian NIK tidak dicatat nilainya.

**Acceptance criteria:**

- Given 137 anggota, When membuka daftar, Then 20 tampil dan meta total 137.
- Given filter status `DECEASED`, Then hanya anggota meninggal tampil.
- Given pencarian `budi`, Then cocok dengan "Budi", "BUDI", dan "Budí".

---

### FR-MBR-004 — Duplicate Detection

**Aktor:** sistem · **Permission:** mengikuti aksi pemanggil · **Priority:** Must

**Aturan pencocokan:**

| Tingkat | Kondisi | Perilaku |
| :--- | :--- | :--- |
| Keras | NIK sama dan tidak null | Ditolak, `MBR_NIK_DUPLICATE` |
| Sedang | Nama ternormalisasi sama dan tanggal lahir sama | Ditolak sampai dikonfirmasi, `MBR_POSSIBLE_DUPLICATE` |
| Lunak | Nama ternormalisasi sama, tanggal lahir kosong atau berbeda | Tampilkan peringatan berisi kandidat, boleh lanjut |

Normalisasi nama: lowercase, hapus diakritik, hapus gelar (`pdt`, `pendeta`, `ir`, `dr`, `drs`, `hj`, `h`), hapus tanda baca, rapikan spasi.

Aturan tambahan:

- Kandidat maksimal 5, diurutkan skor kemiripan.
- Endpoint `POST /members/duplicate-check` dapat dipanggil sebelum simpan.
- Konfirmasi duplikat wajib menyertakan alasan minimal 20 karakter, disimpan di audit.
- Sistem tidak pernah menghapus atau menggabungkan data otomatis.

**Acceptance criteria:**

- Given dua anggota dengan NIK sama, When menyimpan yang kedua, Then ditolak.
- Given nama "Budi Santoso" dan tanggal lahir sama, When menyimpan, Then muncul 409 dengan kandidat dan tombol "Tetap simpan".
- Given pelaku mengonfirmasi tanpa alasan, Then ditolak `MBR_DUPLICATE_REASON_REQUIRED`.

---

### FR-MBR-005 — Change Member Status

**Aktor:** sekretaris, admin_gereja, pelayan_duka (khusus `DECEASED`) · **Permission:** `members.status.change`, `members.status.deceased.confirm` · **Priority:** Must

**Transisi yang diizinkan:**

| Dari | Ke | Syarat |
| :--- | :--- | :--- |
| `ACTIVE` | `INACTIVE` | alasan wajib |
| `ACTIVE` | `TRANSFERRED` | wajib ada catatan transfer keluar |
| `ACTIVE` | `DECEASED` | wajib konfirmasi kematian |
| `INACTIVE` | `ACTIVE` | alasan wajib |
| `TRANSFERRED` | `ACTIVE` | wajib ada catatan transfer masuk |
| `DECEASED` | — | terminal, tidak ada transisi |

**Alur utama (status biasa):**

1. Pelaku membuka detail anggota dan memilih "Ubah Status".
2. Pelaku memilih status tujuan yang diizinkan, mengisi tanggal efektif dan alasan (10–200 karakter).
3. Sistem memvalidasi transisi.
4. Sistem menyimpan status baru dan baris `member_status_histories`.
5. Sistem mencatat `MEMBER_STATUS_CHANGED`.

**Alur status `DECEASED`:**

1. Pelaku memilih "Catat Meninggal".
2. Pelaku mengisi tanggal meninggal (wajib, tidak boleh masa depan), tempat (opsional), penyebab (opsional), nomor dokumen (opsional), catatan.
3. Sistem membuat `death_confirmations` melalui domain `administration` dalam transaksi yang sama.
4. Sistem mengubah status anggota menjadi `DECEASED` dan menutup keanggotaan keluarga aktif.
5. Sistem mencatat `MEMBER_DECEASED` dan `DEATH_CONFIRMED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Transisi tidak diizinkan | HTTP 422 `MBR_STATUS_TRANSITION_INVALID` |
| Status `DECEASED` oleh pelaku tanpa permission konfirmasi | HTTP 403 `FORBIDDEN` |
| Tanggal efektif masa depan | HTTP 422 `MBR_EFFECTIVE_DATE_FUTURE` |
| Pelaku mencoba mengubah `DECEASED` | HTTP 422 `MBR_STATUS_TERMINAL` |
| Konfirmasi kematian sudah ada | HTTP 409 `MBR_DEATH_ALREADY_CONFIRMED` |

**Validasi:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `toStatus` | enum, hanya transisi yang diizinkan | `Perubahan status ini tidak diizinkan.` |
| `effectiveDate` | tanggal, ≤ hari ini | `Tanggal efektif tidak boleh melebihi hari ini.` |
| `reason` | 10–200 karakter | `Alasan wajib diisi, 10–200 karakter.` |
| `deathDate` | tanggal, ≤ hari ini | `Tanggal meninggal tidak boleh melebihi hari ini.` |

**Aturan bisnis:** BR-005, BR-015.

**Audit event:** `MEMBER_STATUS_CHANGED` (from, to, reason), `MEMBER_DECEASED`.

**Acceptance criteria:**

- Given anggota aktif, When status diubah ke `INACTIVE` dengan alasan, Then status berubah dan riwayat bertambah.
- Given anggota `DECEASED`, When mencoba ubah status, Then ditolak.
- Given pelayan_duka mencatat kematian, Then `death_confirmations` dan riwayat status dibuat dalam satu transaksi.

---

### FR-MBR-006 — Member Categories

**Aktor:** sekretaris, admin_gereja · **Permission:** `members.update` (MVP) · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/members/categories`.
2. Sistem menampilkan kategori: kode, nama, deskripsi, jumlah anggota, status aktif.
3. Pelaku dapat menambah, mengubah nama/deskripsi, dan menonaktifkan kategori.
4. Sistem mencatat `MEMBER_CATEGORY_CREATED`, `MEMBER_CATEGORY_UPDATED`, `MEMBER_CATEGORY_DEACTIVATED`.

**Aturan:**

- Kode kategori unik, `UPPER_SNAKE_CASE`, maks 30 karakter, immutable setelah dibuat.
- Kategori tidak dapat dihapus, hanya dinonaktifkan.
- Kategori nonaktif tidak muncul saat membuat anggota baru, tetapi tetap tampil pada anggota lama.
- Kategori bawaan: `BAPTIS`, `SIDI`, `BELUM_SIDI`. Dapat ditambah.

**Validasi:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `code` | 2–30 karakter, `^[A-Z][A-Z0-9_]{1,29}$`, unik | `Kode kategori 2–30 karakter huruf kapital, angka, atau garis bawah.` / `Kode kategori sudah dipakai.` |
| `name` | 2–100 karakter | `Nama kategori wajib diisi.` |
| `description` | maks 255 karakter | `Deskripsi maksimal 255 karakter.` |

**Acceptance criteria:**

- Given kategori baru dibuat, When membuat anggota, Then kategori muncul di pilihan.
- Given kategori dinonaktifkan, When membuat anggota, Then kategori tidak muncul, tetapi anggota lama tetap menampilkannya.

---

### FR-MBR-007 — Export Members

**Aktor:** sekretaris, admin_gereja · **Permission:** `members.export` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka daftar anggota, menerapkan filter, memilih "Export".
2. Dialog menampilkan jumlah baris, pilihan format (PDF, XLSX, CSV), dan checkbox "Sertakan NIK" yang hanya muncul bila pelaku punya `members.nik.read`.
3. Pelaku mengonfirmasi.
4. Sistem membuat file, mencatat `MEMBER_EXPORTED` (filter, format, jumlah baris, `nik_included`), dan menyediakan tautan unduhan berlaku 15 menit.

**Aturan:**

- NIK tidak disertakan secara default (FR-MBR-007).
- Kolom export: Member ID, Nama, Jenis Kelamin, Tempat Lahir, Tanggal Lahir, Kategori, Status, Alamat, Telepon, Email, Nama Keluarga, NIK (opsional).
- Maksimal 50.000 baris; di atas itu ditolak `MBR_EXPORT_TOO_LARGE`.
- File tidak disimpan permanen; dihapus setelah 24 jam.
- Export tanpa filter tetap dibatasi 50.000 baris dan menampilkan peringatan bila melebihi 5.000.

**Acceptance criteria:**

- Given 137 anggota, When export XLSX, Then file berisi 137 baris + header dan tidak ada kolom NIK.
- Given checkbox NIK dicentang, Then kolom NIK ada dan audit mencatat `nik_included: true`.
- Given pelaku tanpa `members.nik.read`, Then checkbox tidak muncul dan API menolak `includeNik`.

---

### FR-MBR-008 — Member Data Access and NIK Protection

**Aktor:** sistem · **Permission:** `members.read`, `members.nik.read` · **Priority:** Must

**Aturan:**

1. NIK selalu tersamar pada response: `••••••••••••` + 4 digit terakhir.
2. NIK lengkap hanya keluar lewat `POST /members/:id/nik/reveal`, butuh `members.nik.read`, dan dicatat `MEMBER_NIK_VIEWED`.
3. Reveal hanya mengembalikan NIK satu anggota, tidak pernah dalam daftar.
4. NIK tidak pernah masuk log, pesan error, atau audit nilai.
5. NIK tidak pernah dimasukkan ke respons publik.
6. Endpoint daftar tidak menerima `includeNik`. Hanya export yang punya opsi itu.
7. Setiap akses ke detail anggota oleh role tanpa `members.read` ditolak 403, bukan 404 berpura-pura (anggota bukan resource rahasia).

**Audit event:** `MEMBER_NIK_VIEWED` — actorId, memberId, IP, waktu.

**Acceptance criteria:**

- Given sekretaris membuka detail, When menekan "Tampilkan NIK", Then NIK muncul dan audit tercatat.
- Given pendeta membuka detail, Then NIK tampil tersamar dan tidak ada tombol reveal.
- Given respons daftar anggota, Then tidak ada NIK lengkap di payload mana pun.

---

### FR-MBR-009 — Member Photo

**Aktor:** sekretaris, admin_gereja · **Permission:** `members.photo.upload` · **Priority:** Should

**Alur utama:**

1. Pada detail anggota, pelaku memilih "Ubah foto".
2. Pelaku memilih file atau mengambil dari kamera (mobile).
3. Sistem menampilkan pratinjau persegi dan opsi crop 1:1.
4. Sistem memvalidasi file sesuai `upload-security.md`.
5. Sistem mengunggah ke storage privat, menyimpan `photo_url` dan `photo_public_id`.
6. Sistem mencatat `MEMBER_PHOTO_UPDATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| File > 5 MB | `UPLOAD_TOO_LARGE`, "Foto maksimal 5 MB." |
| Format tidak didukung | `UPLOAD_TYPE_NOT_ALLOWED`, "Format foto harus JPG, PNG, atau WebP." |
| Rasio bukan 1:1 setelah crop | `UPLOAD_IMAGE_ASPECT_INVALID` |
| Dimensi < 300×300 | `UPLOAD_IMAGE_DIMENSION_INVALID`, "Foto minimal 300×300 piksel." |
| Hapus foto | Diizinkan, `photo_url` menjadi null, catat `MEMBER_PHOTO_REMOVED` |

**Aturan:** foto anggota disimpan privat dan disajikan lewat signed URL (lihat `upload-security.md` §5). Metadata EXIF dihapus.

**Acceptance criteria:**

- Given file 6 MB, When upload, Then ditolak.
- Given gambar 16:9, When upload tanpa crop, Then ditolak; setelah crop 1:1 berhasil.
- Given foto dihapus, Then detail menampilkan placeholder inisial nama.

---

### FR-MBR-010 — Status History

**Aktor:** pembaca · **Permission:** `members.read` · **Priority:** Should

**Alur utama:**

1. Tab "Riwayat" pada detail anggota menampilkan seluruh perubahan status.
2. Kolom: tanggal efektif, status asal, status tujuan, alasan, pelaku, waktu pencatatan.
3. Riwayat diurutkan terbaru di atas.
4. Riwayat tidak dapat diubah atau dihapus.

**Aturan:** riwayat menampilkan `MEMBER_CREATED` sebagai entri pertama dengan status asal kosong.

**Acceptance criteria:**

- Given anggota berubah status 3 kali, Then riwayat berisi 4 entri termasuk pembuatan.
- Given riwayat dibuka, Then tidak ada tombol edit atau hapus.

---

### FR-MBR-011 — Church Transfer

**Aktor:** sekretaris, admin_gereja · **Permission:** `members.status.change` · **Priority:** Should

**Alur utama (keluar):**

1. Pelaku memilih "Transfer Keluar" pada anggota `ACTIVE`.
2. Pelaku mengisi gereja tujuan, tanggal transfer (≤ hari ini), nomor surat (opsional), catatan.
3. Sistem menyimpan `church_transfers` arah `OUT`, mengubah status anggota menjadi `TRANSFERRED`.
4. Sistem mencatat `MEMBER_TRANSFERRED_OUT`.

**Alur utama (masuk):**

1. Pelaku memilih "Transfer Masuk" pada anggota `TRANSFERRED`.
2. Pelaku mengisi gereja asal, tanggal transfer, nomor surat (opsional), catatan.
3. Sistem menyimpan arah `IN` dan mengubah status menjadi `ACTIVE`.
4. Sistem mencatat `MEMBER_TRANSFERRED_IN`.

**Validasi:**

| Field | Aturan | Pesan error |
| :--- | :--- | :--- |
| `churchName` | 2–150 karakter | `Nama gereja wajib diisi.` |
| `transferDate` | tanggal, ≤ hari ini | `Tanggal transfer tidak boleh melebihi hari ini.` |
| `letterNumber` | maks 50 karakter | `Nomor surat maksimal 50 karakter.` |
| `notes` | maks 500 karakter | `Catatan maksimal 500 karakter.` |

**Aturan:** transfer tidak menghapus identitas anggota. Transfer keluar pada anggota yang masih aktif di keluarga menutup keanggotaan keluarga (`left_at` diisi).

**Acceptance criteria:**

- Given transfer keluar disimpan, Then status `TRANSFERRED` dan satu baris `church_transfers` arah `OUT`.
- Given transfer masuk pada anggota `TRANSFERRED`, Then status kembali `ACTIVE`.
- Given anggota `DECEASED`, Then transfer ditolak.

---

### FR-MBR-012 — Death Confirmation Reference

**Aktor:** pelayan_duka, sekretaris, admin_gereja · **Permission:** `members.status.deceased.confirm` · **Priority:** Must

**Aturan:**

1. Status `DECEASED` hanya dapat diberikan bila ada baris `death_confirmations` dengan `member_id` yang sama.
2. Data konfirmasi: tanggal meninggal (wajib), tempat (opsional), penyebab (opsional), nomor dokumen (opsional), catatan (maks 500), pelaku, waktu.
3. Konfirmasi hanya dapat dibuat sekali per anggota. Koreksi data dilakukan lewat catatan tambahan, bukan mengubah baris.
4. Konfirmasi memicu notifikasi ke `admin_gereja` dan `sekretaris` (ADR-014: bukan notifikasi wajib, tetapi default aktif).
5. Konfirmasi tidak menghapus data anggota, keluarga, atau riwayat.
6. Konfirmasi menutup keanggotaan keluarga aktif dan keanggotaan komisi aktif.

**Audit event:** `DEATH_CONFIRMED`.

**Acceptance criteria:**

- Given pelayan_duka mengisi konfirmasi, When disimpan, Then status `DECEASED`, keluarga ditutup, audit tercatat.
- Given anggota sudah `DECEASED`, When konfirmasi kedua dikirim, Then 409.
- Given pelaku bukan pemegang permission, Then 403 dan tidak ada perubahan data.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `MBR_NOT_FOUND` | 404 | Data anggota tidak ditemukan. |
| `MBR_NIK_DUPLICATE` | 409 | NIK sudah terdaftar pada anggota lain. |
| `MBR_POSSIBLE_DUPLICATE` | 409 | Ditemukan anggota dengan data serupa. Periksa sebelum melanjutkan. |
| `MBR_DUPLICATE_REASON_REQUIRED` | 422 | Alasan konfirmasi duplikat wajib diisi, minimal 20 karakter. |
| `MBR_STATUS_TRANSITION_INVALID` | 422 | Perubahan status ini tidak diizinkan. |
| `MBR_STATUS_TERMINAL` | 422 | Status anggota tidak dapat diubah lagi. |
| `MBR_EFFECTIVE_DATE_FUTURE` | 422 | Tanggal efektif tidak boleh melebihi hari ini. |
| `MBR_DEATH_ALREADY_CONFIRMED` | 409 | Konfirmasi kematian untuk anggota ini sudah ada. |
| `MBR_CATEGORY_INACTIVE` | 422 | Kategori anggota tidak aktif. |
| `MBR_CATEGORY_CODE_DUPLICATE` | 409 | Kode kategori sudah dipakai. |
| `MBR_EXPORT_TOO_LARGE` | 422 | Data melebihi 50.000 baris. Persempit filter. |
| `MBR_PHOTO_REQUIRED_PERMISSION` | 403 | Anda tidak memiliki akses mengubah foto anggota. |
| `MBR_FAMILY_CONFLICT` | 409 | Anggota masih terdaftar pada keluarga aktif. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-MBR-001 | FR-MBR-001 | `members`, `member_status_histories` | `POST /members` |
| FR-MBR-002 | FR-MBR-002 | `members` | `PATCH /members/:id` |
| FR-MBR-003 | FR-MBR-003 | `members` | `GET /members` |
| FR-MBR-004 | FR-MBR-004 | `members` | `POST /members/duplicate-check` |
| FR-MBR-005 | FR-MBR-005 | `members`, `member_status_histories`, `death_confirmations` | `POST /members/:id/status` |
| FR-MBR-006 | FR-MBR-006 | `member_categories` | `GET/POST/PATCH /members/categories` |
| FR-MBR-007 | FR-MBR-007 | `members`, `families` | `GET /members/export` |
| FR-MBR-008 | FR-MBR-008 | `members` | `POST /members/:id/nik/reveal` |
| FR-MBR-009 | — (baru) | `members` | `POST/DELETE /members/:id/photo` |
| FR-MBR-010 | FR-MBR-005 (histori) | `member_status_histories` | `GET /members/:id/status-history` |
| FR-MBR-011 | FR-MBR-005 (transfer) | `church_transfers`, `members` | `POST /members/:id/transfers` |
| FR-MBR-012 | FR-ADM-007 | `death_confirmations` | lewat FR-MBR-005 |
