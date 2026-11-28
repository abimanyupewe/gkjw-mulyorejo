# Gallery — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Unggah dan validasi file

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-GAL-001 | FR-GAL-001 | Unggah JPEG persegi | — | POST 2000×2000 | 201, metadata tersimpan | P1 |
| TC-GAL-002 | FR-GAL-001 | Unggah PNG persegi | — | POST PNG 1 MB | 201 | P1 |
| TC-GAL-003 | FR-GAL-001 | WebP persegi | — | POST WebP | 201 | P2 |
| TC-GAL-004 | FR-GAL-001 | Rasio 16:9 | — | POST 1600×900 | 422 `UPLOAD_IMAGE_ASPECT_INVALID` | P1 |
| TC-GAL-005 | FR-GAL-001 | Rasio 1:1 toleransi | 1000×1006 | POST | 201 (dalam 1%) | P2 |
| TC-GAL-006 | FR-GAL-001 | Ukuran > 5 MB | — | POST 6 MB | 422 `UPLOAD_TOO_LARGE` | P1 |
| TC-GAL-007 | FR-GAL-001 | Tipe PDF | — | POST PDF | 422 `UPLOAD_TYPE_NOT_ALLOWED` | P1 |
| TC-GAL-008 | FR-GAL-001 | Magic bytes salah | JPEG palsu | POST | 422 `UPLOAD_CONTENT_MISMATCH` | P1 |
| TC-GAL-009 | FR-GAL-001 | Dimensi < 300 | 200×200 | POST | 422 `UPLOAD_IMAGE_DIMENSION_INVALID` | P2 |
| TC-GAL-010 | FR-GAL-001 | Dimensi > 6000 | 7000×7000 | POST | 422 `UPLOAD_IMAGE_DIMENSION_INVALID` | P2 |
| TC-GAL-011 | FR-GAL-001 | EXIF GPS | Foto ber-GPS | POST | EXIF hilang di file tersimpan | P1 |
| TC-GAL-012 | FR-GAL-001 | Foto anak tanpa consent | — | POST `consentConfirmed=false` | 422 `GAL_CONSENT_REQUIRED` | P1 |
| TC-GAL-013 | FR-GAL-001 | Antrean 11 file | — | Pilih 11 file di UI | File ke-11 ditolak | P2 |
| TC-GAL-014 | FR-GAL-001 | Cloudinary gagal | Mock 503 | POST | 503, tidak ada baris | P2 |

## 2. Metadata dan pengelolaan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-GAL-020 | FR-GAL-002 | Ubah judul | Foto ada | PATCH judul | 200, judul berubah | P1 |
| TC-GAL-021 | FR-GAL-002 | Slug duplikat | Slug dipakai | PATCH slug | 409 `GAL_SLUG_DUPLICATE` | P1 |
| TC-GAL-022 | FR-GAL-002 | Tanggal masa depan | — | PATCH besok | 422 `GAL_DATE_FUTURE` | P1 |
| TC-GAL-023 | FR-GAL-002 | Unpublish | Foto terbit | PATCH `isPublished=false` | Hilang dari publik | P1 |
| TC-GAL-024 | FR-GAL-002 | Publish kembali | Foto tidak tampil | PATCH true | Muncul, `publishedAt` terisi | P1 |
| TC-GAL-025 | FR-GAL-002 | Hapus foto | Foto ada | DELETE | 204, `deletedAt` terisi | P1 |
| TC-GAL-026 | FR-GAL-002 | Hapus berulang | Sudah dihapus | DELETE | 204 idempoten | P2 |
| TC-GAL-027 | FR-GAL-002 | Hapus oleh AG | AG punya `gallery.delete` | DELETE | 204 | P2 |
| TC-GAL-028 | FR-GAL-002 | Hapus tanpa izin | Role tanpa delete | DELETE | 403 | P1 |
| TC-GAL-029 | FR-GAL-002 | Konkurensi | Dua editor | PATCH paralel | Satu 200, satu 409 `GAL_STALE_DATA` | P2 |
| TC-GAL-030 | FR-GAL-002 | Judul kosong | — | PATCH title=\"\" | 422 | P1 |
| TC-GAL-031 | FR-GAL-002 | Alt text < 5 | — | PATCH alt | 422 | P2 |

## 3. Galeri publik

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-GAL-040 | FR-GAL-003 | 13 foto terbit | 13 foto | GET halaman 1 | 12 item, total 13 | P1 |
| TC-GAL-041 | FR-GAL-003 | Halaman 2 | 13 foto | GET page=2 | 1 item | P1 |
| TC-GAL-042 | FR-GAL-003 | Filter tanggal | Foto 3 tanggal | GET dateFrom/dateTo | Hanya rentang inklusif | P1 |
| TC-GAL-043 | FR-GAL-003 | Pencarian judul | Foto \"Baptisan\" | GET search=baptis | Cocok case-insensitive | P1 |
| TC-GAL-044 | FR-GAL-003 | Pencarian deskripsi | Deskripsi cocok | GET search | Ditemukan | P2 |
| TC-GAL-045 | FR-GAL-003 | Foto unpublished | 1 unpublished | GET list | Tidak muncul | P1 |
| TC-GAL-046 | FR-GAL-003 | Detail unpublished | 1 unpublished | GET slug | 404 | P1 |
| TC-GAL-047 | FR-GAL-003 | Detail terhapus | Soft deleted | GET slug | 404/410 | P1 |
| TC-GAL-048 | FR-GAL-003 | Urutan | `sortOrder` 0 dan 2 | GET list | 0 lebih dulu | P2 |
| TC-GAL-049 | FR-GAL-003 | Tanpa foto | Kosong | GET list | Empty state | P2 |
| TC-GAL-050 | FR-GAL-003 | Pagination melebihi total | 13 foto | GET page=9 | 404/redirect halaman terakhir | P3 |
| TC-GAL-051 | FR-GAL-003 | Lightbox keyboard | Buka foto | Panah, Esc | Navigasi dan fokus benar | P2 |
| TC-GAL-052 | FR-GAL-003 | Grid mobile | 375 px | Buka galeri | 2 kolom, tanpa overflow | P2 |

## 4. SEO, berbagi, dan UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-GAL-060 | FR-GAL-004 | OG detail | Foto terbit | Lihat source | `og:title`, `og:image` 1200×1200 | P2 |
| TC-GAL-061 | FR-GAL-004 | Deskripsi kosong | — | Buka detail | Meta description = judul | P2 |
| TC-GAL-062 | FR-GAL-004 | Sitemap | Foto terbit + hidden | GET sitemap | Hanya terbit | P2 |
| TC-GAL-063 | FR-GAL-004 | Salin tautan | — | Klik salin | Clipboard berisi URL, toast | P2 |
| TC-GAL-064 | FR-GAL-004 | Share WhatsApp | — | Klik WhatsApp | URL share benar | P3 |
| TC-GAL-065 | FR-GAL-004 | Invalidasi cache | Foto diubah | GET publik | Perubahan terlihat | P1 |
| TC-GAL-066 | FR-GAL-004 | Gambar gagal | Mock CDN 404 | Buka galeri | Placeholder + alt | P2 |
| TC-GAL-067 | FR-GAL-004 | Tombol upload tanpa izin | Login AG | Buka CMS | Tombol upload tidak ada | P1 |
| TC-GAL-068 | FR-GAL-004 | Rate limit publik | — | 241 request/menit | 429 | P3 |

## 5. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Upload/validasi | TC-GAL-001..014 |
| Metadata/delete | TC-GAL-020..031 |
| Publik/pagination | TC-GAL-040..052 |
| SEO/UI | TC-GAL-060..067 |
