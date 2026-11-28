# Notifications — API

Kontrak endpoint notifikasi. Semua path relatif terhadap `/api/v1`. Tidak ada endpoint publik.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/notifications` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/notifications` | `notifications.read` | Notifikasi milik pengguna |
| GET | `/notifications/unread-count` | `notifications.read` | Jumlah belum dibaca |
| PATCH | `/notifications/:id/read` | `notifications.read` | Tandai satu dibaca |
| POST | `/notifications/read-all` | `notifications.read` | Tandai semua dibaca |
| GET | `/notifications/preferences` | `notifications.read` | Preferensi sendiri |
| PATCH | `/notifications/preferences` | `notifications.read` | Ubah preferensi sendiri |
| POST | `/notifications/send` | `notifications.send` | Notifikasi manual |
| GET | `/notification-templates` | `notifications.template.manage` | Daftar template |
| POST | `/notification-templates` | `notifications.template.manage` | Buat template |
| PATCH | `/notification-templates/:id` | `notifications.template.manage` | Ubah template |
| POST | `/notification-templates/:id/preview` | `notifications.template.manage` | Preview render |
| POST | `/notification-templates/:id/test` | `notifications.template.manage` | Kirim test |
| GET | `/notification-templates/:id/revisions` | `notifications.template.manage` | Riwayat template |
| POST | `/notification-templates/:id/revisions/:revisionId/restore` | `notifications.template.manage` | Pulihkan revisi |
| GET | `/notification-rules` | `notifications.rules.manage` | Daftar rule |
| PATCH | `/notification-rules/:id` | `notifications.rules.manage` | Ubah rule |
| GET | `/notification-delivery-logs` | `notifications.template.manage` | Log pengiriman |

## 2. Notifikasi milik pengguna

### GET `/notifications`

Query: `unreadOnly` (default false), `page`, `limit` (default 20, maks 100), `eventType`, `sort` (`createdAt`), `order` (default `desc`).

Respons `200`:

```json
{
  "data": [
    {
      "id": "0193f2c4-8888-7000-8000-000000000001",
      "eventType": "WORSHIP_SCHEDULE_UPDATED",
      "title": "Jadwal ibadah diperbarui",
      "body": "Jadwal ibadah Minggu 29 November berubah menjadi 08.00.",
      "linkUrl": "/cms/worship/schedules/0193...",
      "priority": "NORMAL",
      "isRead": false,
      "createdAt": "2026-11-28T08:00:00+07:00",
      "readAt": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 7,
    "totalPages": 1,
    "unreadCount": 3
  }
}
```

Hanya `notification_recipients.user_id = actor.id`. Notifikasi kedaluwarsa tidak disertakan.

### GET `/notifications/unread-count`

```json
{ "data": { "count": 3 } }
```

### PATCH `/notifications/:id/read`

Tanpa body. Respons `200` objek ringkas. Notifikasi milik pengguna lain → 404 `NOTIFICATION_NOT_FOUND`. Sudah dibaca → 200 idempoten.

### POST `/notifications/read-all`

```json
{ "data": { "updated": 3 } }
```

## 3. Preferensi

### GET `/notifications/preferences`

```json
{
  "data": [
    {
      "eventType": "WORSHIP_SCHEDULE_UPDATED",
      "inAppEnabled": true,
      "emailEnabled": false,
      "mandatory": false
    },
    {
      "eventType": "BACKUP_FAILED",
      "inAppEnabled": true,
      "emailEnabled": true,
      "mandatory": true
    }
  ]
}
```

Event mandatory selalu `true` dan tidak dapat diubah.

### PATCH `/notifications/preferences`

```json
{
  "preferences": [
    { "eventType": "EVENT_SCHEDULE_UPDATED", "inAppEnabled": true, "emailEnabled": false }
  ]
}
```

Respons `200` daftar terbaru. Error 422 `NOTIFICATION_PREFERENCE_MANDATORY` bila event mandatory; 422 `VALIDATION_ERROR` bila event tidak dikenal.

## 4. Notifikasi manual

### POST `/notifications/send`

```json
{
  "title": "Rapat majelis",
  "body": "Rapat majelis digelar Jumat 4 Desember pukul 19.00 di ruang rapat.",
  "linkUrl": "/cms/events/0193...",
  "channels": ["IN_APP", "EMAIL"],
  "recipientType": "ROLE",
  "roleCodes": ["ketua_majelis", "sekretaris"],
  "userIds": [],
  "confirmText": null
}
```

Bila penerima > 100, wajib `confirmText: "KIRIM"`.

Respons `201`:

```json
{
  "data": {
    "id": "...",
    "title": "Rapat majelis",
    "recipientCount": 4,
    "channels": ["IN_APP", "EMAIL"],
    "createdAt": "2026-11-28T08:00:00+07:00"
  }
}
```

Error: 422 `NOTIFICATION_RECIPIENT_LIMIT`, `NOTIFICATION_ROLE_INVALID`, `NOTIFICATION_USER_INVALID`, `VALIDATION_ERROR`; 409 `NOTIFICATION_DUPLICATE`, `NOTIFICATION_STALE_DATA`; 502 `NOTIFICATION_EMAIL_FAILED` hanya bila pengiriman sinkron diminta (default email queued, tidak 502).

## 5. Template

### GET `/notification-templates`

Query: `channel`, `isActive`, `search`, `page`, `limit`. Respons ringkas: `id`, `code`, `channel`, `name`, `subject`, `isActive`, `isMandatory`, `updatedAt`.

### POST `/notification-templates`

```json
{
  "code": "EVENT_CANCELLED",
  "channel": "EMAIL",
  "name": "Event dibatalkan",
  "subject": "{{entityName}} dibatalkan",
  "body": "Halo {{recipientName}},\n\n{{entityName}} pada {{occurredAt}} dibatalkan.\n\n{{link}}",
  "isActive": true
}
```

Respons `201` + `revisionNumber: 1`. Error 409 `NOTIFICATION_TEMPLATE_DUPLICATE` (code+channel), 422 `NOTIFICATION_TEMPLATE_VARIABLE`, `VALIDATION_ERROR`.

### PATCH `/notification-templates/:id`

Body parsial: `name`, `subject`, `body`, `isActive`, `expectedUpdatedAt`. Setiap perubahan sukses membuat revisi baru.

Error: 409 `NOTIFICATION_TEMPLATE_MANDATORY` bila menonaktifkan template mandatory; 409 `NOTIFICATION_STALE_DATA`.

### POST `/notification-templates/:id/preview`

```json
{
  "variables": {
    "recipientName": "Budi",
    "entityName": "Ibadah Minggu",
    "occurredAt": "28 November 2026 08.00",
    "link": "https://gkjwmulyorejo.or.id/cms/events/..."
  }
}
```

Respons `200`:

```json
{
  "data": {
    "subject": "Ibadah Minggu dibatalkan",
    "body": "Halo Budi,...",
    "bodyHtml": "<p>Halo Budi,...</p>"
  }
}
```

Semua variabel di-escape. Variabel di luar allowlist → 422 `NOTIFICATION_TEMPLATE_VARIABLE`.

### POST `/notification-templates/:id/test`

Body: `{ "email": "admin@gkjwmulyorejo.or.id" }` (opsional; default email aktor). Respons `202`; email test tidak memakai preferensi penerima.

### GET `/notification-templates/:id/revisions`

Respons daftar: `revisionNumber`, `subject`, `body`, `changedBy`, `createdAt`.

### POST `/notification-templates/:id/revisions/:revisionId/restore`

Membuat revisi baru dari snapshot lama. Respons `200` template terbaru. Tidak mengubah status aktif.

## 6. Rule

### GET `/notification-rules`

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "eventType": "CONTACT_MESSAGE_RECEIVED",
      "name": "Pesan kontak baru",
      "isActive": true,
      "isMandatory": false,
      "channels": ["IN_APP"],
      "recipientType": "ROLE",
      "roleCodes": ["admin_gereja", "sekretaris"],
      "userIds": [],
      "conditions": {},
      "updatedAt": "2026-11-28T08:00:00+07:00"
    }
  ]
}
```

### PATCH `/notification-rules/:id`

Body parsial: `isActive`, `channels`, `recipientType`, `roleCodes`, `userIds`, `conditions`, `expectedUpdatedAt`.

Error: 409 `NOTIFICATION_RULE_MANDATORY`; 422 `VALIDATION_ERROR`, `NOTIFICATION_ROLE_INVALID`, `NOTIFICATION_USER_INVALID`; 409 `NOTIFICATION_STALE_DATA`.

## 7. Delivery log

### GET `/notification-delivery-logs`

Query: `channel`, `status`, `eventType`, `dateFrom`, `dateTo`, `page`, `limit`.

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "notificationId": "...",
      "eventType": "BACKUP_FAILED",
      "channel": "EMAIL",
      "status": "FAILED",
      "attempts": 3,
      "errorCode": "EMAIL_PROVIDER_ERROR",
      "createdAt": "2026-11-28T08:00:00+07:00",
      "sentAt": null
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

Tidak menampilkan email penerima lengkap; gunakan `userLabel` dan domain email tersamar.

## 8. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body/query tidak valid |
| 403 | `FORBIDDEN` | Tanpa permission |
| 404 | `NOTIFICATION_NOT_FOUND`, `NOTIFICATION_TEMPLATE_NOT_FOUND`, `NOTIFICATION_RULE_NOT_FOUND` | Tidak ada |
| 409 | `NOTIFICATION_TEMPLATE_MANDATORY`, `NOTIFICATION_RULE_MANDATORY`, `NOTIFICATION_RULE_DUPLICATE`, `NOTIFICATION_TEMPLATE_DUPLICATE`, `NOTIFICATION_DUPLICATE`, `NOTIFICATION_STALE_DATA` | Konflik |
| 422 | `NOTIFICATION_TEMPLATE_VARIABLE`, `NOTIFICATION_ROLE_INVALID`, `NOTIFICATION_USER_INVALID`, `NOTIFICATION_RECIPIENT_LIMIT`, `NOTIFICATION_PREFERENCE_MANDATORY` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak request |
| 502 | `NOTIFICATION_EMAIL_FAILED` | Provider email gagal |
| 503 | `SERVICE_UNAVAILABLE` | Redis/email tidak tersedia |

## 9. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Baca notifikasi | 300/menit per akun |
| Mark read | 120/menit per akun |
| Notifikasi manual | 10/jam per akun |
| Test email | 5/jam per akun |
| Mutasi template/rule | 60/menit per akun |
