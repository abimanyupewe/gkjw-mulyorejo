# Worship — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/worship/categories` | `worship.read` | FR-WOR-001 |
| POST | `/worship/categories` | `worship.manage` | FR-WOR-001 |
| PATCH | `/worship/categories/:id` | `worship.manage` | FR-WOR-001 |
| POST | `/worship/categories/:id/deactivate` | `worship.manage` | FR-WOR-001 |
| GET | `/worship/schedules` | `worship.read` | FR-WOR-002 |
| POST | `/worship/schedules` | `worship.manage` | FR-WOR-002 |
| GET | `/worship/schedules/:id` | `worship.read` | FR-WOR-002 |
| PATCH | `/worship/schedules/:id` | `worship.manage` | FR-WOR-002, FR-WOR-004 |
| POST | `/worship/schedules/:id/publish` | `worship.publish` | FR-WOR-002 |
| POST | `/worship/schedules/:id/complete` | `worship.manage` | FR-WOR-002 |
| POST | `/worship/schedules/:id/cancel` | `worship.manage` | FR-WOR-002 |
| POST | `/worship/schedules/:id/officers` | `worship.manage` | FR-WOR-003 |
| PATCH | `/worship/schedules/:id/officers/:officerId` | `worship.manage` | FR-WOR-003 |
| DELETE | `/worship/schedules/:id/officers/:officerId` | `worship.manage` | FR-WOR-003 |
| GET | `/worship/schedules/:id/revisions` | `worship.read` | FR-WOR-004 |
| POST | `/worship/schedules/:id/attendance` | `worship.attendance.record` | FR-WOR-005 |
| PATCH | `/worship/schedules/:id/attendance` | `worship.attendance.record` | FR-WOR-005 |
| GET | `/worship/reports` | `worship.read` | FR-WOR-006 |
| GET | `/worship/reports/export` | `worship.read` + `reporting.export` | FR-WOR-006 |
| GET | `/public/worship/schedules` | publik | — |

Rate limit: 300/menit GET internal, 60/menit mutasi, 100/menit publik.

## 2. Kategori

`GET /worship/categories` — query `isActive` (default true), `page`, `limit`.

```json
{
  "data": [
    {
      "id": "...",
      "code": "IBADAH_MINGGU",
      "name": "Ibadah Minggu",
      "defaultDay": 7,
      "defaultTime": "07:00",
      "scheduleCount": 48,
      "isActive": true,
      "sortOrder": 10
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
}
```

`POST /worship/categories`:

```json
{
  "code": "IBADAH_MINGGU",
  "name": "Ibadah Minggu",
  "defaultDay": 7,
  "defaultTime": "07:00",
  "description": "Ibadah umum hari Minggu.",
  "sortOrder": 10
}
```

Error: `WOR_CATEGORY_CODE_DUPLICATE` (409), `VALIDATION_ERROR` (422).

`PATCH /worship/categories/:id` — `code` diubah setelah dipakai jadwal → 422 `WOR_CATEGORY_CODE_IMMUTABLE`.

`POST /worship/categories/:id/deactivate` — request `{ "reason": "..." }`; error `WOR_CATEGORY_IN_USE` (409).

## 3. GET /worship/schedules

Query: `from`, `to` (default bulan berjalan), `categoryId`, `status`, `hasAttendance`, `preacherMemberId`, `page`, `limit`, `sort` (`serviceDate`, `createdAt`).

```json
{
  "data": [
    {
      "id": "...",
      "category": { "id": "...", "code": "IBADAH_MINGGU", "name": "Ibadah Minggu" },
      "serviceDate": "2026-11-29",
      "startTime": "07:00",
      "endTime": "08:30",
      "location": "Gedung Gereja",
      "theme": "Berjalan dalam Terang",
      "status": "PUBLISHED",
      "officerCount": 6,
      "hasAttendance": false,
      "publishedAt": "2026-11-20T10:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 5, "totalPages": 1 }
}
```

## 4. POST /worship/schedules

```json
{
  "categoryId": "...",
  "serviceDate": "2026-11-29",
  "startTime": "07:00",
  "endTime": "08:30",
  "location": "Gedung Gereja",
  "theme": "Berjalan dalam Terang",
  "notes": "Ibadah perjamuan kudus."
}
```

Respons 201 dengan objek jadwal lengkap, `status: "DRAFT"`.

Error:

| HTTP | code | Kondisi |
| :--- | :--- | :--- |
| 409 | `WOR_SCHEDULE_DUPLICATE` | Slot sama sudah ada |
| 422 | `WOR_DATE_OUT_OF_RANGE` | Di luar 2000-01-01 s.d. +2 tahun |
| 422 | `WOR_TIME_INVALID` | `endTime <= startTime` |
| 422 | `WOR_DURATION_INVALID` | Di luar 30 menit–6 jam |
| 422 | `WOR_CATEGORY_INACTIVE` | Kategori nonaktif |

## 5. PATCH /worship/schedules/:id

Request `DRAFT`:

```json
{
  "theme": "Berjalan dalam Terang",
  "expectedUpdatedAt": "2026-11-20T10:00:00+07:00"
}
```

Request `PUBLISHED` (wajib `reason`):

```json
{
  "startTime": "07:30",
  "endTime": "09:00",
  "reason": "Penyesuaian jadwal karena renovasi ruang ibadah.",
  "expectedUpdatedAt": "2026-11-20T10:00:00+07:00"
}
```

Respons 200:

```json
{
  "data": {
    "id": "...",
    "startTime": "07:30",
    "endTime": "09:00",
    "status": "PUBLISHED",
    "revision": { "id": "...", "revisionNumber": 3 },
    "notified": true
  }
}
```

Error: `WOR_REVISION_REASON_REQUIRED` (422), `WOR_NO_CHANGES` (422), `WOR_SCHEDULE_LOCKED` (409), `STALE_DATA` (409).

## 6. Publikasi dan status

`POST /worship/schedules/:id/publish` — tanpa body.

Error: `WOR_PREACHER_REQUIRED` (422), `WOR_SCHEDULE_LOCKED` (409).

Respons:

```json
{ "data": { "id": "...", "status": "PUBLISHED", "publishedAt": "2026-11-20T10:05:00+07:00" } }
```

`POST /worship/schedules/:id/complete` — request `{ "completedAt": "2026-11-29T09:00:00+07:00" }` opsional. Hanya dari `PUBLISHED`, atau dari `DRAFT` untuk pencatatan historis.

`POST /worship/schedules/:id/cancel`:

```json
{ "reason": "Pendeta berhalangan dan ibadah digabung ke sesi kedua." }
```

Error: `WOR_CANCEL_REASON_REQUIRED` (422), `WOR_SCHEDULE_LOCKED` (409). Memicu notifikasi pembatalan.

## 7. Petugas

`POST /worship/schedules/:id/officers`:

```json
{
  "role": "PENGKHOTBAH",
  "memberId": "0193f2c4-0000-7000-8000-000000000123"
}
```

Petugas eksternal:

```json
{
  "role": "PENGKHOTBAH",
  "externalName": "Pdt. Daniel Saputra",
  "externalOrigin": "GKJW Jemaat Wiyung",
  "externalContact": "08123456789",
  "note": "Diundang majelis."
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "role": "PENGKHOTBAH",
    "member": { "id": "...", "fullName": "Pdt. Yohanes Widodo", "memberNumber": "MBR-000045" },
    "externalName": null,
    "externalOrigin": null,
    "note": null
  }
}
```

`externalContact` tidak pernah dikembalikan; hanya ditampilkan di CMS kepada `worship.manage` melalui field terpisah `contactMasked` bila diperlukan. Keputusan: field ini tidak dikembalikan sama sekali pada API publik, dan pada API internal dikembalikan hanya bila `worship.manage`.

Error:

| HTTP | code |
| :--- | :--- |
| 422 | `WOR_OFFICER_IDENTITY_CONFLICT` |
| 422 | `WOR_OFFICER_IDENTITY_REQUIRED` |
| 409 | `WOR_OFFICER_DUPLICATE_MEMBER` |
| 409 | `WOR_OFFICER_ROLE_FULL` |
| 422 | `WOR_MEMBER_NOT_ACTIVE` |
| 409 | `WOR_SCHEDULE_LOCKED` |

`PATCH /worship/schedules/:id/officers/:officerId` — mengubah peran, identitas, catatan, urutan. Perubahan pada jadwal `PUBLISHED` wajib `reason`.

`DELETE /worship/schedules/:id/officers/:officerId` — query `reason` wajib untuk jadwal `PUBLISHED`.

## 8. GET /worship/schedules/:id/revisions

```json
{
  "data": [
    {
      "id": "...",
      "revisionNumber": 3,
      "changedFields": ["startTime", "endTime"],
      "before": { "startTime": "07:00", "endTime": "08:30" },
      "after": { "startTime": "07:30", "endTime": "09:00" },
      "reason": "Penyesuaian jadwal karena renovasi ruang ibadah.",
      "actor": { "id": "...", "name": "Admin Gereja" },
      "createdAt": "2026-11-20T10:10:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1 }
}
```

## 9. Kehadiran

`POST /worship/schedules/:id/attendance`:

```json
{ "memberCount": 120, "guestCount": 15, "notes": "Termasuk tamu dari GKJW Wiyung." }
```

Respons 201:

```json
{
  "data": {
    "scheduleId": "...",
    "memberCount": 120,
    "guestCount": 15,
    "totalCount": 135,
    "recordedAt": "2026-11-29T09:15:00+07:00"
  }
}
```

`PATCH /worship/schedules/:id/attendance`:

```json
{
  "memberCount": 118,
  "guestCount": 15,
  "reason": "Koreksi jumlah anggota setelah rekap ulang.",
  "expectedUpdatedAt": "2026-11-29T09:15:00+07:00"
}
```

Error: `WOR_ATTENDANCE_FUTURE` (422), `WOR_ATTENDANCE_EXISTS` (409), `WOR_ATTENDANCE_CANCELLED` (422), `WOR_ATTENDANCE_TOO_LARGE` (422), `VALIDATION_ERROR` (422).

## 10. Laporan

`GET /worship/reports?from=2026-01-01&to=2026-11-30&categoryId=&groupBy=MONTH`

```json
{
  "data": {
    "summary": {
      "scheduleCount": 42,
      "cancelledCount": 2,
      "completedWithoutAttendance": 3,
      "totalAttendance": 5120,
      "averageAttendance": 131.3
    },
    "groups": [
      { "key": "2026-01", "scheduleCount": 4, "totalAttendance": 480, "averageAttendance": 120 },
      { "key": "2026-02", "scheduleCount": 4, "totalAttendance": 510, "averageAttendance": 127.5 }
    ]
  }
}
```

`groupBy`: `MONTH`, `CATEGORY`, `LOCATION`.

`GET /worship/reports/export?format=csv|xlsx` — parameter sama. Respons stream berkas dengan `Content-Disposition: attachment`. Kolom: `tanggal, kategori, tema, lokasi, jumlah_anggota, jumlah_tamu, total, status`.

Error: `WOR_REPORT_RANGE_TOO_LONG` (422), `REPORT_TOO_LARGE` (422), 403 bila tanpa `reporting.export`.

## 11. GET /public/worship/schedules

Tanpa autentikasi. Query `from`, `to` (maks 90 hari), `categoryCode`, `limit` (maks 50).

```json
{
  "data": [
    {
      "serviceDate": "2026-11-29",
      "startTime": "07:00",
      "endTime": "08:30",
      "category": "Ibadah Minggu",
      "location": "Gedung Gereja",
      "theme": "Berjalan dalam Terang",
      "officers": [
        { "role": "PENGKHOTBAH", "name": "Pdt. Yohanes Widodo", "origin": null },
        { "role": "LITURGI", "name": "Budi Santoso", "origin": null }
      ]
    }
  ]
}
```

Aturan:

- Hanya `status = PUBLISHED` dan `service_date >= hari ini`.
- Tanpa `id`, `memberId`, `externalContact`, catatan, dan rekap kehadiran.
- Petugas eksternal memakai `externalName`; `origin` hanya diisi bila bukan anggota.
- Cache 5 menit, tag `worship-public`.
- `detail` jadwal tidak dibuat terpisah; satu endpoint cukup.

## 12. Aturan tambahan

1. Mutasi jadwal dan kehadiran memakai `expectedUpdatedAt`.
2. Perubahan yang memicu revisi: seluruh field jadwal kecuali `notes`, dan seluruh field petugas kecuali `sortOrder`.
3. Setiap mutasi memanggil `revalidateTag('worship-public')`.
4. Waktu dikirim dalam format `HH:MM` 24 jam, tanggal `YYYY-MM-DD`.
5. Semua waktu ditafsirkan `Asia/Jakarta`.
6. Tidak ada endpoint delete jadwal.
