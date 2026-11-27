# Ministries — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/ministries/categories` | `ministries.read` | FR-MIN-001 |
| POST | `/ministries/categories` | `ministries.manage` | FR-MIN-001 |
| PATCH | `/ministries/categories/:id` | `ministries.manage` | FR-MIN-001 |
| GET | `/ministries` | `ministries.read` | FR-MIN-005 |
| POST | `/ministries` | `ministries.manage` | FR-MIN-002 |
| GET | `/ministries/:id` | `ministries.read` | FR-MIN-005 |
| PATCH | `/ministries/:id` | `ministries.manage` | FR-MIN-002 |
| POST | `/ministries/:id/deactivate` | `ministries.manage` | FR-MIN-002 |
| POST | `/ministries/:id/activate` | `ministries.manage` | FR-MIN-002 |
| GET | `/ministries/:id/periods` | `ministries.read` | FR-MIN-002 |
| POST | `/ministries/:id/periods` | `ministries.manage` | FR-MIN-002 |
| POST | `/ministries/:id/periods/:periodId/activate` | `ministries.manage` | FR-MIN-002 |
| GET | `/ministries/:id/positions` | `ministries.read` | FR-MIN-004 |
| POST | `/ministries/:id/positions` | `ministries.manage` | FR-MIN-004 |
| PATCH | `/ministries/:id/positions/:positionId` | `ministries.manage` | FR-MIN-004 |
| POST | `/ministries/:id/members` | `ministries.member.manage` | FR-MIN-003 |
| POST | `/ministries/:id/members/:membershipId/remove` | `ministries.member.manage` | FR-MIN-003 |
| POST | `/ministries/:id/assignments` | `ministries.manage` | FR-MIN-004 |
| POST | `/ministries/:id/assignments/:assignmentId/end` | `ministries.manage` | FR-MIN-004 |
| GET | `/public/ministries` | publik | FR-MIN-005 |

Rate limit: 300/menit GET internal, 60/menit mutasi, 100/menit publik.

## 2. Kategori

`GET /ministries/categories` — query `isActive`, `page`, `limit`.

```json
{
  "data": [
    { "id": "...", "code": "MUSIK", "name": "Musik", "ministryCount": 2, "isActive": true, "sortOrder": 20 }
  ],
  "meta": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
}
```

`POST /ministries/categories`:

```json
{ "code": "MUSIK", "name": "Musik", "description": "Pelayanan musik dan pujian.", "sortOrder": 20 }
```

Error: `MIN_CATEGORY_CODE_DUPLICATE` (409), `VALIDATION_ERROR` (422).

`PATCH /ministries/categories/:id` — hanya `name`, `description`, `sortOrder`, `isActive`. `code` dikirim → 422 `MIN_CATEGORY_CODE_IMMUTABLE`.

## 3. Komisi

`GET /ministries` — query `search`, `categoryId`, `status` (default `ACTIVE`), `isPublic`, `page`, `limit`, `sort` (`name`, `code`, `sortOrder`, `createdAt`).

```json
{
  "data": [
    {
      "id": "...",
      "code": "MUSIK",
      "name": "Komisi Musik",
      "category": { "id": "...", "code": "MUSIK", "name": "Musik" },
      "activeMemberCount": 18,
      "activePeriod": { "id": "...", "name": "Periode 2025–2028" },
      "status": "ACTIVE",
      "isPublic": true,
      "sortOrder": 20
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
}
```

`POST /ministries`:

```json
{
  "code": "MUSIK",
  "name": "Komisi Musik",
  "categoryId": "...",
  "description": "Pelayanan musik dan pujian.",
  "establishedDate": "2015-06-01",
  "isPublic": true,
  "sortOrder": 20
}
```

Respons 201.

Error: `MIN_CODE_DUPLICATE` (409), `MIN_CATEGORY_INACTIVE` (422), `MIN_ESTABLISHED_DATE_FUTURE` (422).

`PATCH /ministries/:id` — wajib `expectedUpdatedAt`; `code` immutable setelah ada anggota → `MIN_CODE_IMMUTABLE`.

`POST /ministries/:id/deactivate`:

```json
{ "reason": "Komisi digabung ke Komisi Pelayanan." }
```

Error: `MIN_HAS_ACTIVE_MEMBERS` (409), `MIN_HAS_ACTIVE_PERIOD` (409).

Respons 200: `{ "data": { "id": "...", "status": "INACTIVE" } }`.

## 4. Periode

`GET /ministries/:id/periods` — semua periode, termasuk arsip.

`POST /ministries/:id/periods`:

```json
{ "name": "Periode 2025–2028", "startDate": "2025-01-01", "endDate": "2028-12-31" }
```

Respons 201.

Error: `MIN_PERIOD_OVERLAP` (409), `VALIDATION_ERROR` (422).

`POST /ministries/:id/periods/:periodId/activate`:

```json
{ "deactivateCurrent": true }
```

Bila sudah ada periode aktif dan `deactivateCurrent` false: 409 `MIN_PERIOD_ACTIVE_EXISTS`.

## 5. Keanggotaan

`POST /ministries/:id/members`:

```json
{
  "memberId": "0193f2c4-0000-7000-8000-000000000123",
  "periodId": "0193f2c4-0000-7000-8000-000000000301",
  "joinedAt": "2025-02-01",
  "notes": null
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "memberId": "...",
    "periodId": "...",
    "joinedAt": "2025-02-01",
    "leftAt": null,
    "member": { "fullName": "Budi Santoso", "memberNumber": "MBR-000123" }
  }
}
```

Error:

| HTTP | code | Kondisi |
| :--- | :--- | :--- |
| 409 | `MIN_MEMBER_ALREADY_JOINED` | Sudah anggota aktif komisi |
| 422 | `MIN_MEMBER_NOT_ACTIVE` | Anggota tidak aktif |
| 422 | `MIN_JOIN_OUTSIDE_PERIOD` | Tanggal di luar periode |
| 422 | `MIN_PERIOD_INACTIVE` | Periode nonaktif |
| 422 | `MIN_MINISTRY_INACTIVE` | Komisi nonaktif |

`POST /ministries/:id/members/:membershipId/remove`:

```json
{ "leftAt": "2026-11-26", "reason": "Pindah domisili." }
```

Error: `MIN_MEMBER_HAS_ACTIVE_POSITION` (409), `MIN_LEAVE_BEFORE_JOIN` (422), `VALIDATION_ERROR` (422).

## 6. Jabatan dan penugasan

`POST /ministries/:id/positions`:

```json
{ "code": "KETUA", "name": "Ketua Komisi", "maxHolders": 1, "sortOrder": 10 }
```

`POST /ministries/:id/assignments`:

```json
{
  "membershipId": "...",
  "positionId": "...",
  "startDate": "2025-02-01"
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "membershipId": "...",
    "position": { "id": "...", "code": "KETUA", "name": "Ketua Komisi" },
    "member": { "fullName": "Budi Santoso", "memberNumber": "MBR-000123" },
    "startDate": "2025-02-01",
    "endDate": null,
    "isActive": true
  }
}
```

Error:

| HTTP | code | Kondisi |
| :--- | :--- | :--- |
| 409 | `MIN_POSITION_FULL` | Kapasitas penuh |
| 409 | `MIN_ASSIGNMENT_CONFLICT` | Anggota sudah punya jabatan aktif di komisi ini |
| 422 | `MIN_ASSIGNMENT_NOT_MEMBER` | Bukan anggota periode tersebut |
| 422 | `MIN_POSITION_MISMATCH` | Jabatan milik komisi lain |
| 422 | `MIN_ASSIGNMENT_OUTSIDE_PERIOD` | Tanggal di luar periode |

`POST /ministries/:id/assignments/:assignmentId/end`:

```json
{ "endDate": "2026-11-26", "reason": "Masa jabatan berakhir." }
```

Error: `VALIDATION_ERROR` (422) bila alasan < 10 karakter.

## 7. GET /ministries/:id

Respons:

```json
{
  "data": {
    "id": "...",
    "code": "MUSIK",
    "name": "Komisi Musik",
    "description": "Pelayanan musik dan pujian.",
    "status": "ACTIVE",
    "category": { "id": "...", "code": "MUSIK", "name": "Musik" },
    "periods": [
      { "id": "...", "name": "Periode 2025–2028", "startDate": "2025-01-01", "endDate": "2028-12-31", "isActive": true }
    ],
    "positions": [
      { "id": "...", "code": "KETUA", "name": "Ketua Komisi", "maxHolders": 1, "activeHolderCount": 1 }
    ],
    "members": [
      {
        "membershipId": "...",
        "member": { "id": "...", "fullName": "Budi Santoso", "memberNumber": "MBR-000123" },
        "periodId": "...",
        "joinedAt": "2025-02-01",
        "position": { "id": "...", "name": "Ketua Komisi" }
      }
    ]
  }
}
```

`members` mengikuti periode aktif secara default; query `?periodId=` untuk periode lain.

## 8. GET /public/ministries

```json
{
  "data": [
    {
      "code": "MUSIK",
      "name": "Komisi Musik",
      "description": "Pelayanan musik dan pujian.",
      "category": "Musik",
      "activeMemberCount": 18,
      "leaders": [
        { "position": "Ketua Komisi", "fullName": "Budi Santoso" }
      ]
    }
  ]
}
```

Aturan:

- Hanya `status = ACTIVE` dan `is_public = true`.
- Hanya jabatan aktif pada periode aktif.
- Tidak ada `memberId`, `membershipId`, kontak, atau data pribadi lain.
- Cache 5 menit, invalidasi tag `ministries-public`.

## 9. Aturan tambahan

1. Mutasi komisi memakai `expectedUpdatedAt` dan dapat mengembalikan `STALE_DATA` (409).
2. Tidak ada endpoint delete komisi, periode, jabatan, keanggotaan, atau penugasan.
3. Perubahan komisi/keanggotaan/jabatan memanggil `revalidateTag('ministries-public')`.
4. Domain `finance` membaca status komisi melalui `ministriesService.getActiveMinistry(id)`; domain ini tidak menyediakan query keuangan.
5. Pencarian anggota memakai `GET /members?status=ACTIVE&search=`. Domain ini tidak menduplikasi endpoint anggota.
