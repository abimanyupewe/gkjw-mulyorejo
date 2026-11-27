# Families — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/families` | `families.read` | FR-FAM-005 |
| POST | `/families` | `families.create` | FR-FAM-001 |
| GET | `/families/:id` | `families.read` | FR-FAM-005 |
| PATCH | `/families/:id` | `families.update` | FR-FAM-004 |
| POST | `/families/:id/members` | `families.member.assign` | FR-FAM-002 |
| POST | `/families/:id/members/:memberId/remove` | `families.member.remove` | FR-FAM-003 |
| PATCH | `/families/:id/head` | `families.update` | FR-FAM-006 |
| POST | `/families/:id/deactivate` | `families.update` | FR-FAM-007 |
| POST | `/families/:id/activate` | `families.update` | FR-FAM-007 |
| GET | `/families/export` | `families.export` | FR-FAM-008 |

Rate limit: 300/menit untuk GET, 60/menit untuk mutasi, 10/jam untuk export.

## 2. GET /families

Query: `search` (2–100), `status` (default `ACTIVE`), `city`, `minMembers`, `page`, `limit` (maks 100), `sort` (`name`, `familyNumber`, `createdAt`), `order`.

Respons 200:

```json
{
  "data": [
    {
      "id": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
      "familyNumber": "FAM-000045",
      "name": "Keluarga Budi Santoso",
      "headMember": { "id": "...", "fullName": "Budi Santoso", "memberNumber": "MBR-000123" },
      "activeMemberCount": 4,
      "address": { "city": "Surabaya", "province": "Jawa Timur" },
      "status": "ACTIVE",
      "updatedAt": "2026-11-20T10:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 45, "totalPages": 3 }
}
```

Aturan: pencarian mencocokkan nama keluarga, nomor keluarga, atau nama kepala keluarga. Anggota `DECEASED` tidak dihitung dalam `activeMemberCount`.

## 3. GET /families/:id

Respons menambahkan:

- `address` lengkap
- `phone`
- `members`: baris aktif dengan `memberId`, `fullName`, `memberNumber`, `role`, `joinedAt`, `age`
- `history`: baris dengan `leftAt` tidak null, diurutkan `left_at DESC`, dengan `reason`
- `headMemberId`

```json
{
  "data": {
    "id": "...",
    "familyNumber": "FAM-000045",
    "name": "Keluarga Budi Santoso",
    "headMemberId": "0193f2c4-0000-7000-8000-000000000123",
    "status": "ACTIVE",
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
    "phone": "+62315999999",
    "members": [
      { "memberId": "...", "fullName": "Budi Santoso", "memberNumber": "MBR-000123", "role": "HEAD", "joinedAt": "2020-01-01", "age": 41 },
      { "memberId": "...", "fullName": "Siti Santoso", "memberNumber": "MBR-000124", "role": "SPOUSE", "joinedAt": "2020-01-01", "age": 38 }
    ],
    "history": [
      { "memberId": "...", "fullName": "Agus Santoso", "role": "CHILD", "joinedAt": "2020-01-01", "leftAt": "2026-10-01", "reason": "Pindah domisili." }
    ],
    "updatedAt": "2026-11-20T10:00:00+07:00"
  }
}
```

## 4. POST /families

Request:

```json
{
  "headMemberId": "0193f2c4-0000-7000-8000-000000000123",
  "name": "Keluarga Budi Santoso",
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
  "phone": "0315999999"
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "familyNumber": "FAM-000046",
    "name": "Keluarga Budi Santoso",
    "headMemberId": "...",
    "status": "ACTIVE",
    "createdAt": "2026-11-26T09:30:00+07:00"
  }
}
```

Error: `FAM_MEMBER_ALREADY_ASSIGNED` (409), `FAM_MEMBER_NOT_ACTIVE` (422), `MBR_NOT_FOUND` (404), `VALIDATION_ERROR` (422).

Aturan: `name` opsional; bila kosong, server mengisi \"Keluarga <nama kepala>\".

## 5. PATCH /families/:id

Request (field berubah + `expectedUpdatedAt`):

```json
{
  "name": "Keluarga Budi & Siti Santoso",
  "address": { "street": "Jl. Mulyorejo No. 12", "city": "Surabaya", "province": "Jawa Timur" },
  "expectedUpdatedAt": "2026-11-20T10:00:00+07:00"
}
```

Respons 200: data keluarga terbaru. Error: `STALE_DATA` (409), `VALIDATION_ERROR` (422).

Aturan: `familyNumber`, `headMemberId`, `status` tidak dapat diubah lewat endpoint ini. `headMemberId` diubah lewat FR-FAM-006.

## 6. POST /families/:id/members

Request:

```json
{
  "memberId": "0193f2c4-0000-7000-8000-000000000125",
  "role": "CHILD",
  "joinedAt": "2026-11-26"
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "familyId": "...",
    "memberId": "...",
    "role": "CHILD",
    "joinedAt": "2026-11-26",
    "leftAt": null
  }
}
```

Error:

| HTTP | code | Kondisi |
| :--- | :--- | :--- |
| 409 | `FAM_MEMBER_ALREADY_ASSIGNED` | Anggota sudah punya keluarga aktif |
| 422 | `FAM_MEMBER_NOT_ACTIVE` | Anggota `INACTIVE`, `TRANSFERRED`, `DECEASED` |
| 422 | `FAM_HEAD_MUST_BE_UNIQUE` | `role: HEAD` dikirim |
| 422 | `FAM_JOIN_DATE_FUTURE` | `joinedAt` masa depan |
| 422 | `FAM_FAMILY_INACTIVE` | Keluarga nonaktif |

Error `FAM_MEMBER_ALREADY_ASSIGNED` menyertakan `details` berisi `familyNumber` dan `familyName` keluarga saat ini.

## 7. POST /families/:id/members/:memberId/remove

Request:

```json
{
  "leftAt": "2026-11-26",
  "reason": "Pindah domisili ke luar kota."
}
```

Respons 200:

```json
{
  "data": {
    "memberId": "...",
    "familyId": "...",
    "leftAt": "2026-11-26",
    "reason": "Pindah domisili ke luar kota."
  }
}
```

Error: `FAM_HEAD_REMOVAL_BLOCKED` (422), `FAM_LEAVE_BEFORE_JOIN` (422), `FAM_LEAVE_DATE_FUTURE` (422), `FAM_MEMBERSHIP_INACTIVE` (409).

## 8. PATCH /families/:id/head

Request:

```json
{
  "headMemberId": "0193f2c4-0000-7000-8000-000000000124",
  "previousHeadRole": "SPOUSE",
  "reason": "Kepala keluarga lama telah meninggal."
}
```

Respons 200:

```json
{
  "data": {
    "familyId": "...",
    "headMemberId": "0193f2c4-0000-7000-8000-000000000124",
    "previousHeadId": "0193f2c4-0000-7000-8000-000000000123",
    "previousHeadRole": "SPOUSE"
  }
}
```

Aturan:

- `headMemberId` harus anggota aktif keluarga tersebut.
- `previousHeadRole` menentukan peran kepala lama setelah perubahan: `SPOUSE`, `CHILD`, atau `OTHER`.
- Operasi atomik: `families.head_member_id`, peran kepala lama, peran kepala baru.
- Error: `FAM_HEAD_NOT_MEMBER`, `FAM_MEMBER_NOT_ACTIVE`, `FAM_HEAD_UNCHANGED`, `FAM_REASON_REQUIRED`.

## 9. Status keluarga

`POST /families/:id/deactivate`

```json
{ "reason": "Seluruh anggota telah pindah ke jemaat lain." }
```

Respons 200: `{ "data": { "id": "...", "status": "INACTIVE" } }`
Error: `FAM_FAMILY_HAS_ACTIVE_MEMBERS` (422), `FAM_REASON_REQUIRED` (422).

`POST /families/:id/activate`

```json
{ "reason": "Keluarga aktif kembali setelah anggota kembali." }
```

Respons 200: `{ "data": { "id": "...", "status": "ACTIVE" } }`
Error: `FAM_NO_ACTIVE_MEMBER` (422) bila tidak ada anggota aktif.

## 10. GET /families/export

Query: filter sama, ditambah `format` (`pdf`, `xlsx`, `csv`).

Respons:

```json
{
  "data": {
    "downloadUrl": "https://storage.example/signed?...",
    "expiresAt": "2026-11-26T10:15:00+07:00",
    "rowCount": 45,
    "format": "xlsx"
  }
}
```

Kolom: Nomor Keluarga, Nama Keluarga, Kepala Keluarga, Jumlah Anggota, Alamat, Telepon. Tidak ada NIK.

Error: `FAM_EXPORT_TOO_LARGE` (422) bila > 10.000 baris.

## 11. Kode error tambahan

| Kode | HTTP | Kapan |
| :--- | :--- | :--- |
| `FAM_NO_ACTIVE_MEMBER` | 422 | Aktivasi keluarga tanpa anggota aktif |
| `STALE_DATA` | 409 | `expectedUpdatedAt` tidak cocok |
| `FAMILY_NOT_FOUND` | 404 | ID tidak ada (alias `FAM_NOT_FOUND`) |

## 12. Aturan tambahan

1. Pencarian anggota untuk ditambahkan memakai `GET /members?hasFamily=false&status=ACTIVE`. Domain ini tidak menyediakan endpoint pencarian anggota sendiri.
2. Semua mutasi memakai transaksi database karena menyentuh `families` dan `family_members` sekaligus.
3. `GET /families/:id` tidak menyembunyikan riwayat keluar; ini data internal, bukan rahasia.
4. Tidak ada endpoint hapus keluarga.
