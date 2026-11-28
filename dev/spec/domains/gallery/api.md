# Gallery — API

Kontrak endpoint galeri. Path CMS relatif terhadap `/api/v1`; endpoint publik di `/api/v1/public`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/gallery` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/gallery` | `gallery.read` | Daftar foto CMS |
| POST | `/gallery` | `gallery.upload` | Unggah satu foto |
| GET | `/gallery/:id` | `gallery.read` | Detail foto |
| PATCH | `/gallery/:id` | `gallery.update` | Ubah metadata/status |
| DELETE | `/gallery/:id` | `gallery.delete` | Soft delete |
| GET | `/public/gallery` | publik | Daftar foto terbit |
| GET | `/public/gallery/:slug` | publik | Detail foto terbit |

## 2. Objek foto

```json
{
  "id": "0193f2c4-4444-7000-8000-000000000001",
  "title": "Baptisan Jemaat",
  "slug": "baptisan-jemaat",
  "description": "Dokumentasi baptisan pada ibadah Minggu.",
  "documentationDate": "2026-11-23",
  "altText": "Pendeta membaptis seorang anggota jemaat",
  "width": 2000,
  "height": 2000,
  "aspectRatio": 1,
  "sortOrder": 0,
  "isPublished": true,
  "publishedAt": "2026-11-24T08:00:00+07:00",
  "consentConfirmed": true,
  "image": {
    "url": "https://res.cloudinary.com/demo/image/upload/v1/public/gallery/2026/11/uuid.jpg",
    "thumb": "https://res.cloudinary.com/demo/image/upload/w_400,h_400,c_fill/v1/public/gallery/2026/11/uuid.jpg",
    "card": "https://res.cloudinary.com/demo/image/upload/w_800,h_800,c_fill/v1/public/gallery/2026/11/uuid.jpg",
    "detail": "https://res.cloudinary.com/demo/image/upload/w_1200,h_1200,c_fill/v1/public/gallery/2026/11/uuid.jpg",
    "og": "https://res.cloudinary.com/demo/image/upload/w_1200,h_1200,c_fill/v1/public/gallery/2026/11/uuid.jpg"
  },
  "uploadedBy": { "id": "...", "fullName": "Pengelola Konten" },
  "createdAt": "2026-11-24T07:59:00+07:00",
  "updatedAt": "2026-11-24T08:00:00+07:00"
}
```

## 3. CMS

### GET `/gallery`

Query: `search` (judul/deskripsi), `dateFrom`, `dateTo`, `isPublished`, `sort` (`documentationDate`,`createdAt`,`title`), `order`, `page`, `limit` (default 24, maks 100).

Respons `200` koleksi ringkas: `id`, `title`, `slug`, `documentationDate`, `isPublished`, `image.thumb`, `createdAt`.

### POST `/gallery`

`multipart/form-data`:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :--- | :--- |
| `file` | file | ya | jpg/jpeg/png/webp, maks 5 MB, 1:1, 300–6000 px |
| `title` | string | ya | 3–150 |
| `slug` | string | tidak | otomatis dari judul; unik |
| `description` | string | tidak | maks 300 |
| `documentationDate` | date | ya | `YYYY-MM-DD`, tidak masa depan |
| `altText` | string | ya | 5–150 |
| `consentConfirmed` | boolean | kondisional | wajib bila foto memuat anak |
| `isPublished` | boolean | tidak | default true |
| `sortOrder` | integer | tidak | 0–999 |

Respons `201` objek foto. Header `Location: /api/v1/gallery/{id}`.

Error: 409 `GAL_SLUG_DUPLICATE`; 422 `GAL_DATE_FUTURE`, `GAL_CONSENT_REQUIRED`, `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE_NOT_ALLOWED`, `UPLOAD_CONTENT_MISMATCH`, `UPLOAD_IMAGE_DIMENSION_INVALID`, `UPLOAD_IMAGE_ASPECT_INVALID`; 503 `SERVICE_UNAVAILABLE`.

Catatan: satu request satu file. UI mengantrekan maksimal 10 file dan mengirim berurutan/paralel maksimal 3; kegagalan satu file tidak membatalkan file lain.

### GET `/gallery/:id`

Respons `200` objek lengkap. 404 `GAL_NOT_FOUND` bila tidak ada atau `deleted_at` terisi.

### PATCH `/gallery/:id`

Body parsial:

```json
{
  "title": "Baptisan Jemaat",
  "slug": "baptisan-jemaat-2026",
  "description": "Dokumentasi baptisan.",
  "documentationDate": "2026-11-23",
  "altText": "Pendeta membaptis anggota jemaat",
  "isPublished": false,
  "sortOrder": 2,
  "expectedUpdatedAt": "2026-11-24T08:00:00+07:00"
}
```

Respons `200`. Mengubah `isPublished` true → false menghapus dari publik; false → true mengisi `publishedAt` bila masih null.

Error: 409 `GAL_SLUG_DUPLICATE`, `GAL_STALE_DATA`, `GAL_DELETED`; 422 `GAL_DATE_FUTURE`, `VALIDATION_ERROR`.

### DELETE `/gallery/:id`

Body: `{ "reason": "Foto duplikat" }` (opsional, maks 300). Respons `204`. Soft delete; file dihapus setelah 30 hari. Request berulang → 204 idempoten.

## 4. Publik

### GET `/api/v1/public/gallery`

Query:

| Param | Aturan |
| :--- | :--- |
| `search` | judul/deskripsi, maks 100 |
| `dateFrom`, `dateTo` | `YYYY-MM-DD`, inklusif |
| `page` | default 1 |
| `limit` | default 12, maks 24 |

Respons `200`:

```json
{
  "data": [
    {
      "title": "Baptisan Jemaat",
      "slug": "baptisan-jemaat",
      "description": "Dokumentasi baptisan pada ibadah Minggu.",
      "documentationDate": "2026-11-23",
      "altText": "Pendeta membaptis seorang anggota jemaat",
      "width": 2000,
      "height": 2000,
      "image": {
        "card": "https://.../w_800,h_800/...",
        "detail": "https://.../w_1200,h_1200/..."
      }
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 37, "totalPages": 4 }
}
```

Hanya `is_published = true AND deleted_at IS NULL`. Urutan `sort_order ASC, documentation_date DESC, created_at DESC`. Cache `public, s-maxage=60, stale-while-revalidate=300`, tag `gallery`.

### GET `/api/v1/public/gallery/:slug`

Respons `200`:

```json
{
  "data": {
    "title": "Baptisan Jemaat",
    "slug": "baptisan-jemaat",
    "description": "Dokumentasi baptisan pada ibadah Minggu.",
    "documentationDate": "2026-11-23",
    "altText": "Pendeta membaptis seorang anggota jemaat",
    "image": {
      "detail": "https://.../w_1200,h_1200/...",
      "og": "https://.../w_1200,h_1200/..."
    },
    "seo": {
      "title": "Baptisan Jemaat — Galeri",
      "description": "Dokumentasi baptisan pada ibadah Minggu.",
      "ogImage": "https://.../w_1200,h_1200/..."
    }
  }
}
```

Error: 404 bila tidak ada, tidak terbit, atau terhapus.

## 5. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Query/body tidak valid |
| 403 | `FORBIDDEN` | Tanpa permission |
| 404 | `GAL_NOT_FOUND` | Foto tidak ada |
| 409 | `GAL_SLUG_DUPLICATE`, `GAL_STALE_DATA`, `GAL_DELETED` | Konflik |
| 410 | `GAL_DELETED` | Detail foto terhapus |
| 422 | `GAL_DATE_FUTURE`, `GAL_CONSENT_REQUIRED`, `UPLOAD_*` | Validasi |
| 429 | `RATE_LIMITED` | Upload/publik |
| 503 | `SERVICE_UNAVAILABLE` | Cloudinary gagal |

## 6. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Upload | 20/jam per akun |
| Mutasi metadata | 120/jam per akun |
| Baca publik | 240/menit per IP |
| Detail publik | 240/menit per IP |
