# Content — API

Kontrak endpoint domain konten. Path relatif terhadap `/api/v1`; endpoint publik berada di `/api/v1/public`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/content` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/content` | `content.read` | Daftar konten CMS |
| POST | `/content` | `content.create` | Buat konten `DRAFT` |
| GET | `/content/:id` | `content.read` | Detail konten |
| PATCH | `/content/:id` | `content.update` | Ubah konten |
| GET | `/content/:id/preview` | `content.read` | Render preview |
| POST | `/content/:id/publish` | `content.publish` | Terbitkan |
| POST | `/content/:id/schedule` | `content.publish` | Jadwalkan |
| POST | `/content/:id/cancel-schedule` | `content.publish` | Batalkan jadwal |
| POST | `/content/:id/archive` | `content.archive` | Arsipkan |
| GET | `/content/:id/revisions` | `content.read` | Riwayat revisi |
| POST | `/content/:id/revisions/:revisionId/restore` | `content.archive` | Pulihkan revisi |
| POST | `/content/:id/media` | `content.create` | Unggah media |
| PATCH | `/content/:id/media/:mediaId` | `content.update` | Ubah metadata media |
| DELETE | `/content/:id/media/:mediaId` | `content.update` | Hapus media |
| POST | `/content/:id/media/:mediaId/cover` | `content.update` | Jadikan cover |
| GET | `/content/categories` | `content.read` | Daftar kategori |
| POST | `/content/categories` | `content.update` | Buat kategori |
| PATCH | `/content/categories/:id` | `content.update` | Ubah kategori |
| GET | `/content/tags` | `content.read` | Daftar tag |
| POST | `/content/tags` | `content.update` | Buat tag |
| GET | `/public/content` | publik | Daftar konten terbit |
| GET | `/public/content/:slug` | publik | Detail konten terbit |

## 2. Objek konten

```json
{
  "id": "0193f2c4-1111-7000-8000-000000000001",
  "type": "NEWS",
  "status": "PUBLISHED",
  "title": "Ibadah Minggu Advent",
  "slug": "ibadah-minggu-advent",
  "excerpt": "Jemaat berkumpul dalam ibadah Advent pertama.",
  "body": "Markdown isi konten...",
  "category": { "id": "...", "name": "Berita", "slug": "berita" },
  "tags": [{ "id": "...", "name": "ibadah", "slug": "ibadah" }],
  "event": { "id": "...", "title": "Ibadah Advent", "startAt": "2026-12-06T08:00:00+07:00" },
  "isFeatured": true,
  "cover": {
    "id": "...",
    "url": "https://cdn.example.com/public/content/2026/11/uuid.jpg",
    "altText": "Jemaat beribadah",
    "width": 1600,
    "height": 900
  },
  "seo": {
    "metaTitle": "Ibadah Minggu Advent",
    "metaDescription": "Jemaat berkumpul dalam ibadah Advent pertama.",
    "ogTitle": null,
    "ogDescription": null,
    "ogImageUrl": null
  },
  "scheduledAt": null,
  "publishedAt": "2026-11-27T09:00:00+07:00",
  "archivedAt": null,
  "publishedBy": { "id": "...", "fullName": "Pengelola Konten" },
  "createdAt": "2026-11-26T10:00:00+07:00",
  "updatedAt": "2026-11-27T09:00:00+07:00"
}
```

## 3. Konten CMS

### GET `/content`

Query: `type`, `status` (multi), `categoryId`, `tagId`, `eventId`, `search` (judul/slug), `dateFrom`, `dateTo`, `isFeatured`, `sort` (`updatedAt`,`publishedAt`,`title`), `order`, `page`, `limit`.

Respons `200` koleksi ringkas: `id`, `type`, `status`, `title`, `slug`, `category`, `cover`, `publishedAt`, `updatedAt`.

### POST `/content`

Body:

```json
{
  "type": "NEWS",
  "categoryId": "0193f2c4-2222-7000-8000-000000000001",
  "title": "Ibadah Minggu Advent",
  "slug": "ibadah-minggu-advent",
  "excerpt": "Jemaat berkumpul dalam ibadah Advent pertama.",
  "body": "Isi konten dalam Markdown...",
  "eventId": null,
  "tagIds": ["0193f2c4-3333-7000-8000-000000000001"],
  "isFeatured": false
}
```

Respons `201` objek `DRAFT`, `revisionNumber: 1`.

Error: 409 `CNT_SLUG_DUPLICATE`; 422 `CNT_CATEGORY_INACTIVE`, `CNT_TAG_LIMIT`, `VALIDATION_ERROR`.

### GET `/content/:id`

Respons `200` objek lengkap dengan `seo`, `media`, `revisionNumber`.

### PATCH `/content/:id`

Body parsial; wajib `expectedUpdatedAt`. Bila status `PUBLISHED`, permission `content.publish` juga diperlukan.

Error: 403 `CNT_PUBLISH_PERMISSION_REQUIRED`; 409 `CNT_ARCHIVED`, `CNT_STALE_DATA`; 422 `CNT_SLUG_IMMUTABLE`.

### GET `/content/:id/preview`

Respons `200`:

```json
{
  "data": {
    "html": "<article>...</article>",
    "renderedAt": "2026-11-27T09:00:00+07:00"
  }
}
```

Preview memakai sanitizer yang sama dengan publik; tidak di-cache publik.

### POST `/content/:id/publish`

Body: `{ "expectedUpdatedAt": "...", "publishedAt": null }`.

`publishedAt` opsional; bila diisi harus sekarang atau masa lalu (maks 30 hari). Respons `200` objek `PUBLISHED`.

Error: 422 `CNT_BODY_REQUIRED`, `CNT_COVER_REQUIRED` (NEWS); 409 `CNT_ARCHIVED`, `CNT_INVALID_TRANSITION`.

### POST `/content/:id/schedule`

Body: `{ "scheduledAt": "2026-12-01T08:00:00+07:00", "expectedUpdatedAt": "..." }`.

Respons `200` status `SCHEDULED`. Error: 422 `CNT_SCHEDULE_TOO_SOON`, `CNT_BODY_REQUIRED`.

### POST `/content/:id/cancel-schedule`

Body: `{ "expectedUpdatedAt": "..." }`. Respons `200` status `DRAFT`.

### POST `/content/:id/archive`

Body:

```json
{
  "reason": "Konten sudah tidak relevan",
  "expectedUpdatedAt": "..."
}
```

Respons `200` status `ARCHIVED`. Error: 422 `CNT_ARCHIVE_REASON_REQUIRED`.

### GET `/content/:id/revisions`

Query: `page`, `limit`. Respons:

```json
{
  "data": [
    {
      "id": "...",
      "revisionNumber": 3,
      "action": "PUBLISHED",
      "changedBy": { "id": "...", "fullName": "Pengelola Konten" },
      "createdAt": "2026-11-27T09:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1 }
}
```

`GET /content/:id/revisions/:revisionId` mengembalikan `snapshot`.

### POST `/content/:id/revisions/:revisionId/restore`

Body: `{ "expectedUpdatedAt": "..." }`. Membuat revisi baru dengan snapshot lama; respons `200` objek terbaru. Bila konten `PUBLISHED`, wajib `content.publish`; bila `ARCHIVED` → 409.

## 4. Media

### POST `/content/:id/media`

`multipart/form-data`:

| Field | Tipe | Wajib | Catatan |
| :--- | :--- | :--- | :--- |
| `file` | file | ya | jpg/jpeg/png/webp, maks 5 MB |
| `altText` | string | ya | 5–150 |
| `caption` | string | tidak | maks 200 |
| `isCover` | boolean | tidak | default false |
| `consentConfirmed` | boolean | kondisional | wajib bila foto memuat anak |
| `sortOrder` | integer | tidak | 0–9 |

Respons `201` objek media. Error: `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE_NOT_ALLOWED`, `UPLOAD_CONTENT_MISMATCH`, `UPLOAD_IMAGE_DIMENSION_INVALID`, `UPLOAD_IMAGE_ASPECT_INVALID`, `CNT_MEDIA_LIMIT`.

### PATCH `/content/:id/media/:mediaId`

Body: `altText`, `caption`, `sortOrder`. Respons `200`.

### DELETE `/content/:id/media/:mediaId`

Respons `204`; media di-soft-delete dan file dihapus dari CDN setelah 30 hari. Cover otomatis berpindah ke media aktif berikutnya.

### POST `/content/:id/media/:mediaId/cover`

Menjadikan media sebagai cover; media cover lama otomatis tidak cover. Error 422 bila rasio bukan 16:9.

## 5. Kategori dan tag

### GET `/content/categories`

Query: `isActive`, `search`, `page`, `limit`. Respons koleksi `id`, `name`, `slug`, `description`, `sortOrder`, `isActive`, `contentCount`.

### POST `/content/categories`

Body: `name`, `slug`, `description`, `sortOrder`, `isActive`. Error 409 `CNT_SLUG_DUPLICATE`; 422 `VALIDATION_ERROR`.

### PATCH `/content/categories/:id`

Body parsial. Menonaktifkan kategori yang masih dipakai konten `DRAFT`/`SCHEDULED` → 409 `CNT_CATEGORY_IN_USE`.

### GET `/content/tags`

Query `search`, `page`, `limit`. Respons `id`, `name`, `slug`, `usageCount`.

### POST `/content/tags`

Body: `name`, `slug`. Tag duplikat mengembalikan 409 `CNT_SLUG_DUPLICATE`.

## 6. Publik

### GET `/api/v1/public/content`

Tanpa autentikasi. Query:

| Param | Aturan |
| :--- | :--- |
| `type` | `NEWS`, `ANNOUNCEMENT`, `DEVOTIONAL`, `PAGE`; default semua kecuali `PAGE` |
| `category` | slug kategori |
| `tag` | slug tag |
| `search` | judul/ringkasan, maks 100 |
| `featured` | boolean |
| `page`, `limit` | default 1, 9; maks 24 |

Respons `200` hanya `PUBLISHED` dengan `publishedAt <= now`:

```json
{
  "data": [
    {
      "title": "Ibadah Minggu Advent",
      "slug": "ibadah-minggu-advent",
      "excerpt": "Jemaat berkumpul dalam ibadah Advent pertama.",
      "type": "NEWS",
      "category": { "name": "Berita", "slug": "berita" },
      "cover": { "url": "...", "altText": "Jemaat beribadah" },
      "publishedAt": "2026-11-27T09:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 9, "total": 24, "totalPages": 3 }
}
```

Cache: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`; tag invalidasi dari CMS. Rate limit 120/menit per IP.

### GET `/api/v1/public/content/:slug`

Respons `200`:

```json
{
  "data": {
    "title": "Ibadah Minggu Advent",
    "slug": "ibadah-minggu-advent",
    "html": "<article>...</article>",
    "excerpt": "...",
    "type": "NEWS",
    "category": { "name": "Berita", "slug": "berita" },
    "tags": ["ibadah"],
    "cover": { "url": "...", "altText": "..." },
    "media": [],
    "event": null,
    "seo": {
      "title": "Ibadah Minggu Advent",
      "description": "Jemaat berkumpul...",
      "ogImage": "https://cdn.example.com/..."
    },
    "publishedAt": "2026-11-27T09:00:00+07:00",
    "updatedAt": "2026-11-27T09:00:00+07:00"
  }
}
```

Error: 404 bila tidak ada/draft/scheduled; 410 `CNT_GONE` bila `ARCHIVED`.

## 7. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Query/body tidak valid |
| 403 | `CNT_PUBLISH_PERMISSION_REQUIRED`, `FORBIDDEN` | Edit konten terbit tanpa izin |
| 404 | `CNT_NOT_FOUND` | Konten tidak ada |
| 409 | `CNT_SLUG_DUPLICATE`, `CNT_ARCHIVED`, `CNT_INVALID_TRANSITION`, `CNT_STALE_DATA`, `CNT_CATEGORY_IN_USE` | Konflik status/duplikat |
| 410 | `CNT_GONE` | Konten diarsipkan |
| 422 | `CNT_BODY_REQUIRED`, `CNT_COVER_REQUIRED`, `CNT_SCHEDULE_TOO_SOON`, `CNT_META_*`, `CNT_TAG_LIMIT`, `CNT_MEDIA_*`, `CNT_EVENT_CANCELLED`, `UPLOAD_*` | Aturan bisnis/validasi |
| 429 | `RATE_LIMITED` | Endpoint publik |
| 500 | `INTERNAL_ERROR` | Kegagalan sistem |

## 8. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Baca publik | 120/menit per IP |
| Mutasi CMS | 60/menit per akun |
| Upload media | 20/jam per akun |
| Preview | 60/menit per akun |
