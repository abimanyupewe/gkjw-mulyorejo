# FAQ — API

Kontrak endpoint FAQ. Path CMS relatif terhadap `/api/v1`; endpoint publik di `/api/v1/public`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/faq` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/faq` | `faq.read` | Daftar FAQ CMS |
| POST | `/faq` | `faq.manage` | Buat FAQ `DRAFT` |
| GET | `/faq/:id` | `faq.read` | Detail FAQ |
| PATCH | `/faq/:id` | `faq.manage` | Ubah FAQ |
| POST | `/faq/:id/publish` | `faq.publish` | Terbitkan |
| POST | `/faq/:id/archive` | `faq.publish` | Arsipkan |
| GET | `/faq/:id/revisions` | `faq.read` | Riwayat revisi |
| GET | `/faq/:id/revisions/:revisionId` | `faq.read` | Snapshot revisi |
| POST | `/faq/:id/revisions/:revisionId/restore` | `faq.publish` | Pulihkan revisi |
| GET | `/faq/categories` | `faq.read` | Daftar kategori |
| POST | `/faq/categories` | `faq.manage` | Buat kategori |
| PATCH | `/faq/categories/:id` | `faq.manage` | Ubah kategori |
| DELETE | `/faq/categories/:id` | `faq.manage` | Hapus kategori kosong |
| GET | `/public/faq` | publik | FAQ terbit dikelompokkan |
| GET | `/public/faq/featured` | publik | Maksimal 5 unggulan |

## 2. Objek FAQ

```json
{
  "id": "0193f2c4-5555-7000-8000-000000000001",
  "category": { "id": "...", "name": "Keanggotaan", "slug": "keanggotaan" },
  "question": "Bagaimana cara menjadi anggota jemaat?",
  "answerHtml": "<p>Hubungi sekretariat...</p>",
  "answerText": "Hubungi sekretariat...",
  "status": "PUBLISHED",
  "isFeatured": true,
  "featuredOrder": 0,
  "publishedAt": "2026-11-20T09:00:00+07:00",
  "archivedAt": null,
  "archiveReason": null,
  "createdBy": { "id": "...", "fullName": "Pengelola Konten" },
  "updatedAt": "2026-11-20T09:00:00+07:00",
  "revisionNumber": 2
}
```

## 3. FAQ CMS

### GET `/faq`

Query: `categoryId`, `status` (multi), `isFeatured`, `search` (pertanyaan/jawaban), `sort` (`updatedAt`,`publishedAt`,`question`), `order`, `page`, `limit` (default 20, maks 100).

Respons koleksi ringkas: `id`, `question`, `category`, `status`, `isFeatured`, `publishedAt`, `updatedAt`.

### POST `/faq`

```json
{
  "categoryId": "0193f2c4-6666-7000-8000-000000000001",
  "question": "Bagaimana cara menjadi anggota jemaat?",
  "answerHtml": "<p>Hubungi sekretariat gereja...</p>",
  "isFeatured": false
}
```

Respons `201` objek `DRAFT`, `revisionNumber: 1`.

Error: 409 `FAQ_STALE_DATA`; 422 `FAQ_CATEGORY_INACTIVE`, `FAQ_QUESTION_TOO_LONG`, `FAQ_ANSWER_TOO_LONG`, `FAQ_IMAGE_NOT_ALLOWED`, `FAQ_EMBED_NOT_ALLOWED`, `VALIDATION_ERROR`.

### GET `/faq/:id`

Respons `200` objek lengkap + `revisionNumber`.

### PATCH `/faq/:id`

Body parsial: `categoryId`, `question`, `answerHtml`, `isFeatured`, `featuredOrder`, `expectedUpdatedAt`.

Bila status `PUBLISHED`, wajib `faq.publish`. Server menghitung ulang `answerText` setelah sanitasi.

Error: 403 `FAQ_PUBLISH_PERMISSION_REQUIRED`; 409 `FAQ_ARCHIVED`, `FAQ_STALE_DATA`; 422 `FAQ_FEATURED_LIMIT`, `FAQ_FEATURED_REQUIRES_PUBLISHED`.

### POST `/faq/:id/publish`

Body: `{ "expectedUpdatedAt": "..." }`. Respons `200` objek `PUBLISHED`.

Error: 422 `FAQ_CATEGORY_INACTIVE`, `FAQ_ANSWER_REQUIRED`, `FAQ_FEATURED_LIMIT`; 409 `FAQ_ARCHIVED`, `FAQ_INVALID_TRANSITION`.

### POST `/faq/:id/archive`

Body: `{ "reason": "Pertanyaan tidak relevan lagi", "expectedUpdatedAt": "..." }`. Respons `200`.

Error: 422 `FAQ_ARCHIVE_REASON_REQUIRED`; 409 `FAQ_INVALID_TRANSITION`.

### GET `/faq/:id/revisions`

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "revisionNumber": 2,
      "action": "PUBLISHED",
      "changedBy": { "id": "...", "fullName": "Pengelola Konten" },
      "createdAt": "2026-11-20T09:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 2, "totalPages": 1 }
}
```

### GET `/faq/:id/revisions/:revisionId`

Respons snapshot lengkap.

### POST `/faq/:id/revisions/:revisionId/restore`

Body: `{ "expectedUpdatedAt": "..." }`. Membuat revisi baru dari snapshot lama; respons `200` objek terbaru. Jika FAQ `PUBLISHED`, langsung tampil setelah invalidasi. Jika `ARCHIVED` → 409 `FAQ_ARCHIVED`.

## 4. Kategori

### GET `/faq/categories`

Query: `isActive`, `search`, `page`, `limit`. Respons `id`, `name`, `slug`, `description`, `sortOrder`, `isActive`, `faqCount`, `publishedCount`.

### POST `/faq/categories`

Body: `name`, `slug`, `description`, `sortOrder`, `isActive`. Error 409 `FAQ_SLUG_DUPLICATE`; 422 `VALIDATION_ERROR`.

### PATCH `/faq/categories/:id`

Body parsial. Menonaktifkan kategori tidak menghapus FAQ; FAQ hilang dari publik.

### DELETE `/faq/categories/:id`

Respons `204` bila tidak punya FAQ. Jika masih dipakai → 409 `FAQ_CATEGORY_IN_USE`. Tidak ada hapus massal.

## 5. Publik

### GET `/api/v1/public/faq`

Query: `search` (maks 100), `category` (slug), `page`, `limit`.

Respons `200`:

```json
{
  "data": [
    {
      "category": { "name": "Keanggotaan", "slug": "keanggotaan" },
      "items": [
        {
          "id": "...",
          "question": "Bagaimana cara menjadi anggota jemaat?",
          "answerHtml": "<p>Hubungi sekretariat...</p>",
          "publishedAt": "2026-11-20T09:00:00+07:00",
          "anchor": "faq-0193f2c4-5555-7000-8000-000000000001"
        }
      ]
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 12, "totalPages": 1 }
}
```

Hanya kategori aktif dan FAQ `PUBLISHED`. Kategori tanpa item tidak disertakan. Urutan kategori `sortOrder`, item `publishedAt DESC`.

Cache `public, s-maxage=300, stale-while-revalidate=600`, tag `faq`.

### GET `/api/v1/public/faq/featured`

Respons maksimal 5 item:

```json
{
  "data": [
    {
      "id": "...",
      "question": "...",
      "answerHtml": "<p>...</p>",
      "category": { "name": "Umum", "slug": "umum" }
    }
  ]
}
```

Hanya `is_featured = true AND status = 'PUBLISHED'`; urut `featured_order`. Cache tag `faq:homepage`.

## 6. Sanitasi

| Input | Perilaku |
| :--- | :--- |
| `answerHtml` | Sanitasi allowlist server; hasil disimpan |
| `answerText` | Dihitung server; klien tidak dapat mengirim |
| `<img>`, `<iframe>`, `<object>`, `<embed>`, `<script>`, `<style>` | Ditolak 422 |
| Atribut `style`, `class`, `on*` | Dihapus |
| `a[href]` | Hanya http/https/mailto; `rel` ditambahkan |
| Teks kosong setelah sanitasi | 422 `FAQ_ANSWER_REQUIRED` |

## 7. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body/query tidak valid |
| 403 | `FAQ_PUBLISH_PERMISSION_REQUIRED`, `FORBIDDEN` | Edit terbit tanpa izin |
| 404 | `FAQ_NOT_FOUND`, `FAQ_CATEGORY_NOT_FOUND` | Tidak ada |
| 409 | `FAQ_CATEGORY_IN_USE`, `FAQ_ARCHIVED`, `FAQ_INVALID_TRANSITION`, `FAQ_STALE_DATA`, `FAQ_SLUG_DUPLICATE` | Konflik |
| 422 | `FAQ_*`, `UPLOAD_*` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak request |
| 500 | `INTERNAL_ERROR` | Kegagalan sistem |

## 8. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Mutasi FAQ | 60/menit per akun |
| Baca publik | 240/menit per IP |
