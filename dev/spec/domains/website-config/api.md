# Website Configuration — API

Kontrak endpoint konfigurasi website. Path CMS relatif terhadap `/api/v1`; endpoint publik di `/api/v1/public`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/website-config` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/website-config/navigation` | `website_config.read` | Pohon navigasi per lokasi |
| POST | `/website-config/navigation` | `website_config.manage` | Tambah item |
| PATCH | `/website-config/navigation/:id` | `website_config.manage` | Ubah item |
| DELETE | `/website-config/navigation/:id?confirm=true` | `website_config.manage` | Hapus item/submenu |
| PUT | `/website-config/navigation/reorder` | `website_config.manage` | Simpan urutan/pohon |
| GET | `/website-config/footer` | `website_config.read` | Teks footer + tautan |
| PUT | `/website-config/footer` | `website_config.manage` | Simpan teks footer |
| GET | `/website-config/announcements` | `website_config.read` | Daftar pengumuman |
| POST | `/website-config/announcements` | `website_config.manage` | Buat pengumuman |
| PATCH | `/website-config/announcements/:id` | `website_config.manage` | Ubah pengumuman |
| DELETE | `/website-config/announcements/:id` | `website_config.manage` | Hapus pengumuman |
| POST | `/website-config/announcements/:id/activate` | `website_config.manage` | Aktifkan |
| POST | `/website-config/announcements/:id/deactivate` | `website_config.manage` | Nonaktifkan |
| GET | `/website-config/themes` | `website_config.read` | Daftar tema |
| POST | `/website-config/themes` | `website_config.manage` | Buat tema |
| PATCH | `/website-config/themes/:id` | `website_config.manage` | Ubah tema |
| DELETE | `/website-config/themes/:id` | `website_config.manage` | Hapus tema nonaktif |
| POST | `/website-config/themes/:id/activate` | `website_config.manage` | Aktifkan manual |
| POST | `/website-config/themes/:id/deactivate` | `website_config.manage` | Nonaktifkan manual |
| POST | `/website-config/themes/:id/hero` | `website_config.manage` | Unggah hero 16:9 |
| GET | `/website-config/settings` | `website_config.read` | Pengaturan situs |
| PATCH | `/website-config/settings` | `website_config.manage` | Simpan pengaturan |
| POST | `/website-config/settings/logo` | `website_config.manage` | Unggah logo |
| POST | `/website-config/settings/favicon` | `website_config.manage` | Unggah favicon |
| POST | `/website-config/settings/og-image` | `website_config.manage` | Unggah OG image |
| GET | `/public/site-config` | publik | Semua konfigurasi publik |

## 2. Navigasi

### GET `/website-config/navigation`

Query: `location` wajib (`HEADER`/`FOOTER`), `includeInactive` (default true untuk CMS).

Respons `200`:

```json
{
  "data": [
    {
      "id": "...",
      "location": "HEADER",
      "parentId": null,
      "groupLabel": null,
      "groupOrder": 0,
      "label": "Tentang",
      "linkType": "INTERNAL",
      "url": "/tentang",
      "target": "SELF",
      "sortOrder": 1,
      "isActive": true,
      "children": [
        {
          "id": "...",
          "parentId": "...",
          "label": "Profil",
          "linkType": "INTERNAL",
          "url": "/tentang/profil",
          "target": "SELF",
          "sortOrder": 0,
          "isActive": true,
          "children": []
        }
      ]
    }
  ]
}
```

### POST `/website-config/navigation`

```json
{
  "location": "HEADER",
  "parentId": null,
  "groupLabel": null,
  "groupOrder": 0,
  "label": "Ibadah",
  "linkType": "INTERNAL",
  "url": "/ibadah",
  "target": "SELF",
  "sortOrder": 3,
  "isActive": true
}
```

Respons `201`. Error: 422 `WEB_NAV_DEPTH`, `WEB_NAV_PARENT_INVALID`, `WEB_NAV_URL_INVALID`, `WEB_NAV_LIMIT`, `VALIDATION_ERROR`.

### PATCH `/website-config/navigation/:id`

Body parsial. `parentId` boleh `null` untuk memindahkan ke level 1. Perubahan lokasi tidak diizinkan; buat item baru.

Error: 409 `WEB_CONFIRM_REQUIRED` bila menghapus? Tidak berlaku untuk PATCH; 422 `WEB_NAV_DEPTH` bila memindahkan induk ke bawah anaknya.

### DELETE `/website-config/navigation/:id`

Query `confirm=true` wajib bila item memiliki anak. Tanpa `confirm` → 409 `WEB_CONFIRM_REQUIRED`. Respons `204`, submenu ikut terhapus.

### PUT `/website-config/navigation/reorder`

Mengirim seluruh pohon untuk satu lokasi:

```json
{
  "location": "HEADER",
  "items": [
    { "id": "...", "parentId": null, "sortOrder": 0 },
    { "id": "...", "parentId": "...", "sortOrder": 0 }
  ]
}
```

Validasi: semua id milik lokasi; tidak ada duplikat; parent level 1; tidak ada siklus; batas header/footer. Respons `200` pohon terbaru. Error 422 `WEB_NAV_DEPTH`, `WEB_NAV_LIMIT`.

## 3. Footer

### GET `/website-config/footer`

```json
{
  "data": {
    "footerAbout": "GKJW Jemaat Mulyorejo melayani...",
    "footerCopyright": "© {year} GKJW Jemaat Mulyorejo",
    "socialLinks": [
      { "platform": "INSTAGRAM", "url": "https://instagram.com/gkjwmulyorejo" }
    ],
    "groups": [
      {
        "label": "Tentang",
        "order": 0,
        "links": [
          { "id": "...", "label": "Profil", "url": "/tentang/profil", "isActive": true }
        ]
      }
    ]
  }
}
```

### PUT `/website-config/footer`

Body: `footerAbout`, `footerCopyright`, `socialLinks`, `expectedUpdatedAt`.

Tautan footer tidak dikirim di sini; gunakan endpoint navigasi `location=FOOTER`. Respons `200`. Error: 422 `WEB_SOCIAL_LIMIT`, `WEB_SOCIAL_DUPLICATE`, `WEB_SOCIAL_URL_INVALID`; 409 `WEB_STALE_DATA`.

## 4. Pengumuman

### GET `/website-config/announcements`

Query: `status` (`active`,`inactive`,`scheduled`,`expired`), `page`, `limit`.

Respons item: `id`, `message`, `linkLabel`, `linkUrl`, `linkType`, `startsAt`, `endsAt`, `isActive`, `sortOrder`, `effectiveStatus`.

`effectiveStatus`: `ACTIVE`, `SCHEDULED`, `EXPIRED`, `INACTIVE`.

### POST `/website-config/announcements`

```json
{
  "message": "Ibadah Natal digelar 25 Desember pukul 08.00.",
  "linkLabel": "Detail",
  "linkUrl": "/berita/ibadah-natal",
  "linkType": "INTERNAL",
  "startsAt": "2026-12-20T00:00:00+07:00",
  "endsAt": "2026-12-26T00:00:00+07:00",
  "isActive": true,
  "sortOrder": 0
}
```

Respons `201`. Error: 422 `WEB_ANNOUNCEMENT_LIMIT`, `WEB_ANNOUNCEMENT_PERIOD`, `WEB_ANNOUNCEMENT_LINK_REQUIRED`, `WEB_NAV_URL_INVALID`.

### PATCH `/website-config/announcements/:id`

Body parsial. Mengaktifkan baris saat sudah 5 aktif → 422 `WEB_ANNOUNCEMENT_LIMIT`.

### POST `/website-config/announcements/:id/activate`

Mengaktifkan; jika melebihi batas → 422. Respons `200`.

### POST `/website-config/announcements/:id/deactivate`

Respons `200`. Idempoten.

### DELETE `/website-config/announcements/:id`

Respons `204`; hapus permanen, audit menyimpan snapshot pesan.

## 5. Tema musiman

### GET `/website-config/themes`

Respons `200` daftar: `id`, `name`, `slug`, `primaryColor`, `accentColor`, `surfaceColor`, `heroImageUrl`, `startsAt`, `endsAt`, `isEnabled`, `forceActive`, `effective`, `createdAt`.

`effective` true untuk satu tema yang sedang dipakai publik.

### POST `/website-config/themes`

```json
{
  "name": "Advent 2026",
  "slug": "advent-2026",
  "description": "Nuansa ungu untuk masa Advent.",
  "primaryColor": "#4C1D95",
  "accentColor": "#C4B5FD",
  "surfaceColor": "#FAF5FF",
  "startsAt": "2026-11-29T00:00:00+07:00",
  "endsAt": "2026-12-25T00:00:00+07:00",
  "isEnabled": true
}
```

Respons `201`. Error: 409 `WEB_THEME_OVERLAP`; 422 `WEB_THEME_PERIOD`, `WEB_THEME_CONTRAST`, `VALIDATION_ERROR`.

### PATCH `/website-config/themes/:id`

Body parsial. Mengubah periode harus lolos exclusion. Error 409 `WEB_THEME_OVERLAP`; 422 `WEB_THEME_PERIOD`, `WEB_THEME_CONTRAST`.

### POST `/website-config/themes/:id/activate`

Mengaktifkan manual. Dalam transaksi, semua `forceActive` lain dinonaktifkan. Respons `200` objek tema. Error 404; 409 bila tema dihapus.

### POST `/website-config/themes/:id/deactivate`

Menonaktifkan manual; tema terjadwal kembali berlaku bila dalam periode. Respons `200`. Idempoten.

### DELETE `/website-config/themes/:id`

Hanya bila `forceActive = false`; jika aktif → 409 `WEB_THEME_ACTIVE`. Respons `204`.

### POST `/website-config/themes/:id/hero`

`multipart/form-data`: `file` (jpg/jpeg/png/webp, maks 5 MB, 1600×900 s.d. 3840×2160, 16:9), `altText` (5–150). Respons `200` dengan `heroImageUrl`.

Error: `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE_NOT_ALLOWED`, `UPLOAD_CONTENT_MISMATCH`, `UPLOAD_IMAGE_DIMENSION_INVALID`, `UPLOAD_IMAGE_ASPECT_INVALID`.

## 6. Pengaturan situs

### GET `/website-config/settings`

```json
{
  "data": {
    "churchName": "GKJW Jemaat Mulyorejo",
    "tagline": "Bersekutu, Melayani, Bersaksi",
    "description": "Website resmi GKJW Jemaat Mulyorejo.",
    "logoUrl": "https://...",
    "logoAltText": "Logo GKJW Jemaat Mulyorejo",
    "faviconUrl": "https://...",
    "address": "Jl. ...",
    "phone": "(031) ...",
    "whatsapp": "6281...",
    "email": "info@gkjwmulyorejo.or.id",
    "mapUrl": "https://maps.google.com/...",
    "socialLinks": [{ "platform": "FACEBOOK", "url": "https://..." }],
    "footerAbout": "...",
    "footerCopyright": "© {year} GKJW Jemaat Mulyorejo",
    "metaTitle": "GKJW Jemaat Mulyorejo",
    "metaDescription": "...",
    "ogImageUrl": "https://...",
    "timezone": "Asia/Jakarta",
    "updatedAt": "2026-11-28T08:00:00+07:00"
  }
}
```

### PATCH `/website-config/settings`

Body parsial semua field teks + `expectedUpdatedAt`. Respons `200`. Error: 409 `WEB_STALE_DATA`; 422 `VALIDATION_ERROR`, `WEB_SOCIAL_LIMIT`, `WEB_SOCIAL_DUPLICATE`, `WEB_SOCIAL_URL_INVALID`, `WEB_META_TITLE_TOO_LONG`, `WEB_META_DESCRIPTION_TOO_LONG`.

### POST `/website-config/settings/logo`

Multipart `file`, `altText`. jpg/png/webp, maks 5 MB, min 200×200. Respons `200` `{ logoUrl, logoAltText }`.

### POST `/website-config/settings/favicon`

Multipart `file`. PNG 512×512, maks 1 MB. Respons `200` `{ faviconUrl }`.

### POST `/website-config/settings/og-image`

Multipart `file`. 16:9, 1200×630 s.d. 2400×1260, maks 5 MB. Respons `200` `{ ogImageUrl }`.

## 7. Publik

### GET `/api/v1/public/site-config`

Tanpa autentikasi. Respons:

```json
{
  "data": {
    "settings": {
      "churchName": "GKJW Jemaat Mulyorejo",
      "tagline": "Bersekutu, Melayani, Bersaksi",
      "description": "...",
      "logoUrl": "https://...",
      "logoAltText": "Logo GKJW Jemaat Mulyorejo",
      "faviconUrl": "https://...",
      "address": "...",
      "phone": "...",
      "whatsapp": "6281...",
      "email": "...",
      "mapUrl": "https://...",
      "socialLinks": [],
      "footerAbout": "...",
      "footerCopyright": "© 2026 GKJW Jemaat Mulyorejo",
      "seo": {
        "title": "GKJW Jemaat Mulyorejo",
        "description": "...",
        "ogImage": "https://..."
      }
    },
    "navigation": {
      "header": [],
      "footer": [{ "label": "Tentang", "order": 0, "links": [] }]
    },
    "announcements": [
      {
        "id": "...",
        "message": "Ibadah Natal ...",
        "linkLabel": "Detail",
        "linkUrl": "/berita/ibadah-natal",
        "linkType": "INTERNAL"
      }
    ],
    "theme": {
      "slug": "advent-2026",
      "primaryColor": "#4C1D95",
      "accentColor": "#C4B5FD",
      "surfaceColor": "#FAF5FF",
      "heroImageUrl": "https://...",
      "heroAltText": "Ungu Advent"
    },
    "generatedAt": "2026-11-28T08:00:00+07:00"
  }
}
```

Hanya item aktif; item dengan induk nonaktif tidak disertakan. `announcements` maksimal 5, urut `sortOrder`. `theme` null bila default. Cache `public, s-maxage=300, stale-while-revalidate=600`; tag `site:config`, `site:announcements`, `site:theme`. Rate limit 240/menit per IP.

## 8. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body/query tidak valid |
| 403 | `FORBIDDEN` | Tanpa permission |
| 404 | `WEB_NAV_NOT_FOUND`, `WEB_ANNOUNCEMENT_NOT_FOUND`, `WEB_THEME_NOT_FOUND` | Item tidak ada |
| 409 | `WEB_CONFIRM_REQUIRED`, `WEB_THEME_OVERLAP`, `WEB_THEME_ACTIVE`, `WEB_STALE_DATA` | Konflik |
| 422 | `WEB_NAV_*`, `WEB_ANNOUNCEMENT_*`, `WEB_THEME_*`, `WEB_SOCIAL_*`, `UPLOAD_*` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak request |
| 503 | `SERVICE_UNAVAILABLE` | Storage gagal |

## 9. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Mutasi konfigurasi | 60/menit per akun |
| Upload gambar | 20/jam per akun |
| Publik `site-config` | 240/menit per IP |
