# API Conventions

Kontrak API yang mengikat semua domain. Detail endpoint ada di `domains/<domain>/api.md`.

**Versi:** 0.1 · **Status:** Draft · **Referensi:** ADR-009

## 1. Dasar

| Hal | Aturan |
| :--- | :--- |
| Gaya | REST, JSON |
| Base path | `/api/v1` |
| Nama resource | plural, kebab-case: `/members`, `/financial-accounts`, `/website-settings` |
| ID di URL | UUID, bukan business ID |
| Business ID | Hanya untuk pencarian lewat query `?memberNumber=MBR-000001` |
| Encoding | `Content-Type: application/json; charset=utf-8` |
| Tanggal | ISO 8601 dengan offset: `2026-11-26T09:30:00+07:00` |
| Uang | Number desimal atau string desimal; tidak pernah float biner di client |

## 2. Envelope respons

Sukses dengan data tunggal:

```json
{
  "data": {
    "id": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
    "memberNumber": "MBR-000123",
    "fullName": "Budi Santoso"
  }
}
```

Sukses dengan koleksi:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 137,
    "totalPages": 7
  }
}
```

Sukses tanpa isi: HTTP 204, tanpa body.

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data yang dikirim tidak valid.",
    "details": [
      { "field": "fullName", "code": "MBR_NAME_REQUIRED", "message": "Nama lengkap wajib diisi." }
    ],
    "requestId": "req_01J8Z3K4"
  }
}
```

Aturan:

1. `message` selalu bahasa Indonesia dan aman ditampilkan ke pengguna.
2. `details` hanya untuk `VALIDATION_ERROR` dan `CONFLICT`.
3. `requestId` selalu ada, termasuk pada 200.
4. Tidak ada field tambahan di luar skema.

## 3. Kode error kanonik

| HTTP | `code` | Kapan |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body, query, atau path tidak valid |
| 401 | `UNAUTHENTICATED` | Tidak ada session atau session kedaluwarsa |
| 403 | `FORBIDDEN` | Session valid, permission kurang |
| 404 | `NOT_FOUND` | Resource tidak ada atau tidak terlihat oleh pengguna |
| 409 | `CONFLICT` | Duplikat, konflik versi, konflik aturan bisnis |
| 422 | `BUSINESS_RULE_VIOLATION` | Input valid secara format, ditolak aturan bisnis |
| 429 | `RATE_LIMITED` | Melebihi batas |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga |
| 503 | `SERVICE_UNAVAILABLE` | Dependensi eksternal mati, maintenance mode |

Kode domain-spesifik memakai prefix modul: `MBR_NIK_DUPLICATE`, `FAM_MEMBER_ALREADY_ASSIGNED`, `FIN_SELF_VERIFICATION`. Daftar lengkap ada di `api.md` tiap domain.

## 4. Pagination

Query: `page` (default 1, min 1), `limit` (default 20, min 1, maks 100).

Aturan:

- `meta.total` dan `meta.totalPages` wajib ada untuk koleksi.
- `total` boleh dihilangkan bila query sangat mahal; saat itu `meta.hasMore` dipakai, dan harus dinyatakan di `api.md` domain.
- Permintaan `limit > 100` ditolak `VALIDATION_ERROR`.
- Tidak ada pagination berbasis cursor pada MVP.

## 5. Filter, sort, dan pencarian

- Filter: query param bernama sama dengan field, contoh `?status=ACTIVE&categoryId=<uuid>`.
- Multi-nilai: koma, contoh `?status=ACTIVE,INACTIVE`.
- Rentang: `dateFrom` dan `dateTo`, inklusif, format `YYYY-MM-DD` (WIB).
- Pencarian: `?search=` mencocokkan field yang didokumentasikan per endpoint. Tidak ada pencarian lintas semua kolom.
- Sort: `?sort=fullName&order=asc`. Nilai `sort` dan `order` divalidasi terhadap allowlist. Selain allowlist: `VALIDATION_ERROR` dengan kode `SORT_FIELD_NOT_ALLOWED`.
- Filter yang tidak dikenal diabaikan? Tidak. Ditolak `VALIDATION_ERROR` agar kesalahan terlihat.

## 6. Konkurensi

- Setiap resource yang bisa diedit menyertakan `updatedAt` di response.
- Client wajib mengirim `If-Unmodified-Since` atau field `expectedUpdatedAt` pada PATCH.
- Bila versi berbeda: HTTP 409 `CONFLICT`, kode `STALE_DATA`, pesan "Data sudah diubah pengguna lain. Muat ulang halaman."
- Tidak ada optimistic locking pada data append-only.

## 7. Idempotensi

Header `Idempotency-Key` wajib untuk:

- `POST /api/v1/finance/transactions`
- `POST /api/v1/finance/transfers`
- `POST /api/v1/backup/restore`
- `POST /api/v1/contact`
- `POST /api/v1/events/:id/registrations`

Aturan:

- Key disimpan 24 jam bersama hash body.
- Request dengan key dan body sama mengembalikan response pertama.
- Key sama dengan body berbeda: HTTP 409, `IDEMPOTENCY_KEY_REUSED`.

## 8. Autentikasi

- Endpoint CMS memakai session cookie Auth.js (`HttpOnly`, `Secure`, `SameSite=Lax`).
- Endpoint publik tidak memakai session, tetapi tetap kena rate limit per IP.
- Tidak ada API key pada MVP.
- `proxy.ts` melakukan pemeriksaan ringan; otorisasi penuh di use case.
- CSRF: token ganda untuk semua mutasi berbasis cookie, kecuali request dengan `Origin` yang tidak cocok ditolak `FORBIDDEN`.

## 9. Rate limiting

- Header respons: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
- Saat terlampaui: 429 + `Retry-After` dalam detik.
- Batas per endpoint ada di `04-nfr.md` §4.

## 10. Validasi

- Zod di server, satu skema per operasi, tidak dipakai ulang lintas operasi tanpa alasan.
- Pesan error Zod dipetakan ke pesan Indonesia; pesan default Zod berbahasa Inggris tidak boleh muncul ke pengguna.
- Validasi format dan tipe di presentation; validasi aturan bisnis di domain.
- Field yang tidak dikenal ditolak (`strict()`), bukan diabaikan.

## 11. Contoh

### Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "identifier": "budi-santoso", "password": "rahasia-panjang-1" }
```

```json
{
  "data": {
    "user": { "id": "...", "fullName": "Budi Santoso", "roles": ["sekretaris"] },
    "expiresAt": "2026-11-26T17:30:00+07:00"
  }
}
```

Gagal: HTTP 401 `INVALID_CREDENTIALS`, pesan "Username/email atau password salah." Tidak membedakan mana yang salah.

### Daftar anggota dengan filter

```http
GET /api/v1/members?status=ACTIVE&categoryId=<uuid>&search=budi&page=1&limit=20&sort=fullName&order=asc
```

```json
{
  "data": [
    {
      "id": "...",
      "memberNumber": "MBR-000123",
      "fullName": "Budi Santoso",
      "gender": "MALE",
      "status": "ACTIVE",
      "category": { "id": "...", "name": "Sidi" },
      "nik": null,
      "updatedAt": "2026-11-20T10:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

`nik` hanya terisi bila pemanggil punya `members.nik.read`; selain itu `null`.

### Error validasi

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data yang dikirim tidak valid.",
    "details": [
      { "field": "birthDate", "code": "MBR_BIRTH_DATE_FUTURE", "message": "Tanggal lahir tidak boleh melebihi hari ini." }
    ],
    "requestId": "req_01J8Z3K4"
  }
}
```

## 12. Dokumentasi

- Sumber kebenaran mesin: `openapi.yaml` (dibuat saat implementasi, disimpan di repo).
- Viewer: Scalar, hanya dapat diakses role dengan permission `roles.read` atau environment non-production.
- Perubahan endpoint wajib memperbarui `api.md` domain dan `openapi.yaml` di PR yang sama.

## 13. Larangan

- Tidak ada endpoint yang mengembalikan seluruh tabel tanpa pagination.
- Tidak ada endpoint yang menerima `userId` dari body untuk menentukan aktor; aktor selalu dari session.
- Tidak ada endpoint debug di Production.
- Tidak ada field internal (`passwordHash`, `tokenHash`, `deletedAt`) di response.
