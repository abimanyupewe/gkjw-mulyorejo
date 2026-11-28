# Gallery — Requirement

Pengelolaan foto galeri publik: unggah, metadata, validasi gambar, pencarian, filter tanggal, pagination, lightbox, berbagi, dan SEO. Galeri bersifat datar tanpa album.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/gallery` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan

Galeri menampilkan dokumentasi kegiatan gereja dalam satu aliran foto. Tidak ada album, folder, atau kategori foto (BR-022). Setiap foto memiliki metadata sendiri dan dapat dicari berdasarkan judul/deskripsi serta difilter berdasarkan tanggal dokumentasi.

Koreksi rasio: `06-arsitektur/upload-security.md` menetapkan foto galeri **1:1**, menggantikan 16:9 di PRD. Semua foto wajib persegi; cropping dilakukan sebelum unggah di UI.

Batas domain:

- File disimpan di Cloudinary publik; metadata di database.
- Tidak ada album atau koleksi.
- Foto hanya dapat diunggah pengguna dengan `gallery.upload`; publik hanya melihat foto `isPublished = true`.
- Penghapusan memakai soft delete agar audit dan cache dapat dibersihkan dengan aman.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat galeri CMS | `gallery.read` | AG, KONTEN |
| Unggah foto | `gallery.upload` | KONTEN |
| Ubah metadata dan status tampil | `gallery.update` | KONTEN |
| Hapus foto | `gallery.delete` | AG, KONTEN |
| Melihat galeri publik | tanpa login | — |

## 3. Functional requirements

### FR-GAL-001 — Gallery Upload

**Aktor:** pengelola_konten · **Permission:** `gallery.upload` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/gallery` dan memilih "Unggah Foto".
2. Pelaku memilih satu atau beberapa berkas (maks 10 per antrean).
3. UI menampilkan crop 1:1; pelaku dapat menggeser dan memperbesar.
4. Pelaku mengisi judul, deskripsi, tanggal dokumentasi, alt text, dan status tampil.
5. Sistem memvalidasi berkas dan metadata.
6. Sistem mengunggah ke Cloudinary, menghapus EXIF, membuat turunan thumbnail/card/detail.
7. Sistem menyimpan metadata dan mencatat `GALLERY_IMAGE_UPLOADED`.

**Validasi file:**

| Hal | Aturan | Pesan |
| :--- | :--- | :--- |
| Tipe | jpg, jpeg, png, webp | `Tipe foto tidak didukung.` |
| MIME | `image/jpeg`, `image/png`, `image/webp` | `Tipe foto tidak didukung.` |
| Magic bytes | cocok dengan MIME | `Isi berkas tidak sesuai tipe.` |
| Ukuran | maks 5 MB | `Ukuran foto maksimal 5 MB.` |
| Dimensi | 300×300 s.d. 6000×6000 | `Dimensi foto tidak valid.` |
| Rasio | 1:1, toleransi 1% | `Foto galeri harus berbentuk persegi (1:1).` |
| Nama file | digenerate sistem | — |
| EXIF | dihapus | — |

**Validasi metadata:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `title` | string | ya | 3–150 | `Judul foto wajib diisi (3–150 karakter).` |
| `slug` | string | ya | 3–120, unik, kebab-case | `Slug tidak valid atau sudah dipakai.` |
| `description` | string | tidak | maks 300 | `Deskripsi maksimal 300 karakter.` |
| `documentationDate` | date | ya | 1900-01-01 s.d. hari ini | `Tanggal dokumentasi tidak valid.` |
| `altText` | string | ya | 5–150 | `Alt text wajib diisi (5–150 karakter).` |
| `consentConfirmed` | boolean | kondisional | wajib bila foto memuat anak | `Persetujuan foto anak wajib dicentang.` |
| `isPublished` | boolean | tidak | default true | — |
| `sortOrder` | integer | tidak | 0–999 | `Urutan harus 0–999.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Lebih dari 10 berkas dalam satu antrean | 422 `GAL_BATCH_LIMIT` |
| Satu berkas gagal validasi | Berkas lain tetap dapat diunggah; error per berkas |
| Slug duplikat | 409 `GAL_SLUG_DUPLICATE` |
| Tanggal dokumentasi masa depan | 422 `GAL_DATE_FUTURE` |
| Unggah paralel dengan slug sama | Satu sukses, satu 409 |
| Cloudinary gagal | 503 `SERVICE_UNAVAILABLE`; tidak ada metadata tersimpan |
| Metadata gagal setelah upload | File dihapus sebagai kompensasi |

**Aturan bisnis:** foto disimpan persegi; tidak ada album. `publishedAt` diisi saat `isPublished` menjadi true. Foto anak hanya dengan `consentConfirmed`. Nama asli hanya untuk tampilan, tidak dipakai di path.

**Audit:** `GALLERY_IMAGE_UPLOADED`.

**Acceptance criteria:**

- Given JPEG 2000×2000, When diunggah, Then tersimpan dan tampil persegi.
- Given JPEG 1600×900, Then 422 dan tidak ada file tersimpan.
- Given 11 berkas, Then 422.
- Given foto anak tanpa consent, Then 422.
- Given EXIF GPS, Then metadata EXIF hilang.

---

### FR-GAL-002 — Gallery Metadata and Management

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `gallery.update`, `gallery.delete` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka detail foto di CMS.
2. Pelaku mengubah judul, slug, deskripsi, tanggal, alt text, urutan, atau status tampil.
3. Sistem menyimpan dan menginvalidasi cache publik.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Ubah slug setelah terbit | Diizinkan; URL lama 404 karena MVP belum memiliki tabel redirect |
| Jadikan tidak tampil | `isPublished = false`; hilang dari publik dan sitemap |
| Hapus foto | Soft delete; publik 404; file dihapus setelah 30 hari |
| Hapus oleh KONTEN | Diizinkan (memiliki `gallery.delete`) |
| Hapus foto yang sedang tampil di lightbox | Cache invalidated; klien menerima 404 pada request berikutnya |
| Metadata gagal validasi | Tidak ada perubahan; nilai lama utuh |

**Aturan bisnis:** slug unik. Perubahan `isPublished` mengisi atau mengosongkan `publishedAt`. Soft delete mengisi `deletedAt`; tidak ada hard delete lewat API. Hapus file fisik mengikuti retensi 30 hari.

**Audit:** `GALLERY_IMAGE_UPDATED`, `GALLERY_IMAGE_PUBLISHED`, `GALLERY_IMAGE_UNPUBLISHED`, `GALLERY_IMAGE_DELETED`.

**Acceptance criteria:**

- Given foto terbit, When di-unpublish, Then hilang dari `/galeri`.
- Given slug baru, Then URL publik memakai slug baru.
- Given hapus, Then baris masih ada dengan `deletedAt` dan publik 404.
- Given judul kosong, Then 422.

---

### FR-GAL-003 — Public Gallery Display

**Aktor:** pengunjung · **Priority:** Must

**Alur utama:**

1. Pengunjung membuka `/galeri`.
2. Sistem menampilkan 12 foto per halaman, terbaru berdasarkan `documentationDate` lalu `createdAt`.
3. Pengunjung dapat mencari judul/deskripsi dan memfilter rentang tanggal.
4. Pengunjung mengklik foto; lightbox terbuka dengan navigasi keyboard.
5. URL berubah ke `/galeri/{slug}` agar dapat dibagikan.

**Aturan tampilan:**

| Breakpoint | Kolom |
| :--- | :--- |
| Desktop ≥ 1024px | 4 |
| Tablet 640–1023px | 3 |
| Mobile < 640px | 2 |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tidak ada foto | Empty state "Belum ada foto." |
| Filter tanpa hasil | "Tidak ada foto yang cocok." + Reset |
| Halaman melebihi total | 404 atau redirect ke halaman terakhir |
| Foto unpublished/deleted | 404 |
| Gambar gagal dimuat | Placeholder + alt text |
| Lightbox di ujung daftar | Navigasi berhenti, tidak berputar |

**Aturan bisnis:** hanya foto `isPublished` dan `deletedAt IS NULL`. Pagination 12. Pencarian case-insensitive pada judul/deskripsi. Filter tanggal inklusif. Lightbox memuat ukuran detail, bukan original. Tidak ada album.

**Acceptance criteria:**

- Given 13 foto terbit, Then halaman 1 berisi 12 dan halaman 2 berisi 1.
- Given pencarian "baptis", Then hanya judul/deskripsi yang cocok.
- Given filter tanggal, Then inklusif.
- Given foto unpublished, Then 404.
- Given keyboard, Then panah dan Esc bekerja.

---

### FR-GAL-004 — Sharing and SEO

**Aktor:** pengelola_konten, pengunjung · **Priority:** Should

**Alur utama:**

1. Halaman galeri memiliki metadata title/description dari pengaturan situs.
2. Halaman detail foto memiliki Open Graph title, description, dan image (foto itu sendiri).
3. Pengunjung dapat membagikan foto ke WhatsApp, Facebook, X, atau menyalin tautan.
4. Sitemap memuat foto terbit.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Deskripsi kosong | Gunakan judul sebagai meta description |
| Foto dihapus | Hilang dari sitemap; URL 404 |
| Foto > 30 hari | Tetap di sitemap selama terbit |
| Slug duplikat | 409 |
| Share API tidak tersedia | Fallback salin tautan |

**Aturan bisnis:** canonical memakai `NEXT_PUBLIC_APP_URL/galeri/{slug}`. OG image memakai turunan 1200×1200. Cache halaman galeri divalidasi saat upload/ubah/hapus.

**Acceptance criteria:**

- Given foto terbit, Then OG image dan title ada.
- Given foto tanpa deskripsi, Then meta description = judul.
- Given sitemap, Then hanya foto terbit.
- Given tombol salin, Then tautan tersalin dan toast muncul.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `GAL_NOT_FOUND` | 404 | Foto tidak ditemukan. |
| `GAL_SLUG_DUPLICATE` | 409 | Slug sudah dipakai foto lain. |
| `GAL_DATE_FUTURE` | 422 | Tanggal dokumentasi tidak boleh melewati hari ini. |
| `GAL_BATCH_LIMIT` | 422 | Maksimal 10 foto per unggahan. |
| `GAL_CONSENT_REQUIRED` | 422 | Persetujuan foto anak wajib dicentang. |
| `GAL_DELETED` | 410 | Foto sudah dihapus. |
| `GAL_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |
| `UPLOAD_TOO_LARGE` | 422 | Ukuran foto maksimal 5 MB. |
| `UPLOAD_TYPE_NOT_ALLOWED` | 422 | Tipe foto tidak didukung. |
| `UPLOAD_CONTENT_MISMATCH` | 422 | Isi berkas tidak sesuai tipe. |
| `UPLOAD_IMAGE_DIMENSION_INVALID` | 422 | Dimensi foto tidak valid. |
| `UPLOAD_IMAGE_ASPECT_INVALID` | 422 | Foto galeri harus berbentuk persegi (1:1). |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-GAL-001 | FR-GAL-001, FR-GAL-002 | `gallery_images` | `POST /gallery` |
| FR-GAL-002 | FR-GAL-001 | `gallery_images` | `PATCH/DELETE /gallery/:id` |
| FR-GAL-003 | FR-GAL-003, FR-GAL-004 | `gallery_images` | `GET /public/gallery`, `/public/gallery/:slug` |
| FR-GAL-004 | FR-GAL-005 | `gallery_images` | Metadata halaman dan `sitemap.xml` |
