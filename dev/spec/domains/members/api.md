# Members — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/members` | `members.read` | FR-MBR-003 |
| POST | `/members` | `members.create` | FR-MBR-001 |
| POST | `/members/duplicate-check` | `members.create` atau `members.update` | FR-MBR-004 |
| GET | `/members/:id` | `members.read` | FR-MBR-003 |
| PATCH | `/members/:id` | `members.update` | FR-MBR-002 |
| POST | `/members/:id/status` | `members.status.change` | FR-MBR-005 |
| GET | `/members/:id/status-history` | `members.read` | FR-MBR-010 |
| POST | `/members/:id/transfers` | `members.status.change` | FR-MBR-011 |
| GET | `/members/:id/transfers` | `members.read` | FR-MBR-011 |
| POST | `/members/:id/nik/reveal` | `members.nik.read` | FR-MBR-008 |
| POST | `/members/:id/photo` | `members.photo.upload` | FR-MBR-009 |
| DELETE | `/members/:id/photo` | `members.photo.upload` | FR-MBR-009 |
| GET | `/members/export` | `members.export` | FR-MBR-007 |
| GET | `/members/categories` | `members.read` | FR-MBR-006 |
| POST | `/members/categories` | `members.update` | FR-MBR-006 |
| PATCH | `/members/categories/:id` | `members.update` | FR-MBR-006 |

Rate limit: 300/menit untuk GET, 60/menit untuk mutasi, 10/jam untuk export.

## 2. GET /members

Query:

| Param | Tipe | Default | Aturan |
| :--- | :--- | :--- | :--- |
| `search` | string | — | 2–100 karakter; nama, member number, atau NIK (butuh permission) |
| `status` | string | `ACTIVE,INACTIVE,TRANSFERRED` | Daftar enum dipisah koma |
| `categoryId` | uuid | — | — |
| `gender` | enum | — | `MALE` / `FEMALE` |
| `hasFamily` | boolean | — | `true` hanya yang punya keluarga aktif |
| `ageMin`, `ageMax` | integer | — | 0–120, dihitung per hari ini |
| `page`, `limit` | integer | 1, 20 | limit maks 100 |
| `sort` | string | `fullName` | `fullName`, `memberNumber`, `birthDate`, `updatedAt` |
| `order` | string | `asc` | `asc` / `desc` |

Respons 200:

```json
{
  "data": [
    {
      "id": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
      "memberNumber": "MBR-000123",
      "fullName": "Budi Santoso",
      "gender": "MALE",
      "birthDate": "1985-04-12",
      "age": 41,
      "nik": "••••••••••••1234",
      "category": { "id": "...", "code": "SIDI", "name": "Sidi" },
      "status": "ACTIVE",
      "family": { "id": "...", "familyNumber": "FAM-000045", "name": "Keluarga Budi Santoso", "role": "HEAD" },
      "updatedAt": "2026-11-20T10:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 137, "totalPages": 7 }
}
```

Aturan:

- `nik` selalu tersamar, termasuk untuk pemegang `members.nik.read`.
- `family` bernilai `null` bila anggota tidak punya keluarga aktif.
- `age` dihitung server, `null` bila tanggal lahir kosong.
- Anggota `DECEASED` tidak muncul kecuali diminta eksplisit lewat `status`.

## 3. GET /members/:id

Respons menambahkan `contacts`, `address`, `familyAddress` (bila alamat anggota kosong), `photoUrl` (signed URL 15 menit), `notes`, `createdAt`, `createdBy`, `updatedAt`.

```json
{
  "data": {
    "id": "...",
    "memberNumber": "MBR-000123",
    "fullName": "Budi Santoso",
    "gender": "MALE",
    "birthPlace": "Surabaya",
    "birthDate": "1985-04-12",
    "nik": "••••••••••••1234",
    "category": { "id": "...", "code": "SIDI", "name": "Sidi" },
    "status": "ACTIVE",
    "contacts": [
      { "type": "PHONE", "value": "+6281234567890", "isPrimary": true }
    ],
    "address": {
      "street": null, "rt": null, "rw": null, "village": null,
      "district": null, "city": null, "province": null, "postalCode": null
    },
    "familyAddress": {
      "street": "Jl. Mulyorejo No. 10", "rt": "004", "rw": "002",
      "village": "Mulyorejo", "district": "Sukolilo", "city": "Surabaya",
      "province": "Jawa Timur", "postalCode": "60112"
    },
    "photoUrl": "https://storage.example/signed?...",
    "notes": null,
    "updatedAt": "2026-11-20T10:00:00+07:00"
  }
}
```

## 4. POST /members

Request:

```json
{
  "fullName": "Budi Santoso",
  "gender": "MALE",
  "birthPlace": "Surabaya",
  "birthDate": "1985-04-12",
  "nik": "3578012345670001",
  "categoryId": "0193f2c4-0000-7000-8000-000000000010",
  "phone": "081234567890",
  "email": "budi@example.com",
  "address": {
    "street": "Jl. Mulyorejo No. 10",
    "rt": "004",
    "rw": "002",
    "village": "Mulyorejo",
    "district": "Sukolilo",
    "city": "Surabaya",
    "province": "Jawa Timur",
    "postalCode": "60112"
  },
  "notes": null,
  "duplicateAcknowledged": false,
  "duplicateReason": null
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "memberNumber": "MBR-000124",
    "fullName": "Budi Santoso",
    "status": "ACTIVE",
    "createdAt": "2026-11-26T09:30:00+07:00"
  }
}
```

Respons 409 duplikat sedang:

```json
{
  "error": {
    "code": "MBR_POSSIBLE_DUPLICATE",
    "message": "Ditemukan anggota dengan data serupa. Periksa sebelum melanjutkan.",
    "details": [
      {
        "field": "fullName",
        "code": "DUPLICATE_CANDIDATE",
        "message": "MBR-000101 — Budi Santoso, lahir 12 April 1985, kategori Sidi."
      }
    ],
    "requestId": "req_01J8Z3K5"
  }
}
```

Untuk melanjutkan, kirim ulang dengan `duplicateAcknowledged: true` dan `duplicateReason` minimal 20 karakter.

## 5. POST /members/duplicate-check

Request:

```json
{ "fullName": "Budi Santoso", "birthDate": "1985-04-12", "nik": null, "excludeMemberId": null }
```

Respons 200:

```json
{
  "data": {
    "level": "MEDIUM",
    "candidates": [
      {
        "id": "...",
        "memberNumber": "MBR-000101",
        "fullName": "Budi Santoso",
        "birthDate": "1985-04-12",
        "category": "Sidi",
        "status": "ACTIVE",
        "score": 0.95
      }
    ]
  }
}
```

`level`: `NONE`, `SOFT`, `MEDIUM`, `HARD`.
Endpoint ini tidak menyimpan apa pun dan tidak mencatat audit.

## 6. PATCH /members/:id

Request berisi field yang berubah, wajib menyertakan `expectedUpdatedAt`.

```json
{
  "fullName": "Budi Santoso",
  "phone": "081234567891",
  "expectedUpdatedAt": "2026-11-20T10:00:00+07:00"
}
```

Respons 200: detail terbaru.
Error: `STALE_DATA` (409), `MBR_NIK_DUPLICATE` (409), `VALIDATION_ERROR` (422).

Aturan: `memberNumber`, `status`, `createdAt` diabaikan bila dikirim. Client tidak boleh mengirim `normalized_name`.

## 7. POST /members/:id/status

Request status biasa:

```json
{
  "toStatus": "INACTIVE",
  "effectiveDate": "2026-11-26",
  "reason": "Pindah domisili ke luar kota."
}
```

Request status meninggal:

```json
{
  "toStatus": "DECEASED",
  "effectiveDate": "2026-11-26",
  "reason": "Meninggal dunia.",
  "death": {
    "deathDate": "2026-11-25",
    "deathPlace": "RS Dr. Soetomo Surabaya",
    "cause": "Sakit",
    "documentNumber": null,
    "notes": "Dikonfirmasi oleh keluarga."
  }
}
```

Respons 200: anggota dengan status baru + `statusHistory` terbaru.

Error tambahan: `MBR_STATUS_TRANSITION_INVALID`, `MBR_STATUS_TERMINAL`, `MBR_DEATH_ALREADY_CONFIRMED`, `MBR_FAMILY_CONFLICT` (bila penutupan keluarga gagal).

## 8. POST /members/:id/transfers

Request:

```json
{
  "direction": "OUT",
  "churchName": "GKJW Jemaat Malang",
  "transferDate": "2026-11-20",
  "letterNumber": "001/SK/XI/2026",
  "notes": "Pindah domisili."
}
```

Respons 201: data transfer + status anggota terbaru.

Aturan: `direction: OUT` hanya untuk `ACTIVE`; `direction: IN` hanya untuk `TRANSFERRED`. Pelanggaran: `MBR_STATUS_TRANSITION_INVALID`.

## 9. POST /members/:id/nik/reveal

Request: `{}` (tanpa body berarti).
Respons 200:

```json
{ "data": { "nik": "3578012345670001" } }
```

Header `Cache-Control: no-store`.
Error: 403 `FORBIDDEN` bila tanpa permission; 404 `MBR_NOT_FOUND`; 422 `MBR_NIK_EMPTY` bila NIK kosong.

Setiap panggilan sukses mencatat `MEMBER_NIK_VIEWED`.

## 10. Foto

`POST /members/:id/photo` — `multipart/form-data`, field `file` (maks 5 MB).

Respons 200:

```json
{ "data": { "photoUrl": "https://storage.example/signed?...", "updatedAt": "..." } }
```

Error: `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE_NOT_ALLOWED`, `UPLOAD_CONTENT_MISMATCH`, `UPLOAD_IMAGE_ASPECT_INVALID`, `UPLOAD_IMAGE_DIMENSION_INVALID`.

`DELETE /members/:id/photo` — menghapus referensi foto dan file di storage. Respons 204.

## 11. GET /members/export

Query: filter sama dengan `GET /members`, ditambah:

| Param | Aturan |
| :--- | :--- |
| `format` | `pdf`, `xlsx`, `csv` (wajib) |
| `includeNik` | boolean, default false, butuh `members.nik.read` |

Respons 200:

```json
{
  "data": {
    "downloadUrl": "https://storage.example/signed?...",
    "expiresAt": "2026-11-26T10:15:00+07:00",
    "rowCount": 137,
    "format": "xlsx",
    "nikIncluded": false
  }
}
```

Error: `MBR_EXPORT_TOO_LARGE` (422), `FORBIDDEN` (403) bila `includeNik` tanpa permission.

## 12. Kategori

`GET /members/categories` — daftar semua kategori, termasuk nonaktif, dengan `memberCount`.

`POST /members/categories`:

```json
{ "code": "PELAYAN", "name": "Pelayan", "description": "Anggota yang bertugas sebagai pelayan.", "isActive": true }
```

`PATCH /members/categories/:id` — hanya `name`, `description`, `isActive`, `sortOrder`. `code` immutable; dikirim → 422 `MBR_CATEGORY_CODE_IMMUTABLE`.

## 13. Kode error tambahan

| Kode | HTTP | Kapan |
| :--- | :--- | :--- |
| `MBR_CATEGORY_CODE_IMMUTABLE` | 422 | Mencoba mengubah `code` kategori |
| `MBR_NIK_EMPTY` | 422 | Reveal NIK pada anggota tanpa NIK |
| `DUPLICATE_CANDIDATE` | 409 | Detail pada `MBR_POSSIBLE_DUPLICATE` |
| `STALE_DATA` | 409 | `expectedUpdatedAt` tidak cocok |
| `MBR_NOT_FOUND` | 404 | ID tidak ada |

## 14. Aturan tambahan

1. Semua respons anggota memakai `nik` tersamar; tidak ada pengecualian untuk daftar maupun detail.
2. `photoUrl` di response adalah signed URL berumur 15 menit, bukan URL storage permanen.
3. Endpoint mutasi menerima `Idempotency-Key` opsional; wajib untuk import dan export yang dijalankan ulang otomatis.
4. Tidak ada endpoint hard delete anggota.
5. `GET /members/:id/status-history` mengurutkan `createdAt DESC` dan tidak mendukung filter selain rentang tanggal.
