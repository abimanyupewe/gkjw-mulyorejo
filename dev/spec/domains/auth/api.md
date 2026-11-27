# Auth — API

**Versi:** 0.1 · **Status:** Draft · **Base path:** `/api/v1`

Mengikuti `06-arsitektur/api-conventions.md`. Semua respons error memakai envelope standar dengan `requestId`.

## 1. Daftar endpoint

| Method | Path | Permission | Rate limit | FR |
| :--- | :--- | :--- | :--- | :--- |
| POST | `/auth/login` | publik | 5/15 menit per identifier | FR-AUTH-001 |
| POST | `/auth/logout` | session | 300/menit | FR-AUTH-006 |
| POST | `/auth/activate` | publik (token) | 10/jam per IP | FR-AUTH-003 |
| POST | `/auth/forgot-password` | publik | 3/60 menit per email | FR-AUTH-004 |
| POST | `/auth/reset-password` | publik (token) | 10/jam per IP | FR-AUTH-004 |
| POST | `/auth/change-password` | session | 10/jam | FR-AUTH-011 |
| GET | `/auth/me` | session | 300/menit | — |
| GET | `/auth/sessions` | session | 300/menit | FR-AUTH-006 |
| DELETE | `/auth/sessions/:id` | session (milik sendiri) | 300/menit | FR-AUTH-006 |
| GET | `/auth/login-history` | session | 300/menit | FR-AUTH-007 |
| GET | `/users` | `users.read` | 300/menit | FR-AUTH-008 |
| POST | `/users` | `users.create` | 60/menit | FR-AUTH-002 |
| GET | `/users/:id` | `users.read` | 300/menit | FR-AUTH-008 |
| PATCH | `/users/:id` | `users.update` | 60/menit | FR-AUTH-008 |
| POST | `/users/:id/activate` | `users.activate` | 60/menit | FR-AUTH-008 |
| POST | `/users/:id/deactivate` | `users.deactivate` | 60/menit | FR-AUTH-008 |
| POST | `/users/:id/resend-invitation` | `users.create` | 10/jam | FR-AUTH-008 |
| GET | `/users/:id/login-history` | `users.login_history.read` | 60/menit | FR-AUTH-007 |
| PUT | `/users/:id/roles` | `users.role.assign` | 30/menit | FR-AUTH-009 |
| GET | `/roles` | `roles.read` | 60/menit | FR-AUTH-010 |
| POST | `/roles` | `roles.manage` | 30/menit | FR-AUTH-010 |
| PATCH | `/roles/:id` | `roles.manage` | 30/menit | FR-AUTH-010 |
| DELETE | `/roles/:id` | `roles.manage` | 30/menit | FR-AUTH-010 |
| GET | `/permissions` | `roles.read` | 60/menit | FR-AUTH-010 |

## 2. Detail endpoint

### POST /auth/login

Request:

```json
{ "identifier": "budi-santoso", "password": "rahasia-panjang-1" }
```

Respons 200:

```json
{
  "data": {
    "user": {
      "id": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
      "fullName": "Budi Santoso",
      "roles": ["sekretaris"],
      "permissions": ["members.read", "members.create"]
    },
    "expiresAt": "2026-11-26T17:30:00+07:00"
  }
}
```

Error:

| HTTP | code | Kondisi |
| :--- | :--- | :--- |
| 401 | `INVALID_CREDENTIALS` | Username/email tidak ada atau password salah |
| 403 | `ACCOUNT_NOT_ACTIVATED` | Status `PENDING_ACTIVATION` |
| 403 | `ACCOUNT_INACTIVE` | Status `INACTIVE` |
| 422 | `VALIDATION_ERROR` | Field kosong atau terlalu panjang |
| 429 | `RATE_LIMITED` | Ambang percobaan terlampaui |

Catatan: `ACCOUNT_NOT_ACTIVATED` dan `ACCOUNT_INACTIVE` hanya dikembalikan setelah password terverifikasi benar.

### POST /users

Request:

```json
{
  "fullName": "Budi Santoso",
  "email": "budi@example.com",
  "phone": "081234567890",
  "roleIds": ["0193f2c4-0000-7000-8000-000000000001"]
}
```

Respons 201:

```json
{
  "data": {
    "id": "...",
    "username": "budi-santoso",
    "email": "budi@example.com",
    "status": "PENDING_ACTIVATION",
    "roles": [{ "id": "...", "code": "sekretaris", "name": "Sekretaris" }],
    "invitation": { "status": "SENT", "sentAt": "2026-11-26T09:30:00+07:00" }
  }
}
```

Error: `USER_EMAIL_DUPLICATE` (409), `USER_ROLE_REQUIRED` (422), `USER_ROLE_NOT_FOUND` (422), `FORBIDDEN` (403).

### GET /users

Query: `search`, `status`, `roleCode`, `page`, `limit`, `sort` (`fullName`, `username`, `createdAt`, `lastLoginAt`), `order`.

Respons 200:

```json
{
  "data": [
    {
      "id": "...",
      "username": "budi-santoso",
      "fullName": "Budi Santoso",
      "email": "budi@example.com",
      "status": "ACTIVE",
      "roles": ["sekretaris"],
      "lastLoginAt": "2026-11-25T08:10:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 12, "totalPages": 1 }
}
```

### POST /users/:id/deactivate

Request:

```json
{ "reason": "Masa tugas majelis berakhir November 2026." }
```

Respons 200: `{ "data": { "id": "...", "status": "INACTIVE", "deactivatedAt": "..." } }`

Error: `USER_CANNOT_DEACTIVATE_SELF` (422), `USER_LAST_SUPER_ADMIN` (422), `USER_ALREADY_INACTIVE` (409).

### PUT /users/:id/roles

Request:

```json
{
  "roleIds": ["...", "..."],
  "reason": "Ditunjuk sebagai Bendahara Komisi Musik."
}
```

Respons 200: daftar role terbaru. Error: `USER_ROLE_REQUIRED` (422), `USER_LAST_SUPER_ADMIN` (422), `FORBIDDEN` (403), `STALE_DATA` (409).

### POST /auth/activate

Request:

```json
{ "token": "<token>", "password": "password-baru-123", "passwordConfirmation": "password-baru-123" }
```

Respons 200: session dibuat, body sama dengan login. Error: `ACTIVATION_TOKEN_INVALID` (400), `ACTIVATION_TOKEN_EXPIRED` (410), `VALIDATION_ERROR` (422).

### POST /auth/forgot-password

Request: `{ "email": "budi@example.com" }`

Respons 200 selalu sama:

```json
{ "data": { "message": "Jika email terdaftar, kami telah mengirim tautan reset password." } }
```

Error: `RATE_LIMITED` (429).

### POST /auth/reset-password

Request: `{ "token": "...", "password": "...", "passwordConfirmation": "..." }`

Respons 200: `{ "data": { "message": "Password berhasil diperbarui. Silakan masuk kembali." } }`

Efek: semua session pengguna dicabut.

### GET /auth/sessions

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "current": true,
      "device": "Chrome di Linux",
      "ipMasked": "103.20.xxx.xxx",
      "lastActiveAt": "2026-11-26T09:20:00+07:00",
      "createdAt": "2026-11-26T08:00:00+07:00"
    }
  ]
}
```

### GET /auth/login-history

Query: `result`, `dateFrom`, `dateTo`, `page`, `limit`.

Respons: entri dengan `occurredAt`, `result`, `ipMasked`, `device`. Tidak ada field password atau token.

### GET /roles

Respons menyertakan `permissions` per role dan `userCount`.

### POST /roles

Request:

```json
{
  "code": "operator_laporan",
  "name": "Operator Laporan",
  "description": "Melihat dan mengekspor laporan keuangan.",
  "permissionCodes": ["reporting.read", "reporting.export"]
}
```

Validasi: `code` `^[a-z][a-z0-9_]{2,49}$` dan tidak sama dengan kode role sistem.

## 3. Aturan tambahan

1. `/auth/*` tidak menerima `userId` dari body. Aktor selalu dari session atau token.
2. Endpoint publik tetap memeriksa `Origin` untuk permintaan non-GET.
3. Respons login tidak menyertakan `permissionHash`, `passwordHash`, atau token.
4. `GET /users/:id/login-history` mencatat `LOGIN_HISTORY_VIEWED` di audit log.
5. Semua mutasi memerlukan header CSRF kecuali login, aktivasi, dan reset password yang tidak memakai session.
6. Endpoint role dan permission tidak tersedia untuk role selain `super_admin`, kecuali `GET /roles` untuk `roles.read`.
