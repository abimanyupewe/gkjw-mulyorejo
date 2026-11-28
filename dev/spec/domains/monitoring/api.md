# Monitoring — API

Kontrak endpoint monitoring. Semua path relatif terhadap `/api/v1`, kecuali endpoint ingest internal.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/monitoring` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Auth | Keterangan |
| :--- | :--- | :--- | :--- |
| POST | `/internal/monitoring/errors` | token ingest | Terima error produksi |
| GET | `/monitoring/summary` | `monitoring.read` | Ringkasan 24 jam |
| GET | `/monitoring/errors/groups` | `monitoring.read` | Grup berdasarkan fingerprint |
| GET | `/monitoring/errors` | `monitoring.read` | Daftar occurrence |
| GET | `/monitoring/errors/:id` | `monitoring.read` | Detail occurrence |
| GET | `/monitoring/errors/export` | `monitoring.read` | Export CSV/XLSX |

Endpoint `/monitoring/*` hanya untuk SA. Tidak ada endpoint update/delete.

## 2. Ingest internal

### POST `/internal/monitoring/errors`

Header:

```
X-Monitoring-Token: <MONITORING_INGEST_TOKEN>
Content-Type: application/json
```

Body:

```json
{
  "environment": "production",
  "occurredAt": "2026-11-28T08:00:00.000Z",
  "errorCode": "PRISMA_UNIQUE_CONSTRAINT",
  "message": "Unique constraint failed on the fields: (`nik`)",
  "module": "members",
  "severity": "ERROR",
  "stackTrace": "Error: ...\n    at app/modules/members/service.ts:42:13",
  "requestId": "req-01J...",
  "actorLabel": "Sekretaris",
  "context": {
    "route": "/api/v1/members",
    "method": "POST",
    "statusCode": 500,
    "module": "members",
    "release": "2026.11.28"
  }
}
```

Respons `202`:

```json
{ "data": { "accepted": true, "id": "0193f2c4-dddd-7000-8000-000000000001" } }
```

Aturan:

- `environment` wajib `production`; nilai lain → 202 `{ "accepted": false }` tanpa simpan.
- `message` wajib; maks 2.000 setelah sanitasi.
- `stackTrace` opsional; maks 20.000; dipotong + `stackTruncated`.
- `context` hanya key allowlist.
- `occurredAt` maks 5 menit ke belakang; lebih tua → 202 tanpa simpan? Lebih aman 422 `MONITORING_ENV_INVALID`? Gunakan 422 `VALIDATION_ERROR` untuk waktu invalid.
- Body > 64 KB → 413 `MONITORING_PAYLOAD_TOO_LARGE`.
- Token salah → 401 `MONITORING_INGEST_UNAUTHORIZED`.
- Rate limit 600/menit per token.
- Respons tidak pernah memuat stack atau detail internal.

## 3. Ringkasan

### GET `/monitoring/summary?dateFrom=...&dateTo=...`

Default 24 jam. Rentang maks 7 hari.

```json
{
  "data": {
    "totalErrors": 42,
    "fatalErrors": 2,
    "affectedModules": 5,
    "groupCount": 8,
    "topGroups": [
      {
        "fingerprint": "a1b2c3d4e5f6",
        "module": "members",
        "errorCode": "PRISMA_UNIQUE_CONSTRAINT",
        "occurrenceCount": 12,
        "lastSeenAt": "2026-11-28T08:00:00+07:00"
      }
    ],
    "hourly": [
      { "hour": "2026-11-28T00:00:00+07:00", "count": 3 }
    ]
  }
}
```

`topGroups` maks 5. `hourly` 24 titik untuk 24 jam; untuk rentang > 24 jam, gunakan bucket harian (maks 7 titik).

## 4. Grup error

### GET `/monitoring/errors/groups`

Query: `dateFrom`, `dateTo`, `severity`, `module`, `errorCode`, `fingerprint`, `q`, `page` (default 1), `limit` (default 20, maks 100).

Respons:

```json
{
  "data": [
    {
      "fingerprint": "a1b2c3d4e5f6...",
      "module": "members",
      "errorCode": "PRISMA_UNIQUE_CONSTRAINT",
      "severity": "ERROR",
      "occurrenceCount": 12,
      "firstSeenAt": "2026-11-28T07:00:00+07:00",
      "lastSeenAt": "2026-11-28T08:00:00+07:00",
      "sampleMessage": "Unique constraint failed on the fields: (`nik`)",
      "sampleId": "0193f2c4-dddd-7000-8000-000000000001"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 8, "totalPages": 1 }
}
```

`fingerprint` penuh di respons; UI memotong 12 karakter. `q` hanya mencari `message`; maks 100 karakter.

Error: 422 `MONITORING_FILTER_INVALID`, `MONITORING_RANGE_INVALID`.

## 5. Occurrence

### GET `/monitoring/errors`

Query sama dengan grup, plus `page`/`limit`. Urutan `occurred_at DESC`.

Respons item: `id`, `occurredAt`, `severity`, `module`, `errorCode`, `message`, `requestId`, `fingerprint` (12 char), `stackAvailable`.

Tidak menampilkan stack atau context.

### GET `/monitoring/errors/:id`

Respons:

```json
{
  "data": {
    "id": "0193f2c4-dddd-7000-8000-000000000001",
    "occurredAt": "2026-11-28T08:00:00+07:00",
    "severity": "ERROR",
    "module": "members",
    "errorCode": "PRISMA_UNIQUE_CONSTRAINT",
    "message": "Unique constraint failed on the fields: (`nik`)",
    "fingerprint": "a1b2c3d4e5f6...",
    "requestId": "req-01J...",
    "actorLabel": "Sekretaris",
    "environment": "production",
    "context": {
      "route": "/api/v1/members",
      "method": "POST",
      "statusCode": 500,
      "release": "2026.11.28"
    },
    "stackTrace": "Error: ...\n    at app/modules/members/service.ts:42:13",
    "stackTruncated": false,
    "stackRestricted": false
  }
}
```

Bila pelaku hanya `monitoring.read` tanpa `monitoring.detail.read`:

```json
{
  "data": {
    "...": "...",
    "stackTrace": null,
    "stackRestricted": true
  }
}
```

Membuka detail dengan stack tersedia menulis audit `MONITORING_DETAIL_VIEWED` (id, fingerprint, tanpa stack). Error 404 `MONITORING_ERROR_NOT_FOUND`.

## 6. Export

### GET `/monitoring/errors/export?format=csv&dateFrom=...&dateTo=...`

Aturan:

- Format `CSV`/`XLSX`.
- Maks 10.000 baris; 422 `MONITORING_EXPORT_TOO_LARGE`.
- Rentang maks 7 hari.
- Kolom: waktu, fingerprint 12, severity, modul, error code, pesan, request id.
- Tidak ada stack/context/actor.
- Formula injection prefix `'`.
- Nama file `monitoring-errors-YYYYMMDD-HHmm.{csv|xlsx}`.
- Respons file stream `Content-Disposition: attachment`.
- Audit `MONITORING_EXPORTED`.

## 7. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body/query invalid |
| 401 | `MONITORING_INGEST_UNAUTHORIZED` | Token salah |
| 403 | `FORBIDDEN` | Bukan SA |
| 404 | `MONITORING_ERROR_NOT_FOUND` | ID tidak ada |
| 405 | `METHOD_NOT_ALLOWED` | Update/delete |
| 413 | `MONITORING_PAYLOAD_TOO_LARGE` | Body > 64 KB |
| 422 | `MONITORING_FILTER_INVALID`, `MONITORING_RANGE_INVALID`, `MONITORING_EXPORT_TOO_LARGE`, `MONITORING_FORMAT_INVALID` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak |
| 503 | `SERVICE_UNAVAILABLE` | Database down |

## 8. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Ingest | 600/menit per token |
| Summary/grup/daftar | 120/menit per akun |
| Detail | 60/menit per akun |
| Export | 5/jam per akun |
