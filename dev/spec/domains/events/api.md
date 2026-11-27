# Events — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

## 1. Daftar endpoint

| Method | Path | Permission | FR |
| :--- | :--- | :--- | :--- |
| GET | `/events` | `events.read` | FR-EVT-001 |
| POST | `/events` | `events.manage` | FR-EVT-001 |
| GET | `/events/:id` | `events.read` | FR-EVT-001 |
| PATCH | `/events/:id` | `events.manage` | FR-EVT-001 |
| POST | `/events/:id/publish` | `events.manage` | FR-EVT-001 |
| POST | `/events/:id/complete` | `events.manage` | FR-EVT-001 |
| POST | `/events/:id/cancel` | `events.manage` | FR-EVT-001 |
| POST | `/events/:id/schedules` | `events.manage` | FR-EVT-002 |
| PATCH | `/events/:id/schedules/:scheduleId` | `events.manage` | FR-EVT-002 |
| DELETE | `/events/:id/schedules/:scheduleId` | `events.manage` | FR-EVT-002 |
| PUT | `/events/:id/registration` | `events.registration.manage` | FR-EVT-003 |
| POST | `/events/:id/registration/open` | `events.registration.manage` | FR-EVT-003 |
| POST | `/events/:id/registration/close` | `events.registration.manage` | FR-EVT-003 |
| GET | `/events/:id/participants` | `events.read` | FR-EVT-004 |
| POST | `/events/:id/participants` | `events.participant.manage` | FR-EVT-004 |
| POST | `/events/:id/participants/:participantId/status` | `events.participant.manage` | FR-EVT-005 |
| GET | `/public/events` | publik | — |
| GET | `/public/events/:slug` | publik | — |
| POST | `/public/events/:slug/registrations` | publik, rate limited | FR-EVT-004 |

Rate limit: 300/menit GET internal, 60/menit mutasi, 60/menit publik; pendaftaran publik 5/jam/IP.

## 2. GET /events

Query: `status`, `category`, `search`, `from`, `to`, `page`, `limit`, `sort` (`firstScheduleDate`, `createdAt`, `title`).

```json
{
  "data": [
    {
      "id": "...",
      "title": "Retret Pemuda 2026",
      "slug": "retret-pemuda-2026",
      "category": "PENDIDIKAN",
      "status": "PUBLISHED",
      "firstScheduleDate": "2026-12-18",
      "lastScheduleDate": "2026-12-20",
      "scheduleCount": 3,
      "activeParticipantCount": 42,
      "registrationStatus": "OPEN",
      "quota": 60,
      "isPublic": true
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1 }
}
```

## 3. POST /events

```json
{
  "title": "Retret Pemuda 2026",
  "slug": "retret-pemuda-2026",
  "category": "PENDIDIKAN",
  "description": "Retret tahunan pemuda jemaat.",
  "coverImageUrl": "https://cdn.example/events/retret-2026.jpg",
  "isPublic": true
}
```

Respons 201 dengan `status: "DRAFT"`.

`PATCH /events/:id` — field sama; wajib `expectedUpdatedAt`. Error `EVT_EVENT_LOCKED` (409), `STALE_DATA` (409).

## 4. Status event

`POST /events/:id/publish`:

```json
{ "confirmScheduleReviewed": true }
```

Error: `EVT_SCHEDULE_REQUIRED` (422), `EVT_DESCRIPTION_REQUIRED` (422), `EVT_EVENT_LOCKED` (409).

`POST /events/:id/complete` — tanpa body; hanya dari `PUBLISHED`.

`POST /events/:id/cancel`:

```json
{ "reason": "Lokasi tidak tersedia dan panitia membatalkan kegiatan." }
```

Respons:

```json
{
  "data": {
    "id": "...",
    "status": "CANCELLED",
    "cancelledParticipants": 42,
    "notificationsQueued": 40
  }
}
```

Error: `EVT_CANCEL_REASON_REQUIRED` (422), `EVT_EVENT_LOCKED` (409).

## 5. Jadwal

`POST /events/:id/schedules`:

```json
{
  "title": "Sesi Pembukaan",
  "scheduleDate": "2026-12-18",
  "startTime": "16:00",
  "endTime": "20:00",
  "location": "Wisma Retret Malang",
  "notes": "Peserta berkumpul 15:30."
}
```

`PATCH /events/:id/schedules/:scheduleId` — field sama; pada event `PUBLISHED` perubahan tanggal/jam/lokasi memicu notifikasi.

`DELETE /events/:id/schedules/:scheduleId` — error `EVT_LAST_SCHEDULE` (422) bila jadwal terakhir event `PUBLISHED`.

Error: `EVT_SCHEDULE_OVERLAP` (409), `EVT_SCHEDULE_TIME_INVALID` (422), `EVT_EVENT_LOCKED` (409).

## 6. Pendaftaran

`PUT /events/:id/registration`:

```json
{
  "opensAt": "2026-11-27T08:00:00+07:00",
  "closesAt": "2026-12-15T23:59:00+07:00",
  "quota": 60
}
```

`POST /events/:id/registration/open` — tanpa body. Validasi event `PUBLISHED`.

`POST /events/:id/registration/close`:

```json
{ "reason": "Kuota terisi lebih cepat dari perkiraan." }
```

Respons konfigurasi:

```json
{
  "data": {
    "eventId": "...",
    "opensAt": "2026-11-27T08:00:00+07:00",
    "closesAt": "2026-12-15T23:59:00+07:00",
    "quota": 60,
    "isOpen": true,
    "effectiveStatus": "OPEN",
    "activeParticipantCount": 42
  }
}
```

Error: `EVT_REGISTRATION_PERIOD_INVALID` (422), `EVT_REGISTRATION_AFTER_SCHEDULE` (422), `EVT_QUOTA_INVALID` (422), `EVT_QUOTA_BELOW_REGISTERED` (409), `EVT_EVENT_NOT_PUBLISHED` (422).

## 7. Peserta

`GET /events/:id/participants` — query `status`, `search`, `page`, `limit`.

```json
{
  "data": [
    {
      "id": "...",
      "member": { "id": "...", "fullName": "Budi Santoso", "memberNumber": "MBR-000123" },
      "displayName": "Budi Santoso",
      "externalEmail": null,
      "externalPhone": null,
      "externalOrigin": null,
      "status": "CONFIRMED",
      "registeredAt": "2026-11-27T09:12:00+07:00",
      "confirmedAt": "2026-11-27T10:00:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
}
```

Catatan: `externalEmail`/`externalPhone` hanya dikembalikan bila pelaku punya `events.participant.manage`; selain itu null.

`POST /events/:id/participants`:

```json
{
  "memberId": "0193f2c4-0000-7000-8000-000000000123",
  "status": "CONFIRMED",
  "notes": "Peserta dari Komisi Pemuda."
}
```

atau eksternal:

```json
{
  "externalName": "Yohana Putri",
  "externalEmail": "yohana@example.com",
  "externalPhone": "081234567890",
  "externalOrigin": "GKJW Wiyung"
}
```

Respons 201.

Error: `EVT_REGISTRATION_NOT_OPEN` (422) untuk jalur publik; jalur staf boleh menambah meski pendaftaran `CLOSED` selama event belum selesai. `EVT_QUOTA_FULL` (409), `EVT_PARTICIPANT_DUPLICATE` (409), `EVT_PARTICIPANT_IDENTITY_CONFLICT` (422).

`POST /events/:id/participants/:participantId/status`:

```json
{ "status": "ATTENDED", "reason": null }
```

Error: `EVT_STATUS_TRANSITION_INVALID` (409), `EVT_EVENT_NOT_STARTED` (422), `EVT_EVENT_ALREADY_STARTED` (422), 403 untuk koreksi `NO_SHOW` oleh selain `admin_gereja`.

Pembatalan peserta memakai endpoint status dengan `{ "status": "CANCELLED", "reason": "..." }`; alasan wajib 10–200 karakter.

## 8. GET /public/events

Query: `category`, `month`, `page`, `limit` (maks 24).

```json
{
  "data": [
    {
      "slug": "retret-pemuda-2026",
      "title": "Retret Pemuda 2026",
      "category": "PENDIDIKAN",
      "summary": "Retret tahunan pemuda jemaat.",
      "coverImageUrl": "https://cdn.example/events/retret-2026.jpg",
      "firstScheduleDate": "2026-12-18",
      "lastScheduleDate": "2026-12-20",
      "registrationStatus": "OPEN",
      "remainingQuota": 18
    }
  ]
}
```

Aturan: hanya `PUBLISHED`, `is_public = true`, `last_schedule_date >= hari ini`. Tanpa daftar peserta, tanpa email, tanpa catatan internal.

## 9. GET /public/events/:slug

```json
{
  "data": {
    "slug": "retret-pemuda-2026",
    "title": "Retret Pemuda 2026",
    "category": "PENDIDIKAN",
    "description": "Retret tahunan pemuda jemaat.",
    "coverImageUrl": "https://cdn.example/events/retret-2026.jpg",
    "schedules": [
      {
        "title": "Sesi Pembukaan",
        "scheduleDate": "2026-12-18",
        "startTime": "16:00",
        "endTime": "20:00",
        "location": "Wisma Retret Malang"
      }
    ],
    "registration": {
      "status": "OPEN",
      "opensAt": "2026-11-27T08:00:00+07:00",
      "closesAt": "2026-12-15T23:59:00+07:00",
      "quota": 60,
      "activeParticipantCount": 42
    },
    "contact": { "name": "Sekretariat Jemaat", "phone": "031-0000000" }
  }
}
```

## 10. POST /public/events/:slug/registrations

```json
{
  "fullName": "Yohana Putri",
  "email": "yohana@example.com",
  "phone": "081234567890",
  "origin": "GKJW Wiyung",
  "memberNumber": null,
  "notes": null,
  "consent": true
}
```

Respons 201:

```json
{
  "data": {
    "participantId": "...",
    "status": "REGISTERED",
    "message": "Pendaftaran berhasil. Silakan cek email konfirmasi."
  }
}
```

Aturan:

- Hanya bila status efektif `OPEN`.
- `memberNumber` diisi → dicocokkan ke anggota `ACTIVE`; bila tidak ditemukan, 422 `MEMBER_NOT_FOUND`.
- Nama anggota yang cocok dipakai sebagai `display_name`; nama dari form diabaikan.
- Rate limit 5/jam/IP; respons 429 tanpa membocorkan apakah email sudah terdaftar.
- Duplikat anggota mengembalikan 409 `EVT_PARTICIPANT_DUPLICATE`.
- Respons tidak memuat daftar peserta atau data peserta lain.

## 11. Aturan tambahan

1. Semua mutasi internal memakai `expectedUpdatedAt`; konflik → 409 `STALE_DATA`.
2. Perubahan event/jadwal memanggil `revalidateTag('events-public')`.
3. Setiap perubahan status peserta dicatat di audit log dengan nilai lama dan baru.
4. Notifikasi diantrekan setelah commit, bukan di dalam transaksi database.
5. Tidak ada endpoint delete event atau peserta.
6. `GET /events/:id` menyertakan `registration` dan ringkasan jumlah peserta per status.
