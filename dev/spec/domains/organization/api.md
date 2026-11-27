# Organization — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/organization/positions` | `organization.read` | FR-ORG-001 |
| POST | `/organization/positions` | `organization.manage` | FR-ORG-001 |
| PATCH | `/organization/positions/:id` | `organization.manage` | FR-ORG-001 |
| POST | `/organization/positions/:id/deactivate` | `organization.manage` | FR-ORG-001 |
| GET | `/organization/periods` | `organization.read` | FR-ORG-002 |
| POST | `/organization/periods` | `organization.manage` | FR-ORG-002 |
| PATCH | `/organization/periods/:id` | `organization.manage` | FR-ORG-002 |
| POST | `/organization/periods/:id/activate` | `organization.manage` | FR-ORG-002 |
| POST | `/organization/periods/:id/publish` | `organization.publish` | FR-ORG-004 |
| POST | `/organization/periods/:id/unpublish` | `organization.publish` | FR-ORG-004 |
| GET | `/organization/assignments` | `organization.read` | FR-ORG-003 |
| POST | `/organization/assignments` | `organization.manage` | FR-ORG-003 |
| POST | `/organization/assignments/:id/end` | `organization.manage` | FR-ORG-003 |
| GET | `/organization/pastors` | `organization.read` | FR-ORG-005 |
| POST | `/organization/pastors` | `organization.manage` | FR-ORG-005 |
| PATCH | `/organization/pastors/:id` | `organization.manage` | FR-ORG-005 |
| POST | `/organization/pastors/:id/end` | `organization.manage` | FR-ORG-005 |
| GET | `/public/organization` | publik | FR-ORG-004 |

Rate limit: 300/menit GET internal, 60/menit mutasi, 100/menit endpoint publik.

## 2. GET /organization/positions

Query: `isActive` (default `true`), `level`, `search`, `page`, `limit`, `sort` (`sortOrder`, `name`, `code`).

Respons 200:

```json
{
  "data": [
    {
      "id": "0193f2c4-0000-7000-8000-000000000201",
      "code": "KETUA_MAJELIS",
      "name": "Ketua Majelis",
      "level": "MAJELIS",
      "maxHolders": 1,
      "activeHolderCount": 1,
      "isActive": true,
      "isPublic": true,
      "sortOrder": 10
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
}
```

## 3. POST /organization/positions

Request:

```json
{
  "code": "KETUA_KOMISI_MUSIK",
  "name": "Ketua Komisi Musik",
  "description": "Penanggung jawab pelayanan musik.",
  "level": "PENGURUS",
  "maxHolders": 1,
  "isPublic": false,
  "sortOrder": 40
}
```

Respons 201: objek posisi.

Error: `ORG_POSITION_CODE_DUPLICATE` (409), `VALIDATION_ERROR` (422).

## 4. PATCH /organization/positions/:id

Request:

```json
{
  "name": "Koordinator Komisi Musik",
  "maxHolders": 1,
  "isPublic": false,
  "expectedUpdatedAt": "2026-11-20T10:00:00+07:00"
}
```

Aturan:

- `code` tidak boleh dikirim bila posisi sudah punya penugasan → 422 `ORG_POSITION_CODE_IMMUTABLE`.
- `maxHolders` < jumlah pemegang aktif → 422 `ORG_POSITION_CAPACITY_BELOW_USAGE`.
- Menonaktifkan posisi yang masih dipakai → 409 `ORG_POSITION_IN_USE`; gunakan endpoint deactivate agar pesan konsisten.

## 5. POST /organization/positions/:id/deactivate

Request: `{ "reason": "Posisi digabung ke Koordinator Pelayanan." }`

Respons 200: `{ "data": { "id": "...", "isActive": false } }`
Error: `ORG_POSITION_IN_USE` (409), `VALIDATION_ERROR` (422) bila alasan < 10 karakter.

## 6. GET /organization/periods

Query: `isActive`, `isPublished`, `year`, `page`, `limit`.

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "name": "Periode 2025–2030",
      "startDate": "2025-01-01",
      "endDate": "2030-12-31",
      "isActive": true,
      "isPublished": true,
      "assignmentCount": 12,
      "publishedAt": "2026-01-10T09:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 2, "totalPages": 1 }
}
```

## 7. POST /organization/periods

Request:

```json
{ "name": "Periode 2030–2035", "startDate": "2030-01-01", "endDate": "2035-12-31" }
```

Respons 201.

Error: `ORG_PERIOD_OVERLAP` (409), `ORG_PERIOD_DATE_INVALID` (422), `ORG_PERIOD_TOO_LONG` (422), `ORG_PERIOD_NAME_DUPLICATE` (409).

## 8. POST /organization/periods/:id/activate

Request: `{ "deactivateCurrent": true }`

Respons:

```json
{
  "data": {
    "id": "...",
    "isActive": true,
    "previousActivePeriodId": "0193f2c4-0000-7000-8000-000000000202"
  }
}
```

Bila `deactivateCurrent` false dan sudah ada periode aktif: 409 `ORG_PERIOD_ACTIVE_EXISTS`.

## 9. Publikasi

`POST /organization/periods/:id/publish`
Request: `{ "confirmStructureReviewed": true }`

Respons 200: `{ "data": { "id": "...", "isPublished": true, "publishedAt": "..." } }`
Error:

| HTTP | code | Kondisi |
| :--- | :--- | :--- |
| 422 | `ORG_PERIOD_NOT_ACTIVE` | Periode bukan periode aktif |
| 422 | `ORG_PERIOD_EMPTY` | Tidak ada penugasan aktif sama sekali |
| 422 | `ORG_PERIOD_REVIEW_REQUIRED` | `confirmStructureReviewed` tidak true |

`POST /organization/periods/:id/unpublish` — respons 200, tidak butuh body.

## 10. GET /organization/assignments

Query: `periodId` (default periode aktif), `positionId`, `memberId`, `isActive` (default true), `page`, `limit`.

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "periodId": "...",
      "position": { "id": "...", "code": "KETUA_MAJELIS", "name": "Ketua Majelis" },
      "member": { "id": "...", "fullName": "Budi Santoso", "memberNumber": "MBR-000123" },
      "startDate": "2025-01-01",
      "endDate": null,
      "isActive": true,
      "decreeNumber": "001/SK/I/2025",
      "notes": null
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 12, "totalPages": 1 }
}
```

## 11. POST /organization/assignments

Request:

```json
{
  "periodId": "...",
  "positionId": "...",
  "memberId": "...",
  "startDate": "2025-01-01",
  "decreeNumber": "001/SK/I/2025",
  "notes": "Ditetapkan dalam rapat majelis."
}
```

Respons 201.

Error: `ORG_ASSIGNMENT_CONFLICT` (409), `ORG_POSITION_FULL` (409), `ORG_ASSIGNMENT_DUPLICATE` (409), `ORG_ASSIGNMENT_OUTSIDE_PERIOD` (422), `ORG_MEMBER_NOT_ACTIVE` (422), `ORG_POSITION_INACTIVE` (422).

Contoh konflik:

```json
{
  "error": {
    "code": "ORG_ASSIGNMENT_CONFLICT",
    "message": "Anggota sudah menjabat posisi struktural lain.",
    "details": [
      { "field": "memberId", "code": "CURRENT_POSITION", "message": "Wakil Ketua Majelis pada Periode 2025–2030." }
    ],
    "requestId": "req_01J8Z3K6"
  }
}
```

## 12. POST /organization/assignments/:id/end

Request:

```json
{ "endDate": "2026-11-26", "reason": "Masa jabatan berakhir." }
```

Respons 200:

```json
{ "data": { "id": "...", "isActive": false, "endDate": "2026-11-26" } }
```

Error: `ORG_ASSIGNMENT_DATE_INVALID` (422), `VALIDATION_ERROR` (422) bila alasan < 10 karakter.

## 13. Pendeta

`GET /organization/pastors` — query `isActive` (default true), `type`, `page`, `limit`.

Respons menyertakan `pastorName`, `type`, `startDate`, `endDate`, `isActive`, `member` (ringkas atau null).

`POST /organization/pastors`:

```json
{
  "pastorName": "Pdt. Yohanes Widodo",
  "type": "PENDETA_JEMAAT",
  "memberId": null,
  "startDate": "2024-07-01",
  "decreeNumber": "045/SK/VII/2024",
  "notes": null
}
```

Respons 201.
Error: `ORG_PASTOR_ACTIVE_EXISTS` (409), `ORG_MEMBER_NOT_ACTIVE` (422), `PASTOR_NAME_REQUIRED` (422), `ORG_PASTOR_DATE_INVALID` (422).

`POST /organization/pastors/:id/end`:

```json
{ "endDate": "2026-06-30", "reason": "Penugasan selesai." }
```

## 14. GET /public/organization

Tanpa autentikasi. Rate limit per IP.

Respons 200:

```json
{
  "data": {
    "period": { "name": "Periode 2025–2030", "startDate": "2025-01-01", "endDate": "2030-12-31" },
    "positions": [
      {
        "name": "Ketua Majelis",
        "sortOrder": 10,
        "holders": [
          {
            "fullName": "Budi Santoso",
            "photoUrl": "https://cdn.example/org/budi.jpg"
          }
        ]
      }
    ],
    "pastors": [
      { "pastorName": "Pdt. Yohanes Widodo", "type": "PENDETA_JEMAAT" }
    ]
  }
}
```

Aturan:

- Tidak ada `memberId`, `nik`, `address`, `decreeNumber`, `notes`, atau `endDate` per penugasan.
- Hanya periode aktif `is_published = true` dan posisi `is_public = true`.
- Bila tidak ada periode terpublikasi: `{ "data": null }` dengan HTTP 200.
- Cache 5 menit, diinvalidasi tag `organization-public` setelah mutasi terkait.

## 15. Aturan tambahan

1. Semua mutasi memakai `expectedUpdatedAt` dan dapat mengembalikan `STALE_DATA` (409).
2. `GET /organization/periods/:id/assignments` tidak ada; gunakan `GET /organization/assignments?periodId=`.
3. Tidak ada endpoint delete untuk periode, posisi, penugasan, atau pendeta.
4. Endpoint publik tidak menerima parameter yang dapat membuka data internal.
5. Perubahan posisi/penugasan/periode memanggil `revalidateTag('organization-public')`.
