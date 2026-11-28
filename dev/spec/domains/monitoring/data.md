# Monitoring — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/monitoring` · **Terakhir diperbarui:** 2026-11-28

## 1. Peta tabel

| Tabel | Fungsi | Sifat |
| :--- | :--- | :--- |
| `system_error_logs` | Satu baris per occurrence error produksi | Append-only |

Tidak ada tabel grup; grouping dihitung dari `fingerprint` saat query. Notifikasi berulang memakai hitungan occurrence, bukan tabel state.

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `error_severity` | `ERROR`, `FATAL` |
| `error_environment` | `production` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `system_error_logs`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `fingerprint` | text | no | — | SHA-256 64 hex |
| `error_code` | text | no | `INTERNAL_SERVER_ERROR` | 3–80, stabil |
| `message` | text | no | — | 1–2.000; sudah disanitasi |
| `module` | text | no | `unknown` | 2–40 |
| `environment` | text | no | `production` | hanya production |
| `severity` | text | no | `ERROR` | enum |
| `stack_trace` | text | yes | null | maks 20.000; path relatif |
| `stack_truncated` | boolean | no | false | |
| `request_id` | text | yes | null | maks 100 |
| `actor_label` | text | yes | null | user label tersamar |
| `context` | jsonb | no | `'{}'` | allowlist; maks 4 KB |
| `occurred_at` | timestamptz | no | — | dari server; UTC |
| `created_at` | timestamptz | no | `now()` | waktu simpan |

Constraint:

- `CHECK (fingerprint ~ '^[a-f0-9]{64}$')`.
- `CHECK (error_code ~ '^[A-Z][A-Z0-9_]{2,79}$')`.
- `CHECK (char_length(message) BETWEEN 1 AND 2000)`.
- `CHECK (module ~ '^[a-z][a-z0-9_]{1,39}$' OR module = 'unknown')`.
- `CHECK (environment = 'production')`.
- `CHECK (severity IN ('ERROR','FATAL'))`.
- `CHECK (stack_trace IS NULL OR char_length(stack_trace) <= 20000)`.
- `CHECK (request_id IS NULL OR char_length(request_id) <= 100)`.
- `CHECK (actor_label IS NULL OR char_length(actor_label) <= 200)`.
- `CHECK (jsonb_typeof(context) = 'object' AND pg_column_size(context) <= 4096)`.
- `CHECK (occurred_at <= now() + interval '5 minutes')`.

Index:

- `(occurred_at DESC)`.
- `(fingerprint, occurred_at DESC)` — grouping + alert.
- `(severity, occurred_at DESC)`.
- `(module, occurred_at DESC)`.
- `(error_code, occurred_at DESC)`.
- `(request_id) WHERE request_id IS NOT NULL`.

Tidak ada index full-text; pencarian `q` memakai `message ILIKE` dengan batas 100 karakter dan index trigram opsional.

## 4. Immutability

```sql
CREATE OR REPLACE FUNCTION reject_error_log_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'system error log is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER system_error_logs_no_update
BEFORE UPDATE OR DELETE ON system_error_logs
FOR EACH ROW EXECUTE FUNCTION reject_error_log_mutation();
```

Trigger menolak update/delete untuk role aplikasi. Job retensi memakai role operasional terpisah dan mencatat jumlah baris yang dihapus ke log operasional.

## 5. Fingerprint dan normalisasi

```
raw = module + "|" + error_code + "|" + normalized_message + "|" + top_frame
fingerprint = sha256(raw)
```

Normalisasi:

1. Ganti UUID → `{uuid}`.
2. Ganti angka ≥ 6 digit → `{number}`.
3. Ganti `MBR-\d+`, `FAM-\d+`, `TRX-\d+` → `{id}`.
4. Ganti timestamp ISO → `{timestamp}`.
5. Buang query string dan fragment.
6. Ambil frame pertama yang bukan `node_modules`.
7. Potong 500 karakter.
8. Sanitasi PII sebelum hash.

Contoh:

| Pesan | Normalized |
| :--- | :--- |
| `Member 0193f2c4-... not found` | `Member {uuid} not found` |
| `Duplicate NIK 3578...` | `Duplicate NIK [NIK]` |
| `Timeout after 30000ms at /var/task/app/...` | `Timeout after {number}ms at app/...` |

## 6. Context allowlist

| Key | Tipe | Contoh |
| :--- | :--- | :--- |
| `route` | string | `/api/v1/members` |
| `method` | string | `POST` |
| `statusCode` | number | `500` |
| `errorCode` | string | `PRISMA_UNIQUE_CONSTRAINT` |
| `module` | string | `members` |
| `requestId` | string | `req-...` |
| `release` | string | `2026.11.28` |
| `durationMs` | number | `842` |

Key lain dibuang. Nilai per key maks 500 karakter. Tidak ada `body`, `headers`, `query`, `cookies`, `authorization`, `password`, `token`, `nik`, atau `email`.

## 7. Sanitasi

| Pola | Hasil |
| :--- | :--- |
| `"password": "..."`, `password=...` | `password=[REDACTED]` |
| `authorization: Bearer ...` | `authorization=[REDACTED]` |
| `token=...`, `secret=...` | `[REDACTED]` |
| NIK 16 digit | `[NIK]` |
| Email | `[EMAIL]` |
| Telepon `08...`/`+62...` | `[PHONE]` |
| Nomor kartu/akun 10–19 digit | `[NUMBER]` |
| Path absolut `/var/task/...`, `/home/...` | path relatif `app/...` |

Sanitasi dilakukan pada `message`, `stack_trace`, `context`, dan `actor_label`. Bila sanitasi gagal, nilai diganti `[REDACTED]` dan `context` disimpan kosong.

## 8. Query grouping

```sql
SELECT fingerprint,
       min(occurred_at) AS first_seen_at,
       max(occurred_at) AS last_seen_at,
       count(*) AS occurrence_count,
       max(severity) AS severity,
       (array_agg(error_code ORDER BY occurred_at DESC))[1] AS error_code,
       (array_agg(module ORDER BY occurred_at DESC))[1] AS module,
       (array_agg(message ORDER BY occurred_at DESC))[1] AS sample_message
FROM system_error_logs
WHERE occurred_at >= $1 AND occurred_at < $2
GROUP BY fingerprint
ORDER BY last_seen_at DESC
LIMIT 200;
```

Filter `module`/`severity`/`errorCode`/`q` ditambahkan ke `WHERE` sebelum grouping. `fingerprint` exact memfilter satu grup.

## 9. Alert berulang

- Job/stream menghitung `count(*)` per `fingerprint` dalam 1 jam terakhir.
- Bila ≥ 10 dan belum ada notifikasi untuk fingerprint + jam tersebut:
  - panggil `notificationService.dispatch({ eventType: 'SYSTEM_ERROR_REPEATED', ... })`
  - dedupe key `error:{fingerprint}:{YYYY-MM-DD-HH}`.
- Jumlah pada notifikasi adalah jumlah occurrence, bukan jumlah grup.
- Alert tidak menulis balik ke `system_error_logs`.
- Kegagalan alert tidak memengaruhi ingest.

## 10. Retensi

| Data | Retensi | Tindakan |
| :--- | :--- | :--- |
| `system_error_logs` | 90 hari | Job harian hapus `occurred_at < now()-90d` |
| Backup | mengikuti backup database | — |
| Audit akses detail | 5 tahun | audit log |

Job retensi berjalan 02.00 WIB, batch 5.000 baris, maks 20 batch per run. Jumlah dihapus dicatat ke log operasional.

## 11. Migrasi

1. Buat `system_error_logs`.
2. Pasang trigger append-only.
3. Buat index grouping/severity.
4. Buat job retensi.
5. Integrasikan ingest dan dashboard.
