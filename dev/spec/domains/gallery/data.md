# Gallery — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/gallery` · **Terakhir diperbarui:** 2026-11-27

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `gallery_images` | Foto galeri publik, metadata, status tampil, dan soft delete |

Tidak ada tabel album, folder, atau kategori foto (BR-022). Relasi ke konten tidak dibuat; media konten dikelola domain content.

## 2. `gallery_images`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `title` | text | no | — | 3–150 |
| `slug` | text | no | — | unik, 3–120, kebab-case |
| `description` | text | yes | null | maks 300 |
| `documentation_date` | date | no | — | 1900-01-01 s.d. hari ini |
| `storage_key` | text | no | — | `public/gallery/yyyy/mm/uuid.ext` |
| `public_id` | text | yes | null | ID Cloudinary |
| `url` | text | no | — | HTTPS, gambar asli yang sudah di-re-encode |
| `original_filename` | text | yes | null | hanya untuk tampilan, maks 255 |
| `alt_text` | text | no | — | 5–150 |
| `mime_type` | text | no | — | allowlist |
| `size_bytes` | integer | no | — | 1–5.242.880 |
| `width` | integer | no | — | 300–6000 |
| `height` | integer | no | — | 300–6000 |
| `aspect_ratio` | numeric(5,4) | no | — | harus 1.0000 |
| `sort_order` | integer | no | 0 | 0–999 |
| `is_published` | boolean | no | true | tampil publik |
| `published_at` | timestamptz | yes | null | diisi saat terbit |
| `consent_confirmed` | boolean | no | false | wajib bila foto memuat anak |
| `uploaded_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |
| `deleted_at` | timestamptz | yes | null | soft delete |

Constraint:

- `UNIQUE (slug)`.
- `UNIQUE (storage_key)`, `UNIQUE (public_id) WHERE public_id IS NOT NULL`.
- `CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) BETWEEN 3 AND 120)`.
- `CHECK (char_length(title) BETWEEN 3 AND 150)`.
- `CHECK (description IS NULL OR char_length(description) <= 300)`.
- `CHECK (char_length(alt_text) BETWEEN 5 AND 150)`.
- `CHECK (mime_type IN ('image/jpeg','image/png','image/webp'))`.
- `CHECK (size_bytes BETWEEN 1 AND 5242880)`.
- `CHECK (width BETWEEN 300 AND 6000 AND height BETWEEN 300 AND 6000)`.
- `CHECK (aspect_ratio BETWEEN 0.99 AND 1.01)` — toleransi 1%.
- `CHECK (sort_order BETWEEN 0 AND 999)`.
- `CHECK (is_published = false OR published_at IS NOT NULL)`.
- `CHECK (documentation_date >= DATE '1900-01-01')`.
- `CHECK (documentation_date <= CURRENT_DATE)` — trigger, bukan check, agar aman saat migrasi.
- `CHECK (deleted_at IS NULL OR is_published = false)`.

Index:

- `(is_published, documentation_date DESC, created_at DESC) WHERE deleted_at IS NULL` — daftar publik.
- `(documentation_date DESC) WHERE deleted_at IS NULL` — filter tanggal.
- `(sort_order, documentation_date DESC) WHERE is_published AND deleted_at IS NULL`.
- `lower(title)`, `lower(description)` dengan `pg_trgm` untuk pencarian; bila volume kecil, index B-tree `lower(title)` cukup.
- `(deleted_at) WHERE deleted_at IS NOT NULL` — job purge file.

Aturan:

- Rasio 1:1 divalidasi setelah crop; server menolak gambar non-persegi. Tidak ada auto-crop server.
- `published_at` diisi saat `is_published` berubah dari false ke true; tidak dikosongkan saat unpublish (riwayat).
- Soft delete mengisi `deleted_at` dan memaksa `is_published = false`.
- File Cloudinary dihapus 30 hari setelah `deleted_at`; baris tetap ada untuk audit.
- Tidak ada hard delete lewat aplikasi.
- `sort_order` kecil tampil lebih dulu; nilai sama diurutkan `documentation_date DESC`.
- `original_filename` tidak pernah dipakai di path atau header `Content-Disposition`.
- EXIF, termasuk GPS, dihapus saat re-encode.

## 3. Query publik

```sql
SELECT id, title, slug, description, documentation_date, url, alt_text,
       width, height, sort_order
FROM gallery_images
WHERE is_published = true
  AND deleted_at IS NULL
  AND ($1::date IS NULL OR documentation_date >= $1)
  AND ($2::date IS NULL OR documentation_date <= $2)
  AND ($3::text IS NULL OR title ILIKE '%' || $3 || '%' OR description ILIKE '%' || $3 || '%')
ORDER BY sort_order ASC, documentation_date DESC, created_at DESC
LIMIT $4 OFFSET $5;
```

Total dihitung dengan query terpisah atau `COUNT(*) OVER()`.

## 4. Variasi gambar

| Nama | Ukuran | Pemakaian |
| :--- | :--- | :--- |
| `thumb` | 400×400 | Grid CMS, hasil pencarian |
| `card` | 800×800 | Kartu galeri publik |
| `detail` | 1200×1200 | Lightbox dan halaman detail |
| `og` | 1200×1200 | Open Graph |

URL dibuat dari `public_id` dan transformasi Cloudinary; tidak disimpan sebagai kolom terpisah agar konsisten. `url` menyimpan gambar dasar yang sudah di-re-encode.

## 5. Seed

Tidak ada seed foto production. Untuk development, seed 12 gambar contoh dengan `documentation_date` tersebar dan `is_published = true`; file memakai aset lokal `prisma/seed/assets/gallery/`, bukan URL eksternal.

## 6. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| Metadata `gallery_images` | permanen |
| File setelah soft delete | 30 hari |
| Audit log | 5 tahun |

Audit: `GALLERY_IMAGE_UPLOADED`, `GALLERY_IMAGE_UPDATED`, `GALLERY_IMAGE_PUBLISHED`, `GALLERY_IMAGE_UNPUBLISHED`, `GALLERY_IMAGE_DELETED`. Audit delete menyimpan `imageId`, `slug`, `title`, aktor, dan waktu; tidak menyimpan file.

## 7. Migrasi

1. Buat `gallery_images` dan extension `pg_trgm` bila dipakai.
2. Buat index publik dan index pencarian.
3. Buat trigger `documentation_date <= CURRENT_DATE` dan trigger `published_at`.
4. Seed development.
