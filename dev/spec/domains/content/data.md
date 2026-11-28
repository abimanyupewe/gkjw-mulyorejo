# Content — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/content` · **Terakhir diperbarui:** 2026-11-27

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `content_categories` | Kategori konten |
| `content_tags` | Master tag |
| `content` | Konten editorial dan halaman |
| `content_tag_assignments` | Relasi many-to-many konten–tag |
| `content_media` | Gambar publik milik konten |
| `content_revisions` | Snapshot revisi append-only |

Relasi:

```text
content_categories 1 ─── n content
content 1 ─── n content_tag_assignments n ─── 1 content_tags
content 1 ─── n content_media
content 1 ─── n content_revisions
content n ─── 0..1 events (event_id)
```

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `content_type` | `NEWS`, `ANNOUNCEMENT`, `DEVOTIONAL`, `PAGE` |
| `content_status` | `DRAFT`, `SCHEDULED`, `PUBLISHED`, `ARCHIVED` |
| `content_revision_action` | `CREATED`, `UPDATED`, `PUBLISHED`, `SCHEDULED`, `SCHEDULE_CANCELLED`, `ARCHIVED`, `RESTORED`, `SEO_UPDATED` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `content_categories`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `name` | text | no | — | 2–80, unik case-insensitive |
| `slug` | text | no | — | unik, 2–80, kebab-case |
| `description` | text | yes | null | maks 200 |
| `sort_order` | integer | no | 0 | 0–999 |
| `is_active` | boolean | no | true | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |
| `created_by` | uuid | yes | null | FK `users.id` |
| `updated_by` | uuid | yes | null | FK `users.id` |

Constraint: `UNIQUE (slug)`, `UNIQUE (lower(name)) WHERE is_active`, `CHECK (sort_order BETWEEN 0 AND 999)`.
Index: `(is_active, sort_order)`.
Hapus: `RESTRICT` bila dipakai konten; nonaktifkan sebagai gantinya.

## 4. `content_tags`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `name` | text | no | — | 1–40 |
| `slug` | text | no | — | unik, 1–40 |
| `created_at` | timestamptz | no | `now()` | |

Constraint: `UNIQUE (slug)`, `UNIQUE (lower(name))`.
Hapus: `RESTRICT` bila sudah dipakai; tidak ada endpoint hapus massal.

## 5. `content`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `type` | text | no | — | `content_type` |
| `category_id` | uuid | no | — | FK `content_categories.id` `RESTRICT` |
| `title` | text | no | — | 5–150 |
| `slug` | text | no | — | unik global, 3–120 |
| `excerpt` | text | yes | null | maks 300 |
| `body` | text | no | — | Markdown, 50–50.000 |
| `status` | text | no | `DRAFT` | `content_status` |
| `event_id` | uuid | yes | null | FK `events.id` `SET NULL` |
| `is_featured` | boolean | no | false | tampil di homepage |
| `meta_title` | text | yes | null | maks 60 |
| `meta_description` | text | yes | null | maks 160 |
| `og_title` | text | yes | null | maks 70 |
| `og_description` | text | yes | null | maks 200 |
| `og_image_url` | text | yes | null | URL media 16:9 |
| `scheduled_at` | timestamptz | yes | null | wajib untuk `SCHEDULED` |
| `published_at` | timestamptz | yes | null | |
| `archived_at` | timestamptz | yes | null | |
| `archive_reason` | text | yes | null | 10–300 |
| `published_by` | uuid | yes | null | FK `users.id` |
| `created_by` | uuid | no | — | FK `users.id` |
| `updated_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (slug)`.
- `CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) BETWEEN 3 AND 120)`.
- `CHECK (char_length(title) BETWEEN 5 AND 150)`.
- `CHECK (char_length(body) BETWEEN 50 AND 50000)`.
- `CHECK (status IN ('DRAFT','SCHEDULED','PUBLISHED','ARCHIVED'))`.
- `CHECK (status <> 'SCHEDULED' OR scheduled_at IS NOT NULL)`.
- `CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL)`.
- `CHECK (status <> 'ARCHIVED' OR (archived_at IS NOT NULL AND length(archive_reason) >= 10))`.
- `CHECK (scheduled_at IS NULL OR published_at IS NULL OR scheduled_at <= published_at)`.

Index:

- `(status, published_at DESC) WHERE status = 'PUBLISHED'` — daftar publik.
- `(type, status, published_at DESC)`.
- `(category_id, status)`.
- `(event_id) WHERE event_id IS NOT NULL`.
- `lower(title)` untuk pencarian; pertimbangkan `pg_trgm` bila volume > 5.000.
- `(scheduled_at) WHERE status = 'SCHEDULED'` — job penerbitan.

Aturan:

- Slug immutable setelah `PUBLISHED` (trigger/service).
- `published_at` diisi saat publish; saat job, nilainya `scheduled_at`.
- Edit `PUBLISHED` tidak mengubah `published_at`.
- `ARCHIVED` terminal.
- Tidak ada hard delete.

## 6. `content_tag_assignments`

| Kolom | Tipe | Null | Default |
| :--- | :--- | :--- | :--- |
| `content_id` | uuid | no | — |
| `tag_id` | uuid | no | — |

PK gabungan `(content_id, tag_id)`; FK `content_id` `RESTRICT`, `tag_id` `RESTRICT`.
Index `(tag_id, content_id)`.
Maksimum 10 baris per konten ditegakkan service dalam transaksi.

## 7. `content_media`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `content_id` | uuid | no | — | FK `content.id` `RESTRICT` |
| `is_cover` | boolean | no | false | satu per konten |
| `storage_key` | text | no | — | `public/content/yyyy/mm/uuid.ext` |
| `public_id` | text | yes | null | ID Cloudinary |
| `url` | text | no | — | HTTPS |
| `alt_text` | text | no | — | 5–150 |
| `caption` | text | yes | null | maks 200 |
| `mime_type` | text | no | — | allowlist |
| `size_bytes` | integer | no | — | 1–5.242.880 |
| `width` | integer | no | — | 300–6000 |
| `height` | integer | no | — | 300–6000 |
| `aspect_ratio` | numeric(5,4) | no | — | 0.75–3.0 |
| `sort_order` | smallint | no | 0 | 0–9 |
| `consent_confirmed` | boolean | no | false | wajib bila ada anak |
| `deleted_at` | timestamptz | yes | null | soft delete |
| `created_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (storage_key)`, `UNIQUE (public_id) WHERE public_id IS NOT NULL`.
- `UNIQUE (content_id) WHERE is_cover AND deleted_at IS NULL` — satu cover aktif.
- `CHECK (mime_type IN ('image/jpeg','image/png','image/webp'))`.
- `CHECK (size_bytes BETWEEN 1 AND 5242880)`.
- `CHECK (width BETWEEN 300 AND 6000 AND height BETWEEN 300 AND 6000)`.
- `CHECK (aspect_ratio > 0)`.
- `CHECK (sort_order BETWEEN 0 AND 9)`.
- Cover harus 16:9 (1.7778 ± 0.0178); dicek service dan trigger.
- Media non-cover rasio bebas antara 0.75 dan 3.0.

Index `(content_id, deleted_at, sort_order)`.
Soft delete agar snapshot revisi tetap menunjuk media yang pernah ada. File Cloudinary dihapus setelah 30 hari oleh job retensi; baris tetap untuk audit.

## 8. `content_revisions`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `content_id` | uuid | no | — | FK `content.id` `RESTRICT` |
| `revision_number` | integer | no | — | mulai 1, unik per konten |
| `action` | text | no | — | `content_revision_action` |
| `snapshot` | jsonb | no | — | snapshot lengkap |
| `changed_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |

Constraint: `UNIQUE (content_id, revision_number)`; `CHECK (revision_number >= 1)`.
Index `(content_id, revision_number DESC)`.
Tidak ada update/delete; trigger `immutable_content_revision`.

Format `snapshot`:

```json
{
  "type": "NEWS",
  "categoryId": "...",
  "title": "Ibadah Minggu Advent",
  "slug": "ibadah-minggu-advent",
  "excerpt": "Ringkasan...",
  "body": "Markdown...",
  "eventId": null,
  "tagIds": ["..."],
  "coverMediaId": "...",
  "mediaIds": ["..."],
  "metaTitle": null,
  "metaDescription": null,
  "ogTitle": null,
  "ogDescription": null,
  "ogImageUrl": null,
  "isFeatured": false,
  "status": "DRAFT"
}
```

## 9. Aturan publikasi

- Konten publik: `status = 'PUBLISHED' AND published_at <= now()`; `ARCHIVED` mengembalikan 410 pada URL yang pernah ada.
- Job `publish-scheduled-content` berjalan setiap menit, mengambil maksimal 100 baris `SCHEDULED` yang jatuh tempo dengan `FOR UPDATE SKIP LOCKED`, lalu memperbarui status dan `published_at`.
- Cache publik: tag `content`, `content:{slug}`, `content:list:{type}`. Invalidasi pada create/update/publish/archive.
- Sitemap memuat `NEWS`, `DEVOTIONAL`, `PAGE` terbit; `ANNOUNCEMENT` tidak masuk sitemap.

## 10. Seed

| Tabel | Nilai |
| :--- | :--- |
| `content_categories` | `Berita` (`berita`), `Pengumuman` (`pengumuman`), `Renungan` (`renungan`), `Halaman` (`halaman`) |
| `content_tags` | `ibadah`, `pelayanan`, `komisi`, `acara`, `renungan` |

Seed idempotent `ON CONFLICT (slug) DO NOTHING`.

## 11. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| `content`, `content_revisions` | permanen |
| `content_media` metadata | permanen (file 30 hari setelah soft delete) |
| `content_tag_assignments` | mengikuti konten/tag |
| Audit log | 5 tahun |

## 12. Catatan migrasi

1. `content_categories`, `content_tags`.
2. `content` setelah tabel `events` tersedia.
3. `content_tag_assignments`, `content_media`.
4. `content_revisions` dan trigger append-only.
5. Seed kategori/tag.
6. Index pencarian dan job penerbitan.
