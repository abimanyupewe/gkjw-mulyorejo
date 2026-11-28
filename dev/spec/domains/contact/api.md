# Contact — API

Kontrak endpoint kontak. Form publik di `/api/v1/public`; pengelolaan di `/api/v1/contact`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/contact` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| POST | `/public/contact` | publik | Kirim pesan |
| GET | `/contact` | `contact.read` | Daftar pesan + ringkasan status |
| GET | `/contact/:id` | `contact.read` | Detail, tandai dibaca, riwayat balasan |
| PATCH | `/contact/:id/status` | `contact.spam` | Ubah status |
| POST | `/contact/:id/replies` | `contact.reply` | Kirim balasan email |
| POST | `/contact/:id/replies/:replyId/retry` | `contact.reply` | Ulangi balasan gagal |
| DELETE | `/contact/:id` | `contact.delete` | Hapus permanen |

## 2. Form publik

### POST `/api/v1/public/contact`

Tanpa autentikasi. `Content-Type: application/json`.

Header opsional `Idempotency-Key` (UUID, maks 64) mencegah duplikat 10 menit.

```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "subject": "Informasi jadwal ibadah",
  "message": "Saya ingin mengetahui jadwal ibadah Minggu pagi.",
  "consent": true,
  "website": ""
}
```

Field `website` adalah honeypot; harus kosong. Klien tidak menampilkannya (hidden/off-screen) dan pengguna tidak boleh mengisinya.

Respons `202`:

```json
{
  "data": { "received": true },
  "meta": { "requestId": "req_..." }
}
```

Respons selalu generik, tanpa id pesan. Honeypot terisi juga menghasilkan `202` tetapi pesan dibuang.

Error:

| HTTP | Kode | Kondisi |
| :--- | :--- | :--- |
| 422 | `VALIDATION_ERROR` | Field tidak valid |
| 422 | `CONTACT_CONSENT_REQUIRED` | Consent false |
| 429 | `CONTACT_RATE_LIMITED` | Email/IP melewati batas |
| 503 | `SERVICE_UNAVAILABLE` | Redis gagal (fail closed) |

Rate limit: 3/10 menit per email; 10/10 menit per IP.

## 3. Daftar dan detail

### GET `/contact`

Query: `status` (multi), `dateFrom`, `dateTo`, `search`, `sort` (`createdAt`,`updatedAt`), `order`, `page`, `limit` (default 20, maks 100).

Respons:

```json
{
  "data": [
    {
      "id": "...",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "subject": "Informasi jadwal ibadah",
      "status": "NEW",
      "isRead": false,
      "createdAt": "2026-11-28T08:00:00+07:00",
      "resolvedAt": null,
      "spamAt": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 37,
    "totalPages": 2,
    "counts": { "NEW": 5, "IN_PROGRESS": 2, "RESOLVED": 28, "SPAM": 2 }
  }
}
```

Tidak ada `ipHash` atau `userAgent` di respons.

### GET `/contact/:id`

Menandai `firstReadAt` bila masih null. Respons:

```json
{
  "data": {
    "id": "...",
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "subject": "Informasi jadwal ibadah",
    "message": "Saya ingin mengetahui jadwal ibadah Minggu pagi.",
    "status": "IN_PROGRESS",
    "consentAt": "2026-11-28T08:00:00+07:00",
    "firstReadAt": "2026-11-28T08:05:00+07:00",
    "firstReadBy": { "id": "...", "fullName": "Sekretaris" },
    "resolvedAt": null,
    "spamAt": null,
    "spamReason": null,
    "replies": [
      {
        "id": "...",
        "body": "Terima kasih, jadwal dapat dilihat di...",
        "status": "SENT",
        "attempts": 1,
        "providerMessageId": "re_...",
        "createdBy": { "id": "...", "fullName": "Sekretaris" },
        "createdAt": "2026-11-28T08:10:00+07:00",
        "sentAt": "2026-11-28T08:10:05+07:00"
      }
    ]
  }
}
```

Error 404 `CONTACT_NOT_FOUND`.

## 4. Status

### PATCH `/contact/:id/status`

```json
{
  "status": "SPAM",
  "reason": "Penawaran layanan tidak relevan",
  "note": "Dikirim berulang",
  "expectedUpdatedAt": "2026-11-28T08:00:00+07:00"
}
```

| Perubahan | Syarat |
| :--- | :--- |
| `NEW`/`IN_PROGRESS`/`RESOLVED` → `SPAM` | `reason` 5–300 |
| `NEW` → `IN_PROGRESS` | — |
| `NEW`/`IN_PROGRESS` → `RESOLVED` | — |
| `RESOLVED` → `IN_PROGRESS` | — |
| `SPAM` → `NEW` | `reason` tidak wajib; `spamAt` dikosongkan |

Respons `200` objek ringkas. Error: 409 `CONTACT_INVALID_TRANSITION`, `CONTACT_STALE_DATA`; 422 `CONTACT_SPAM_REASON_REQUIRED`.

## 5. Balasan

### POST `/contact/:id/replies`

```json
{
  "body": "Terima kasih atas pertanyaannya. Jadwal ibadah dapat dilihat di /ibadah."
}
```

Respons `202`:

```json
{
  "data": {
    "id": "...",
    "status": "QUEUED",
    "attempts": 0,
    "createdAt": "2026-11-28T08:10:00+07:00"
  }
}
```

Worker mengirim via Resend dan memperbarui `SENT` atau `FAILED`. Detail pesan menampilkan status terbaru.

Error: 422 `CONTACT_SPAM_CANNOT_REPLY`, `CONTACT_REPLY_TOO_LONG`; 429 `RATE_LIMITED` (20/jam per akun).

### POST `/contact/:id/replies/:replyId/retry`

Hanya untuk `FAILED` dan `attempts < 3`. Respons `202` status `QUEUED`, `attempts` bertambah. Error 409 `CONTACT_REPLY_NOT_RETRYABLE`; 422 `CONTACT_REPLY_RETRY_LIMIT`.

### Status pengiriman

| Status | Arti |
| :--- | :--- |
| `QUEUED` | Menunggu worker |
| `SENT` | Resend menerima email |
| `FAILED` | Resend menolak; `errorMessage` terisi |

Tidak ada webhook pada MVP; status diperbarui dari respons Resend di worker.

## 6. Hapus permanen

### DELETE `/contact/:id`

Body:

```json
{ "confirmText": "HAPUS" }
```

Respons `204`. Menghapus semua balasan lalu pesan dalam satu transaksi. Audit tidak menyimpan isi.

Error: 403 tanpa `contact.delete`; 422 `CONTACT_DELETE_CONFIRMATION`; 404 `CONTACT_NOT_FOUND`.

## 7. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Query/body tidak valid |
| 403 | `FORBIDDEN` | Tanpa permission |
| 404 | `CONTACT_NOT_FOUND` | Pesan tidak ada |
| 409 | `CONTACT_INVALID_TRANSITION`, `CONTACT_STALE_DATA`, `CONTACT_REPLY_NOT_RETRYABLE` | Konflik status |
| 422 | `CONTACT_SPAM_REASON_REQUIRED`, `CONTACT_SPAM_CANNOT_REPLY`, `CONTACT_REPLY_TOO_LONG`, `CONTACT_DELETE_CONFIRMATION`, `CONTACT_CONSENT_REQUIRED`, `CONTACT_REPLY_RETRY_LIMIT` | Validasi |
| 429 | `CONTACT_RATE_LIMITED`, `RATE_LIMITED` | Batas kirim |
| 502 | `CONTACT_REPLY_FAILED` | Provider email gagal (ditampilkan di UI) |
| 503 | `SERVICE_UNAVAILABLE` | Redis/email tidak tersedia |

## 8. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Form publik per email | 3/10 menit |
| Form publik per IP | 10/10 menit |
| Balasan | 20/jam per akun |
| Baca CMS | 240/menit per akun |
