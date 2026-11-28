# FAQ — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/faq` · **Terakhir diperbarui:** 2026-11-28

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `faq_categories` | Kategori dan urutan tampilan |
| `faqs` | Pertanyaan, jawaban tersanitasi, status, unggulan |
| `faq_revisions` | Snapshot revisi append-only |

Relasi:

```text
faq_categories 1 ─── n faqs 1 ─── n faq_revisions
```

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `faq_status` | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `faq_revision_action` | `CREATED`, `UPDATED`, `PUBLISHED`, `ARCHIVED`, `RESTORED` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `faq_categories`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `name` | text | no | — | 2–80, unik case-insensitive |
| `slug` | text | no | — | unik, 2–80, kebab-case |
| `description` | text | yes | null | maks 200 |
| `sort_order` | integer | no | 0 | 0–999 |
| `is_active` | boolean | no | true | |
| `created_by` | uuid | no | — | FK `users.id` |
| `updated_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (slug)`.
- `UNIQUE (lower(name))`.
- `CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) BETWEEN 2 AND 80)`.
- `CHECK (char_length(name) BETWEEN 2 AND 80)`.
- `CHECK (description IS NULL OR char_length(description) <= 200)`.
- `CHECK (sort_order BETWEEN 0 AND 999)`.

Index: `(is_active, sort_order)`.

Hapus: `RESTRICT` bila masih dipakai `faqs`; nonaktifkan sebagai gantinya. Kategori nonaktif tidak tampil publik.

## 4. `faqs`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `category_id` | uuid | no | — | FK `faq_categories.id` `RESTRICT` |
| `question` | text | no | — | 5–150 |
| `answer_html` | text | no | — | HTML tersanitasi |
| `answer_text` | text | no | — | teks polos, 20–500 |
| `status` | text | no | `DRAFT` | `DRAFT`/`PUBLISHED`/`ARCHIVED` |
| `is_featured` | boolean | no | false | homepage |
| `featured_order` | smallint | yes | null | 0–4 |
| `published_at` | timestamptz | yes | null | |
| `published_by` | uuid | yes | null | FK `users.id` |
| `archived_at` | timestamptz | yes | null | |
| `archive_reason` | text | yes | null | 10–300 |
| `created_by` | uuid | no | — | FK `users.id` |
| `updated_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (status IN ('DRAFT','PUBLISHED','ARCHIVED'))`.
- `CHECK (char_length(question) BETWEEN 5 AND 150)`.
- `CHECK (char_length(answer_text) BETWEEN 20 AND 500)`.
- `CHECK (answer_html <> '')`.
- `CHECK (is_featured = false OR status = 'PUBLISHED')`.
- `CHECK (is_featured = false OR (featured_order IS NOT NULL AND featured_order BETWEEN 0 AND 4))`.
- `CHECK (is_featured = true OR featured_order IS NULL)`.
- `UNIQUE (featured_order) WHERE is_featured`.
- `CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL)`.
- `CHECK (status <> 'ARCHIVED' OR (archived_at IS NOT NULL AND length(archive_reason) >= 10))`.
- `CHECK (answer_html !~* '<(script|style|iframe|object|embed|img)')` — pertahanan tambahan; sanitizer tetap wajib.

Index:

- `(status, category_id, published_at DESC) WHERE status = 'PUBLISHED'` — daftar publik.
- `(is_featured, featured_order) WHERE is_featured AND status = 'PUBLISHED'` — homepage.
- `(category_id, status)`.
- `lower(question)`, `lower(answer_text)` dengan `pg_trgm` bila pencarian publik > 5.000 FAQ.

Aturan:

- `published_at` diisi saat `DRAFT` → `PUBLISHED`; tidak berubah saat edit.
- `answer_text` dihasilkan server dari `answer_html` setelah sanitasi; klien tidak mengirim `answer_text`.
- Sanitizer allowlist: `strong`, `b`, `em`, `i`, `p`, `br`, `ul`, `ol`, `li`, `a[href]`.
- Tag lain dihapus; atribut selain `href` pada `a` dihapus; `href` hanya http/https/mailto.
- Tambahkan `rel="noopener noreferrer"` untuk link eksternal saat render.
- Maksimal 5 FAQ unggulan; trigger `faq_featured_limit` menghitung baris `is_featured`.
- Revisi append-only; tidak ada delete FAQ.

## 5. `faq_revisions`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `faq_id` | uuid | no | — | FK `faqs.id` `RESTRICT` |
| `revision_number` | integer | no | — | mulai 1 |
| `action` | text | no | — | `faq_revision_action` |
| `snapshot` | jsonb | no | — | snapshot lengkap |
| `changed_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |

Constraint: `UNIQUE (faq_id, revision_number)`; `CHECK (revision_number >= 1)`.
Index `(faq_id, revision_number DESC)`.
Trigger `faq_revision_immutable` menolak update/delete.

Format snapshot:

```json
{
  "categoryId": "...",
  "question": "Bagaimana cara menjadi anggota?",
  "answerHtml": "<p>...</p>",
  "answerText": "...",
  "status": "PUBLISHED",
  "isFeatured": true,
  "featuredOrder": 0
}
```

## 6. Query publik

```sql
SELECT c.id AS category_id, c.name, c.slug, c.sort_order,
       f.id, f.question, f.answer_html, f.published_at, f.is_featured
FROM faq_categories c
JOIN faqs f ON f.category_id = c.id
WHERE c.is_active = true
  AND f.status = 'PUBLISHED'
  AND ($1::text IS NULL OR f.question ILIKE '%' || $1 || '%' OR f.answer_text ILIKE '%' || $1 || '%')
ORDER BY c.sort_order ASC, f.published_at DESC, f.id;
```

Homepage:

```sql
SELECT id, question, answer_html
FROM faqs
WHERE status = 'PUBLISHED' AND is_featured = true
ORDER BY featured_order ASC
LIMIT 5;
```

## 7. Seed

Kategori:

| Nama | Slug | Urutan |
| :--- | :--- | :--- |
| Umum | `umum` | 0 |
| Ibadah | `ibadah` | 1 |
| Keanggotaan | `keanggotaan` | 2 |
| Pelayanan | `pelayanan` | 3 |

FAQ contoh hanya untuk development (`prisma/seed/dev`), tidak untuk production. Seed idempotent `ON CONFLICT (slug) DO NOTHING`.

## 8. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| `faqs`, `faq_revisions` | permanen |
| `faq_categories` | permanen; nonaktif bukan hapus |
| Audit log | 5 tahun |

Audit: `FAQ_CREATED`, `FAQ_UPDATED`, `FAQ_PUBLISHED`, `FAQ_ARCHIVED`, `FAQ_REVISION_RESTORED`, `FAQ_CATEGORY_*`.

## 9. Migrasi

1. `faq_categories`.
2. `faqs` + trigger featured limit.
3. `faq_revisions` + trigger immutable.
4. Index publik/pencarian.
5. Seed kategori.
