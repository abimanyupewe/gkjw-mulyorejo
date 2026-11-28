# Documents — API

Kontrak endpoint dokumen. Path CMS relatif terhadap `/api/v1`; endpoint publik di `/api/v1/public`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/documents` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/documents` | `documents.read` | Daftar dokumen CMS |
| POST | `/documents` | `documents.upload` | Unggah dokumen + versi 1 |
| GET | `/documents/:id` | `documents.read` | Detail + versi |
| PATCH | `/documents/:id` | `documents.update` | Ubah metadata/visibilitas |
| POST | `/documents/:id/versions` | `documents.upload` | Unggah versi baru |
| GET | `/documents/:id/versions` | `documents.read` | Daftar versi |
| POST | `/documents/:id/versions/:versionId/download` | `documents.read` + `documents.private.read` | Signed URL versi |
| POST | `/documents/:id/download` | `documents.read` + `documents.private.read` | Signed URL current |
| POST | `/documents/:id/archive` | `documents.archive` | Arsipkan |
| POST | `/documents/:id/restore` | `documents.archive` | Pulihkan |
| GET | `/documents/number-rules` | `documents.read` | Format nomor |
| PATCH | `/documents/number-rules/:category` | `documents.number.manage` | Ubah format |
| GET | `/public/documents` | publik | Daftar dokumen publik |
| GET | `/public/documents/:id` | publik | Detail publik |
| GET | `/public/documents/:id/download` | publik | Unduh dengan attachment |

## 2. Objek dokumen CMS

```json
{
  "id": "0193f2c4-7777-7000-8000-000000000001",
  "documentNumber": "007/ADM/XI/2026",
  "category": "ADMINISTRASI",
  "title": "Surat Keputusan Majelis",
  "description": "Keputusan tentang jadwal pelayanan.",
  "documentDate": "2026-11-20",
  "visibility": "PRIVATE",
  "status": "ACTIVE",
  "tags": ["keputusan", "pelayanan"],
  "metadata": { "issuer": "Majelis" },
  "administrationId": null,
  "issuedAt": "2026-11-20T10:00:00+07:00",
  "archivedAt": null,
  "archiveReason": null,
  "currentVersion": {
    "id": "...",
    "versionNumber": 1,
    "originalFilename": "SK-Majelis.pdf",
    "mimeType": "application/pdf",
    "sizeBytes": 524288,
    "checksumSha256": "...",
    "changeNote": "Versi awal",
    "uploadedBy": { "id": "...", "fullName": "Sekretaris" },
    "createdAt": "2026-11-20T10:00:00+07:00"
  },
  "versionsCount": 1,
  "createdAt": "2026-11-20T10:00:00+07:00",
  "updatedAt": "2026-11-20T10:00:00+07:00"
}
```

## 3. Dokumen CMS

### GET `/documents`

Query: `category`, `visibility`, `status`, `search` (judul/nomor/deskripsi), `year`, `dateFrom`, `dateTo`, `tag`, `page`, `limit` (default 20, maks 100), `sort` (`documentDate`,`issuedAt`,`title`), `order`.

Respons koleksi ringkas: `id`, `documentNumber`, `category`, `title`, `visibility`, `status`, `documentDate`, `currentVersion.mimeType`, `currentVersion.sizeBytes`.

### POST `/documents`

`multipart/form-data`:

| Field | Tipe | Wajib | Aturan |
| :--- | :--- | :--- | :--- |
| `file` | file | ya | pdf/docx/xlsx, maks 20 MB |
| `title` | string | ya | 3–150 |
| `description` | string | tidak | maks 500 |
| `category` | enum | ya | 6 kategori |
| `documentDate` | date | ya | tidak masa depan |
| `visibility` | enum | tidak | default `PRIVATE` |
| `tags` | string/JSON | tidak | maks 10 |
| `metadata` | JSON string | kondisional | schema kategori |
| `administrationId` | uuid | tidak | harus ada |

Respons `201` objek dokumen + `Location`. Nomor dibuat server.

Error: 422 `DOC_METADATA_REQUIRED`, `DOC_METADATA_INVALID`, `DOC_ADMINISTRATION_NOT_FOUND`, `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE_NOT_ALLOWED`, `UPLOAD_CONTENT_MISMATCH`; 409 `DOC_NUMBER_CONFLICT`; 503 `SERVICE_UNAVAILABLE`.

### GET `/documents/:id`

Respons `200` objek lengkap + `versions` (ringkas). 404 `DOC_NOT_FOUND`.

### PATCH `/documents/:id`

Body parsial:

```json
{
  "title": "Surat Keputusan Majelis 2026",
  "description": "...",
  "documentDate": "2026-11-20",
  "visibility": "PUBLIC",
  "tags": ["keputusan"],
  "metadata": { "issuer": "Majelis" },
  "administrationId": null,
  "expectedUpdatedAt": "2026-11-20T10:00:00+07:00"
}
```

Kategori dan nomor tidak dapat diubah. Visibilitas berubah memindahkan file sebelum commit.

Error: 409 `DOC_ARCHIVED`, `DOC_STALE_DATA`; 422 `DOC_CATEGORY_IMMUTABLE`, `DOC_NUMBER_IMMUTABLE`, `DOC_METADATA_INVALID`.

### POST `/documents/:id/versions`

`multipart/form-data`: `file`, `changeNote` (5–300).

Respons `201` objek versi baru; versi lama tidak current. Nomor tidak berubah.

Error: 409 `DOC_VERSION_CONFLICT`; 422 `DOC_ARCHIVED`, `DOC_VERSION_DUPLICATE`, `DOC_VERSION_LIMIT`, `UPLOAD_*`.

### GET `/documents/:id/versions`

Respons daftar versi: `id`, `versionNumber`, `isCurrent`, `originalFilename`, `mimeType`, `sizeBytes`, `changeNote`, `uploadedBy`, `createdAt`.

### POST `/documents/:id/download`

Body: `{ "versionId": null }` (null = current). Wajib `documents.private.read` untuk dokumen `PRIVATE`; untuk `PUBLIC` cukup `documents.read` di CMS.

Respons `200`:

```json
{
  "data": {
    "url": "https://storage.example.com/private-documents/...?signature=...",
    "expiresAt": "2026-11-28T08:05:00+07:00",
    "filename": "Surat-Keputusan-Majelis-2026.pdf"
  }
}
```

URL berlaku 5 menit. Error: 403 `DOC_PRIVATE_ACCESS_DENIED`; 410 `DOC_DOWNLOAD_EXPIRED`; 404.

### POST `/documents/:id/archive`

```json
{
  "reason": "Dokumen sudah digantikan kebijakan baru",
  "expectedUpdatedAt": "..."
}
```

Respons `200` status `ARCHIVED`. Error 422 `DOC_ARCHIVE_REASON_REQUIRED`; 409 `DOC_ARCHIVED` (idempoten? bila sudah arsip, 200).

### POST `/documents/:id/restore`

Respons `200` status `ACTIVE`. Error 409 `DOC_NOT_ARCHIVED`.

## 4. Format nomor

### GET `/documents/number-rules`

```json
{
  "data": [
    {
      "category": "ADMINISTRASI",
      "code": "ADM",
      "format": "{seq:3}/ADM/{roman_month}/{year}",
      "nextNumber": 8,
      "resetPeriod": "YEAR",
      "lastResetYear": 2026,
      "preview": "008/ADM/XI/2026",
      "updatedAt": "2026-11-01T08:00:00+07:00"
    }
  ]
}
```

`preview` dihitung dari `nextNumber` dan waktu sekarang; bukan nomor yang diterbitkan.

### PATCH `/documents/number-rules/:category`

```json
{
  "format": "{seq:3}/{code}/{roman_month}/{year}",
  "resetPeriod": "YEAR"
}
```

Respons `200` aturan terbaru. Error 422 `DOC_NUMBER_FORMAT_INVALID`, `DOC_NUMBER_TOKEN_INVALID`; 409 `DOC_NUMBER_CONFLICT`.

Perubahan hanya berlaku untuk nomor berikutnya.

## 5. Publik

### GET `/api/v1/public/documents`

Query: `category`, `search`, `year`, `tag`, `page`, `limit` (default 12, maks 24).

Respons `200`:

```json
{
  "data": [
    {
      "id": "...",
      "documentNumber": "007/ADM/XI/2026",
      "category": "ADMINISTRASI",
      "title": "Surat Keputusan Majelis",
      "description": "...",
      "documentDate": "2026-11-20",
      "tags": ["keputusan"],
      "version": {
        "versionNumber": 2,
        "mimeType": "application/pdf",
        "sizeBytes": 524288
      },
      "downloadUrl": "/api/v1/public/documents/0193.../download"
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 8, "totalPages": 1 }
}
```

Hanya `visibility = 'PUBLIC' AND status = 'ACTIVE'` dengan current version. Cache `public, s-maxage=300, stale-while-revalidate=600`, tag `documents`.

### GET `/api/v1/public/documents/:id`

Metadata + `downloadUrl`; tidak menampilkan path storage. Error 404.

### GET `/api/v1/public/documents/:id/download`

Stream file current dengan header:

```text
Content-Type: application/pdf
Content-Disposition: attachment; filename="Surat-Keputusan-Majelis-2026.pdf"
X-Content-Type-Options: nosniff
Cache-Control: private, no-store
```

Error 404 bila bukan publik/aktif; 410 `DOC_DOWNLOAD_EXPIRED` tidak berlaku untuk stream langsung.

## 6. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Query/body tidak valid |
| 403 | `DOC_PRIVATE_ACCESS_DENIED`, `FORBIDDEN` | Tanpa izin unduh |
| 404 | `DOC_NOT_FOUND` | Dokumen tidak ada |
| 409 | `DOC_ARCHIVED`, `DOC_NUMBER_CONFLICT`, `DOC_VERSION_CONFLICT`, `DOC_STALE_DATA`, `DOC_NOT_ARCHIVED` | Konflik |
| 410 | `DOC_DOWNLOAD_EXPIRED` | Signed URL kedaluwarsa |
| 422 | `DOC_*`, `UPLOAD_*` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak request |
| 503 | `SERVICE_UNAVAILABLE` | Storage gagal |

## 7. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Upload/versi | 20/jam per akun |
| Mutasi metadata | 60/menit per akun |
| Download CMS | 120/jam per akun |
| Baca publik | 240/menit per IP |
| Download publik | 60/menit per IP |
