# Reporting — API

Kontrak endpoint laporan. Semua path relatif terhadap `/api/v1`. Tidak ada endpoint publik.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/reporting` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/reports/types` | `reporting.read` | Katalog yang boleh diakses |
| POST | `/reports/preview` | `reporting.read` | Preview maks 50 baris |
| POST | `/reports/export` | `reporting.export` | Buat file laporan |
| GET | `/reports/runs` | `reporting.read` | Riwayat laporan |
| GET | `/reports/runs/:id` | `reporting.read` | Detail/status run |
| POST | `/reports/runs/:id/download` | `reporting.export` | Signed URL file |
| GET | `/reports/schedules` | `reporting.schedule` | Daftar jadwal |
| POST | `/reports/schedules` | `reporting.schedule` | Buat jadwal |
| PATCH | `/reports/schedules/:id` | `reporting.schedule` | Ubah/nonaktifkan |
| POST | `/reports/schedules/:id/run` | `reporting.schedule` | Jalankan sekarang |

## 2. Katalog

### GET `/reports/types`

Respons `200`:

```json
{
  "data": [
    {
      "code": "FINANCE_SUMMARY",
      "name": "Ringkasan Keuangan",
      "description": "Pendapatan, beban, dan saldo per akun dari jurnal posted.",
      "formats": ["PDF", "XLSX", "CSV"],
      "filters": [
        { "key": "periodFrom", "type": "period", "required": true },
        { "key": "periodTo", "type": "period", "required": true },
        { "key": "accountId", "type": "uuid", "required": false },
        { "key": "categoryId", "type": "uuid", "required": false }
      ],
      "permission": "finance.read"
    }
  ]
}
```

Hanya report type yang permission domain-nya dimiliki.

## 3. Preview

### POST `/reports/preview`

```json
{
  "reportType": "MEMBERS",
  "filters": {
    "categoryId": null,
    "status": "ACTIVE",
    "joinedFrom": "2026-01-01",
    "joinedTo": "2026-11-28"
  }
}
```

Respons `200`:

```json
{
  "data": {
    "columns": [
      { "key": "memberNumber", "label": "No. Anggota", "type": "text" },
      { "key": "fullName", "label": "Nama", "type": "text" },
      { "key": "category", "label": "Kategori", "type": "text" },
      { "key": "status", "label": "Status", "type": "text" },
      { "key": "joinedAt", "label": "Bergabung", "type": "date" }
    ],
    "rows": [
      {
        "memberNumber": "MBR-000001",
        "fullName": "Budi Santoso",
        "category": "Anggota Penuh",
        "status": "ACTIVE",
        "joinedAt": "2020-01-01"
      }
    ],
    "rowCount": 1,
    "truncated": false
  },
  "meta": { "limit": 50 }
}
```

Preview tidak membuat file dan tidak mengaudit setiap baris. Audit `REPORT_PREVIEWED` agregat tidak diperlukan.

Error: 422 `REPORT_TYPE_INVALID`, `REPORT_FILTER_INVALID`, `REPORT_DATE_RANGE_INVALID`, `REPORT_RANGE_TOO_LARGE`; 403 `REPORT_TYPE_FORBIDDEN`.

## 4. Export

### POST `/reports/export`

```json
{
  "reportType": "FINANCE_TRANSACTIONS",
  "format": "XLSX",
  "filters": {
    "dateFrom": "2026-11-01",
    "dateTo": "2026-11-30",
    "accountId": null,
    "categoryId": null,
    "type": null
  }
}
```

Respons `202`:

```json
{
  "data": {
    "runId": "0193f2c4-9999-7000-8000-000000000001",
    "status": "QUEUED",
    "reportType": "FINANCE_TRANSACTIONS",
    "format": "XLSX",
    "createdAt": "2026-11-28T08:00:00+07:00"
  }
}
```

Client polling `GET /reports/runs/:id` setiap 2 detik, maks 60 detik. Bila tetap `QUEUED`/`RUNNING`, tampilkan "Masih diproses".

Error: 422 `REPORT_TOO_LARGE`, `REPORT_FORMAT_INVALID`, `REPORT_TIMEOUT`; 403.

### GET `/reports/runs`

Query: `reportType`, `status`, `format`, `dateFrom`, `dateTo`, `page`, `limit`. User biasa hanya melihat run miliknya; `reporting.schedule` dapat melihat run jadwal miliknya; AG dapat melihat semua.

Respons item: `id`, `reportType`, `format`, `status`, `rowCount`, `fileSize`, `requestedBy`, `createdAt`, `completedAt`, `expiresAt`, `errorCode`.

### GET `/reports/runs/:id`

Respons status:

```json
{
  "data": {
    "id": "...",
    "reportType": "MEMBERS",
    "format": "PDF",
    "status": "COMPLETED",
    "rowCount": 842,
    "fileSize": 245760,
    "filters": { "status": "ACTIVE" },
    "requestedBy": { "id": "...", "fullName": "Sekretaris" },
    "createdAt": "2026-11-28T08:00:00+07:00",
    "startedAt": "2026-11-28T08:00:02+07:00",
    "completedAt": "2026-11-28T08:00:05+07:00",
    "expiresAt": "2027-02-26T08:00:05+07:00",
    "errorCode": null,
    "errorMessage": null
  }
}
```

### POST `/reports/runs/:id/download`

Respons `200`:

```json
{
  "data": {
    "url": "https://storage.example.com/private-reports/...?signature=...",
    "expiresAt": "2026-11-28T08:15:00+07:00",
    "filename": "Daftar-Anggota-20261128.pdf"
  }
}
```

Hanya `COMPLETED`; file kedaluwarsa → 410 `REPORT_FILE_EXPIRED`; user lain → 403.

## 5. Jadwal

### GET `/reports/schedules`

Respons: `id`, `name`, `reportType`, `format`, `filters`, `frequency`, `dayOfWeek`, `dayOfMonth`, `timeOfDay`, `isActive`, `nextRunAt`, `lastRunAt`, `createdBy`, `updatedAt`.

### POST `/reports/schedules`

```json
{
  "name": "Rekap Ibadah Bulanan",
  "reportType": "WORSHIP_ATTENDANCE",
  "format": "PDF",
  "filters": { "dateFrom": "2026-11-01", "dateTo": "2026-11-30" },
  "frequency": "MONTHLY",
  "dayOfMonth": 1,
  "timeOfDay": "06:00",
  "isActive": true
}
```

Respons `201`. Error 422 `REPORT_SCHEDULE_LIMIT`, `REPORT_PERIOD_INVALID`, `REPORT_FILTER_INVALID`; 403.

Catatan: filter tanggal absolut pada jadwal berulang akan menghasilkan laporan yang sama setiap bulan. Gunakan filter relatif? MVP belum mendukung; UI memberi peringatan dan menyarankan filter periode kosong (otomatis bulan berjalan). Untuk MVP, `dateFrom`/`dateTo` pada jadwal diabaikan dan diganti periode berjalan sesuai frekuensi. Dokumentasikan di UI.

### PATCH `/reports/schedules/:id`

Body parsial: `name`, `format`, `filters`, `frequency`, `dayOfWeek`, `dayOfMonth`, `timeOfDay`, `isActive`, `expectedUpdatedAt`.

Mengubah jadwal menghitung ulang `nextRunAt`. Nonaktifkan dengan `isActive=false` dan `nextRunAt=null`.

### POST `/reports/schedules/:id/run`

Menjalankan jadwal sekarang tanpa mengubah `nextRunAt`. Respons `202` dengan `runId`.

## 6. Pemetaan error

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Body/query tidak valid |
| 403 | `REPORT_TYPE_FORBIDDEN`, `REPORT_ACCESS_DENIED`, `FORBIDDEN` | Tanpa permission |
| 404 | `REPORT_NOT_FOUND`, `REPORT_SCHEDULE_NOT_FOUND` | Tidak ada |
| 409 | `REPORT_STALE_DATA` | Konflik edit |
| 410 | `REPORT_FILE_EXPIRED` | File 90 hari lewat |
| 422 | `REPORT_*` | Filter/limit/format |
| 429 | `RATE_LIMITED` | Terlalu banyak export |
| 503 | `SERVICE_UNAVAILABLE` | Worker/storage gagal |

## 7. Rate limit

| Endpoint | Batas |
| :--- | :--- |
| Preview | 30/menit per akun |
| Export | 10/jam per akun |
| Download | 60/jam per akun |
| Mutasi jadwal | 30/menit per akun |
