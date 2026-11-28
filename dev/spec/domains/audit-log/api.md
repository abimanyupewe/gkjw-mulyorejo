# Audit Log — API

Kontrak endpoint audit. Semua path relatif terhadap `/api/v1`. Tidak ada endpoint tulis dari publik.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/audit-log` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/audit-logs` | `audit_log.read` | Daftar audit |
| GET | `/audit-logs/:id` | `audit_log.read` | Detail + perubahan |
| GET | `/audit-logs/export` | `audit_log.export` | Export CSV/XLSX |
| GET | `/audit-logs/accesses` | `audit_log.read` | Riwayat akses audit |

Tidak ada `POST`, `PATCH`, `PUT`, atau `DELETE` untuk audit. Permintaan tersebut → 405.

## 2. Daftar audit

### GET `/audit-logs`

Query:

| Parameter | Tipe | Aturan |
| :--- | :--- | :--- |
| `dateFrom` | date | default 7 hari lalu |
| `dateTo` | date | default hari ini |
| `actorUserId` | uuid | opsional |
| `action` | string | exact match |
| `module` | string | exact match |
| `entityType` | string | exact match |
| `entityId` | string | exact match |
| `outcome` | `SUCCESS`/`FAILURE` | opsional |
| `requestId` | string | exact |
| `page` | int | default 1 |
| `limit` | int | default 20, maks 100 |

Rentang `dateFrom`–`dateTo` maksimal 366 hari. Bila lebih → 422 `AUDIT_RANGE_INVALID`.

Respons `200`:

```json
{
  "data": [
    {
      "id": "0193f2c4-aaaa-7000-8000-000000000001",
      "createdAt": "2026-11-28T08:00:00+07:00",
      "actor": {
        "userId": "0193f2c4-bbbb-7000-8000-000000000002",
        "label": "Budi Santoso",
        "role": "sekretaris"
      },
      "action": "MEMBER_UPDATED",
      "module": "members",
      "entityType": "member",
      "entityId": "MBR-000001",
      "outcome": "SUCCESS",
      "description": "Mengubah status anggota",
      "requestId": "req-01J..."
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 120,
    "totalPages": 6
  }
}
```

Setiap respons dengan ≥ 1 baris membuat `audit_log_accesses` tipe `VIEW` dengan `row_count` = jumlah baris yang dikembalikan dan `filter_hash` = SHA-256 filter.

## 3. Detail

### GET `/audit-logs/:id`

Respons `200`:

```json
{
  "data": {
    "id": "0193f2c4-aaaa-7000-8000-000000000001",
    "createdAt": "2026-11-28T08:00:00+07:00",
    "requestId": "req-01J...",
    "actor": {
      "userId": "0193f2c4-bbbb-7000-8000-000000000002",
      "label": "Budi Santoso",
      "role": "sekretaris"
    },
    "action": "MEMBER_UPDATED",
    "module": "members",
    "entityType": "member",
    "entityId": "MBR-000001",
    "outcome": "SUCCESS",
    "description": "Mengubah status anggota",
    "ipHash": "a1b2...",
    "userAgent": "Mozilla/5.0 ...",
    "metadata": { "statusFrom": "ACTIVE", "statusTo": "DECEASED" },
    "metadataTruncated": false,
    "changes": [
      {
        "field": "status",
        "oldValue": "ACTIVE",
        "newValue": "DECEASED",
        "sensitive": false,
        "valueType": "TEXT"
      },
      {
        "field": "nik",
        "oldValue": null,
        "newValue": null,
        "sensitive": true,
        "valueType": "TEXT"
      }
    ]
  }
}
```

Detail tidak pernah mengembalikan nilai sensitif. Tidak ada parameter untuk reveal.

Error 404 `AUDIT_LOG_NOT_FOUND`. Akses detail dengan hasil membuat `audit_log_accesses` `VIEW` `row_count=1`.

## 4. Export

### GET `/audit-logs/export?format=csv&dateFrom=2026-11-01&dateTo=2026-11-28`

Query sama dengan daftar, kecuali `page`/`limit`; `format` wajib `CSV` atau `XLSX`.

Aturan:

- Maks 10.000 baris → 422 `AUDIT_EXPORT_TOO_LARGE`.
- Tidak menyertakan `changes`.
- Nilai sensitif tidak ada.
- CSV UTF-8, delimiter koma, header; XLSX satu sheet.
- Formula injection dicegah prefix `'`.
- Nama file `audit-log-YYYYMMDD-HHmm.{csv|xlsx}`.
- Respons `200` file stream dengan `Content-Disposition: attachment`.
- Setelah sukses: `audit_log_accesses` `EXPORT` + `audit_logs` action `AUDIT_LOG_EXPORTED`.
- Gagal: `AUDIT_LOG_EXPORT_FAILED` di monitoring; tidak ada akses sukses.

Error: 422 `AUDIT_EXPORT_TOO_LARGE`, `AUDIT_FORMAT_INVALID`, `AUDIT_RANGE_INVALID`; 403.

## 5. Riwayat akses

### GET `/audit-logs/accesses`

Query: `accessType` (`VIEW`/`EXPORT`), `actorUserId`, `dateFrom`, `dateTo`, `page`, `limit`. Rentang maks 1 tahun.

Respons:

```json
{
  "data": [
    {
      "id": "0193f2c4-cccc-7000-8000-000000000003",
      "createdAt": "2026-11-28T08:10:00+07:00",
      "actor": {
        "userId": "0193f2c4-bbbb-7000-8000-000000000002",
        "label": "Budi Santoso",
        "role": "sekretaris"
      },
      "accessType": "VIEW",
      "rowCount": 20,
      "format": null,
      "filterHash": "d4e5..."
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 4, "totalPages": 1 }
}
```

Riwayat akses tidak membuat catatan akses baru (menghindari rekursi).

## 6. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Query tidak valid |
| 403 | `AUDIT_ACCESS_DENIED`, `FORBIDDEN` | Tanpa permission |
| 404 | `AUDIT_LOG_NOT_FOUND` | ID tidak ada |
| 405 | `METHOD_NOT_ALLOWED` | POST/PATCH/DELETE |
| 409 | `AUDIT_LOG_IMMUTABLE` | Percobaan ubah (tidak diekspos normal) |
| 422 | `AUDIT_RANGE_INVALID`, `AUDIT_FILTER_INVALID`, `AUDIT_EXPORT_TOO_LARGE`, `AUDIT_FORMAT_INVALID` | Validasi |
| 429 | `RATE_LIMITED` | Terlalu banyak query/export |
| 500 | `AUDIT_WRITE_FAILED` | Gagal menulis audit |

## 7. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Daftar/detail | 120/menit per akun |
| Export | 5/jam per akun |
| Riwayat akses | 60/menit per akun |
