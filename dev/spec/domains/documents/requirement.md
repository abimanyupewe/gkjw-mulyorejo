# Documents — Requirement

Pengelolaan dokumen gereja: unggah, metadata per kategori, visibilitas publik/privat, versioning, penomoran, akses berbasis permission, dan pengarsipan.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/documents` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Dokumen adalah berkas PDF, DOCX, atau XLSX dengan metadata, nomor unik, versi, dan tingkat visibilitas. Dokumen publik dapat diunduh tanpa login; dokumen privat hanya oleh role dengan `documents.private.read`.

Batas domain:

- Bukan berkas persyaratan administrasi; domain administration memakai `administration_documents` sendiri untuk berkas persyaratan.
- `documents.administration_id` opsional menghubungkan dokumen umum ke administrasi, bukan menggantikan berkas persyaratan.
- Tidak ada editor dokumen; file diunggah apa adanya.
- Tidak ada malware scanning (ADR-012); mitigasi mengikuti `06-arsitektur/upload-security.md`.
- Tidak ada penghapusan; dokumen diarsipkan.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat metadata dokumen di CMS | `documents.read` | AG, PDT, KM, SEKR, BU |
| Mengunduh dokumen privat | `documents.private.read` | AG, SEKR, BU |
| Mengunggah dokumen dan versi baru | `documents.upload` | AG, SEKR |
| Mengubah metadata | `documents.update` | AG, SEKR |
| Mengarsipkan/memulihkan | `documents.archive` | AG, SEKR |
| Mengelola format nomor | `documents.number.manage` | AG |
| Melihat/mengunduh dokumen publik | tanpa login | — |

Catatan: `documents.upload` mencakup unggah versi baru. `documents.update` tidak dapat mengubah nomor yang sudah diterbitkan. `documents.private.read` tidak memberi akses ke metadata CMS; tetap butuh `documents.read`.

## 3. Kategori, visibilitas, status

### Kategori

| Kategori | Kode | Metadata tambahan |
| :--- | :--- | :--- |
| `ADMINISTRASI` | `ADM` | `issuer` opsional (2–100) |
| `KEUANGAN` | `KEU` | `period` wajib (`YYYY-MM`) |
| `HUKUM` | `HUK` | `effectiveDate` wajib (`YYYY-MM-DD`) |
| `NOTULEN` | `NOT` | `meetingDate` wajib (`YYYY-MM-DD`) |
| `KEBIJAKAN` | `KEB` | `effectiveDate` wajib (`YYYY-MM-DD`) |
| `LAINNYA` | `UMM` | tidak ada |

Metadata tambahan disimpan di `metadata` JSONB dan divalidasi service. Field umum tetap wajib.

### Visibilitas

| Nilai | Arti | Akses |
| :--- | :--- | :--- |
| `PUBLIC` | Dokumen publik | Tanpa login; tampil di `/dokumen` |
| `PRIVATE` | Dokumen internal | `documents.private.read` untuk unduh; metadata butuh `documents.read` |

### Status

| Status | Arti | Tampil publik | Versi baru |
| :--- | :--- | :--- | :--- |
| `ACTIVE` | Aktif | Ya, bila `PUBLIC` | Diizinkan |
| `ARCHIVED` | Diarsipkan | Tidak | Ditolak sampai dipulihkan |

`ARCHIVED` dapat dipulihkan ke `ACTIVE` oleh `documents.archive`; tidak ada status terminal. Tidak ada delete.

## 4. Functional requirements

### FR-DOC-001 — Document Upload

**Aktor:** admin_gereja, sekretaris · **Permission:** `documents.upload` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/documents` dan memilih \"Unggah Dokumen\".
2. Mengisi metadata dan memilih berkas.
3. Sistem memvalidasi metadata dan berkas.
4. Sistem mengunci aturan nomor kategori, menghasilkan nomor unik, dan menyimpan dokumen `ACTIVE` dengan versi 1.
5. Sistem mencatat audit dan menginvalidasi cache publik bila `PUBLIC`.

**Validasi metadata:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `title` | string | ya | 3–150 | `Judul dokumen wajib diisi (3–150 karakter).` |
| `description` | string | tidak | maks 500 | `Deskripsi maksimal 500 karakter.` |
| `category` | enum | ya | kategori valid | `Kategori dokumen tidak valid.` |
| `documentDate` | date | ya | 1900-01-01 s.d. hari ini | `Tanggal dokumen tidak valid.` |
| `visibility` | enum | ya | `PUBLIC`/`PRIVATE` | `Visibilitas tidak valid.` |
| `tags` | string[] | tidak | maks 10, tiap 1–30 | `Maksimal 10 tag (masing-masing 1–30 karakter).` |
| `metadata` | object | kondisional | sesuai kategori | `Metadata kategori tidak lengkap.` |
| `administrationId` | uuid | tidak | administrasi ada | `Administrasi tidak ditemukan.` |

**Validasi file:**

| Hal | Aturan | Pesan |
| :--- | :--- | :--- |
| Tipe | pdf, docx, xlsx | `Tipe dokumen tidak didukung.` |
| MIME | `application/pdf`, DOCX, XLSX | `Tipe dokumen tidak didukung.` |
| Magic bytes | cocok | `Isi berkas tidak sesuai tipe.` |
| Ukuran | maks 20 MB | `Ukuran dokumen maksimal 20 MB.` |
| Nama file | digenerate; nama asli disimpan untuk tampilan | — |
| File kosong | 0 byte ditolak | `Berkas kosong.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Kategori `KEUANGAN` tanpa `period` | 422 `DOC_METADATA_REQUIRED` |
| `period` bukan `YYYY-MM` | 422 `DOC_METADATA_INVALID` |
| `effectiveDate`/`meetingDate` bukan tanggal | 422 `DOC_METADATA_INVALID` |
| Nomor bentrok | Transaksi rollback; ulangi sekali; bila tetap gagal 409 |
| Dua unggahan bersamaan | Sequence row lock; nomor unik |
| Cloudinary/storage gagal | 503; tidak ada baris |
| Metadata gagal setelah upload | File dihapus sebagai kompensasi |
| `administrationId` tidak ada | 422 `DOC_ADMINISTRATION_NOT_FOUND` |
| `PUBLIC` | File ke bucket publik; tampil di `/dokumen` |
| `PRIVATE` | File ke bucket privat; tidak ada URL publik permanen |

**Aturan bisnis:** nomor dokumen dibuat saat create dan tidak dapat diubah. Nama file storage `documents/{visibility}/{yyyy}/{mm}/{uuid}.{ext}`. EXIF/metadata dokumen tidak dibersihkan (PDF/DOCX/XLSX tidak memuat EXIF foto). File tidak pernah dirender inline. `publishedAt` tidak ada; visibilitas dan status menentukan akses.

**Audit:** `DOCUMENT_CREATED`, `DOCUMENT_VERSION_UPLOADED`, `DOCUMENT_NUMBER_ISSUED`.

**Acceptance criteria:**

- Given PDF 10 MB, Then tersimpan dengan nomor unik dan versi 1.
- Given DOCX 21 MB, Then 422.
- Given PDF palsu, Then 422.
- Given kategori KEUANGAN tanpa period, Then 422.
- Given dua upload paralel, Then nomor berbeda.
- Given PRIVATE, Then tidak muncul di `/dokumen`.

---

### FR-DOC-002 — Document Metadata

**Aktor:** admin_gereja, sekretaris · **Permission:** `documents.update` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka detail dokumen.
2. Mengubah judul, deskripsi, tanggal, visibilitas, tag, metadata kategori, atau tautan administrasi.
3. Sistem memvalidasi dan menyimpan.
4. Bila visibilitas berubah, file dipindahkan bucket atau disalin dengan aman; URL publik lama tidak berlaku.

**Validasi perubahan:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| Judul | 3–150 | `Judul dokumen wajib diisi (3–150 karakter).` |
| Visibilitas | `PUBLIC`/`PRIVATE` | `Visibilitas tidak valid.` |
| Kategori | tidak dapat diubah setelah nomor terbit | `Kategori tidak dapat diubah setelah nomor terbit.` |
| Nomor | read-only | `Nomor dokumen tidak dapat diubah.` |
| Metadata | schema kategori | `Metadata kategori tidak lengkap.` |
| Tag | maks 10 | `Maksimal 10 tag.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Ubah `PRIVATE` → `PUBLIC` | File dipindah ke bucket publik; cache invalidated; audit |
| Ubah `PUBLIC` → `PRIVATE` | File dipindah ke bucket privat; URL publik lama 404; audit |
| Ubah kategori | 422 `DOC_CATEGORY_IMMUTABLE` |
| Ubah nomor | 422 `DOC_NUMBER_IMMUTABLE` |
| Dokumen `ARCHIVED` | 409 `DOC_ARCHIVED` |
| Dua editor | Satu 409 `DOC_STALE_DATA` |
| Metadata kategori tidak valid | 422; data lama utuh |

**Aturan bisnis:** kategori, nomor, dan `issuedAt` immutable. Visibilitas dapat berubah selama `ACTIVE`; perpindahan file harus selesai sebelum commit metadata. Metadata JSONB maks 2 KB. Tag dinormalisasi lowercase dan unik. Deskripsi boleh kosong.

**Audit:** `DOCUMENT_UPDATED`, `DOCUMENT_VISIBILITY_CHANGED`.

**Acceptance criteria:**

- Given judul baru, Then tersimpan.
- Given nomor diubah, Then 422.
- Given PUBLIC → PRIVATE, Then URL publik 404.
- Given metadata KEUANGAN invalid, Then 422.
- Given arsip, Then edit ditolak.

---

### FR-DOC-003 — Document Visibility and Access

**Aktor:** pengunjung, pengguna CMS · **Priority:** Must

**Alur utama (publik):**

1. Pengunjung membuka `/dokumen`.
2. Sistem menampilkan dokumen `PUBLIC` dan `ACTIVE` dengan versi aktif.
3. Pengunjung dapat mencari dan memfilter kategori/tahun.
4. Klik unduh memanggil endpoint publik yang mengirim file dengan `Content-Disposition: attachment`.

**Alur utama (privat):**

1. Pengguna CMS membuka detail dokumen `PRIVATE`.
2. Menekan \"Unduh\"; sistem memeriksa `documents.private.read`.
3. Sistem membuat signed URL berumur 5 menit atau streaming terautentikasi.
4. Unduhan dicatat di audit.

**Aturan akses:**

| Kondisi | Perilaku |
| :--- | :--- |
| `PUBLIC` + `ACTIVE` | Bisa dilihat dan diunduh tanpa login |
| `PUBLIC` + `ARCHIVED` | 404 di publik; CMS tetap bisa melihat |
| `PRIVATE` + `ACTIVE` | Metadata CMS butuh `documents.read`; unduh butuh `documents.private.read` |
| `PRIVATE` + `ARCHIVED` | Tidak tampil publik; unduh CMS dengan izin |
| Tanpa `documents.read` | CMS 403 |
| Tanpa `documents.private.read` | Unduh privat 403 |
| Versi lama | Hanya CMS; butuh izin yang sama |
| Signed URL kedaluwarsa | 403/410; minta ulang |
| URL publik lama setelah privat | 404 |

**Aturan bisnis:** file publik dan privat memakai bucket/origin terpisah. Respons unduhan selalu `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, dan `Cache-Control: private, no-store` untuk privat. Tidak ada inline preview. Signed URL tidak boleh dibagikan; umur 5 menit. Unduhan publik tidak mencatat identitas; unduhan privat mencatat aktor.

**Audit:** `DOCUMENT_DOWNLOADED` (privat), `DOCUMENT_PUBLIC_DOWNLOADED` agregat harian.

**Acceptance criteria:**

- Given dokumen PUBLIC, Then dapat diunduh tanpa login.
- Given PRIVATE tanpa izin, Then 403.
- Given signed URL 6 menit, Then 403/410.
- Given arsip, Then publik 404.
- Given unduhan privat, Then audit tercatat.

---

### FR-DOC-004 — Document Versioning

**Aktor:** admin_gereja, sekretaris · **Permission:** `documents.upload` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka dokumen `ACTIVE`.
2. Memilih \"Unggah Versi Baru\", memilih file dan menulis catatan perubahan 5–300.
3. Sistem memvalidasi file, menaikkan `versionNumber`, menandai versi baru current, versi lama tetap tersimpan.
4. Nomor dokumen tidak berubah.
5. Cache publik diinvalidasi.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| File | allowlist, maks 20 MB | `Tipe/ukuran dokumen tidak valid.` |
| `changeNote` | 5–300 | `Catatan perubahan wajib diisi (5–300 karakter).` |
| Versi | maks 50 | `Maksimal 50 versi per dokumen.` |
| Status | `ACTIVE` | `Dokumen diarsipkan; pulihkan sebelum menambah versi.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Dokumen `ARCHIVED` | 422 `DOC_ARCHIVED` |
| File identik dengan versi aktif | 422 `DOC_VERSION_DUPLICATE` (checksum sama) |
| Dua versi paralel | Satu sukses; satu 409 `DOC_VERSION_CONFLICT` |
| Versi ke-51 | 422 `DOC_VERSION_LIMIT` |
| Hapus versi | Tidak diizinkan; versi lama permanen |
| Unduh versi lama | CMS dengan izin; publik hanya current |
| Versi baru gagal upload | Current lama tetap |

**Aturan bisnis:** versi append-only. `versionNumber` berurutan mulai 1; current tepat satu. Nomor dokumen tetap. `checksumSha256` mencegah duplikat isi pada dokumen yang sama. Versi lama tidak tampil publik. File versi lama disimpan selama dokumen ada. Tidak ada rollback ke versi lama? Requirement says versi baru menggantikan aktif; explicit restore not required. Bisa tambah endpoint restore? Not necessary. UI can download old only. Define no rollback on MVP.

**Audit:** `DOCUMENT_VERSION_UPLOADED`, `DOCUMENT_VERSION_ACTIVATED`.

**Acceptance criteria:**

- Given versi 2, Then current 2, versi 1 tetap.
- Given nomor, Then tidak berubah.
- Given file sama, Then 422.
- Given arsip, Then 422.
- Given versi lama, Then dapat diunduh CMS.

---

### FR-DOC-005 — Document Numbering

**Aktor:** admin_gereja · **Permission:** `documents.number.manage` · **Priority:** Must

**Alur utama:**

1. AG membuka tab \"Format Nomor\".
2. Mengubah format per kategori, misalnya `{seq:3}/ADM/{roman_month}/{year}`.
3. Sistem memvalidasi token dan menyimpan.
4. Nomor berikutnya mengikuti format baru; nomor lama tidak berubah.

**Token:**

| Token | Arti | Contoh |
| :--- | :--- | :--- |
| `{seq}` | Nomor urut tanpa padding | `7` |
| `{seq:3}` | Nomor urut padding 3 | `007` |
| `{code}` | Kode kategori | `ADM` |
| `{year}` | Tahun 4 digit | `2026` |
| `{month}` | Bulan 2 digit | `11` |
| `{roman_month}` | Bulan Romawi | `XI` |

**Validasi:**

| Hal | Aturan | Pesan |
| :--- | :--- | :--- |
| Format | 5–100 karakter, wajib `{seq}` atau `{seq:n}` | `Format nomor wajib memuat token urutan.` |
| Token | hanya token di atas | `Token nomor tidak dikenal.` |
| Padding | 1–6 | `Padding urutan harus 1–6.` |
| Kode | 2–5 huruf kapital, unik | `Kode kategori tidak valid.` |
| Reset | `YEAR`/`NEVER` | `Periode reset tidak valid.` |
| Duplikat nomor | tidak boleh | `Nomor dokumen sudah dipakai.` |
| Nomor lama | immutable | `Nomor dokumen tidak dapat diubah.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Format baru tanpa `{seq}` | 422 `DOC_NUMBER_FORMAT_INVALID` |
| Token salah | 422 `DOC_NUMBER_TOKEN_INVALID` |
| Nomor hasil sudah ada | Sequence dinaikkan dan coba ulang; maksimal 3 |
| Reset tahun | `nextNumber` kembali 1 saat tahun berganti |
| Reset `NEVER` | Nomor terus naik lintas tahun |
| Gap karena rollback | Diizinkan; nomor tidak dipakai ulang |
| Ubah format di tengah tahun | Nomor berikutnya memakai format baru; nomor lama tetap |
| Nomor dokumen diubah manual | 422 `DOC_NUMBER_IMMUTABLE` |

**Aturan bisnis:** penomoran memakai row lock pada `document_number_rules` dalam transaksi create. Nomor yang sudah diterbitkan tidak pernah dipakai ulang, termasuk setelah arsip. Format dapat diubah kapan saja; perubahan tidak retroaktif. Nomor unik global. Sequence boleh memiliki gap.

**Audit:** `DOCUMENT_NUMBER_RULE_UPDATED`, `DOCUMENT_NUMBER_ISSUED`.

**Acceptance criteria:**

- Given format default, Then nomor `001/ADM/XI/2026`.
- Given format diubah, Then nomor berikutnya mengikuti.
- Given reset tahun, Then sequence kembali 1.
- Given dua create paralel, Then nomor berbeda.
- Given nomor lama, Then tidak berubah.
- Given gap, Then nomor tidak dipakai ulang.

---

### FR-DOC-006 — Document Archive

**Aktor:** admin_gereja, sekretaris · **Permission:** `documents.archive` · **Priority:** Must

**Alur utama:**

1. Pelaku memilih \"Arsipkan\".
2. Mengisi alasan 10–300 dan konfirmasi.
3. Status menjadi `ARCHIVED`, `archivedAt` diisi.
4. Dokumen hilang dari publik dan tidak dapat menerima versi baru.
5. Pelaku dapat memulihkan ke `ACTIVE`.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Arsip tanpa alasan | 422 `DOC_ARCHIVE_REASON_REQUIRED` |
| Arsip dokumen publik | Cache invalidated; URL publik 404 |
| Pulihkan | Status `ACTIVE`, `archivedAt` kosong; audit |
| Pulihkan dokumen privat | Tetap privat |
| Edit arsip | 409 `DOC_ARCHIVED` |
| Unduh arsip | CMS dengan izin; publik 404 |
| Hapus | Tidak tersedia |
| Dua arsip paralel | Idempoten |

**Aturan bisnis:** arsip tidak menghapus file, versi, nomor, atau audit. Nomor tidak dipakai ulang. Pemulihan mempertahankan versi current. Dokumen arsip tetap dihitung dalam laporan? Tidak ada laporan dokumen pada MVP.

**Audit:** `DOCUMENT_ARCHIVED`, `DOCUMENT_RESTORED`.

**Acceptance criteria:**

- Given arsip, Then publik 404.
- Given versi baru saat arsip, Then 422.
- Given pulih, Then publik kembali bila `PUBLIC`.
- Given nomor, Then tetap.
- Given alasan kosong, Then 422.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `DOC_NOT_FOUND` | 404 | Dokumen tidak ditemukan. |
| `DOC_ARCHIVED` | 409 | Dokumen diarsipkan; pulihkan sebelum mengubah. |
| `DOC_CATEGORY_IMMUTABLE` | 422 | Kategori tidak dapat diubah setelah nomor terbit. |
| `DOC_NUMBER_IMMUTABLE` | 422 | Nomor dokumen tidak dapat diubah. |
| `DOC_NUMBER_FORMAT_INVALID` | 422 | Format nomor wajib memuat token urutan. |
| `DOC_NUMBER_TOKEN_INVALID` | 422 | Token nomor tidak dikenal. |
| `DOC_NUMBER_CONFLICT` | 409 | Nomor dokumen sudah dipakai. |
| `DOC_METADATA_REQUIRED` | 422 | Metadata kategori tidak lengkap. |
| `DOC_METADATA_INVALID` | 422 | Metadata kategori tidak valid. |
| `DOC_ADMINISTRATION_NOT_FOUND` | 422 | Administrasi tidak ditemukan. |
| `DOC_ARCHIVE_REASON_REQUIRED` | 422 | Alasan arsip wajib diisi (10–300 karakter). |
| `DOC_VERSION_DUPLICATE` | 422 | Berkas sama dengan versi aktif. |
| `DOC_VERSION_CONFLICT` | 409 | Versi lain sedang dibuat. Muat ulang. |
| `DOC_NOT_ARCHIVED` | 409 | Dokumen tidak sedang diarsipkan. |
| `DOC_VERSION_LIMIT` | 422 | Maksimal 50 versi per dokumen. |
| `DOC_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |
| `DOC_PRIVATE_ACCESS_DENIED` | 403 | Anda tidak memiliki akses ke dokumen privat. |
| `DOC_DOWNLOAD_EXPIRED` | 410 | Tautan unduhan sudah kedaluwarsa. |
| `UPLOAD_*` | 422 | Validasi file |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-DOC-001 | FR-DOC-001, FR-DOC-002 | `documents`, `document_versions`, `document_number_rules` | `POST /documents` |
| FR-DOC-002 | FR-DOC-002, FR-DOC-003 | `documents` | `PATCH /documents/:id` |
| FR-DOC-003 | FR-DOC-003, FR-DOC-004 | `documents` | `GET /documents`, `POST /documents/:id/download` |
| FR-DOC-004 | FR-DOC-005 | `document_versions` | `POST /documents/:id/versions` |
| FR-DOC-005 | FR-DOC-006 | `document_number_rules` | `/documents/number-rules` |
| FR-DOC-006 | FR-DOC-007 | `documents` | `POST /documents/:id/archive`, `restore` |
