# Monitoring — Requirement

Pengumpulan error produksi, klasifikasi, pengelompokan, dashboard, detail terbatas, export, dan integritas data.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/monitoring` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Monitoring menangkap error server-side dari lingkungan produksi, menyimpannya append-only, mengelompokkannya berdasarkan fingerprint, dan menyediakan dashboard untuk SA. Monitoring bukan application log, bukan audit log, dan tidak menangkap error client-side.

Batas domain:

- Hanya environment `production` yang mengirim error.
- Error log tidak dapat diubah/dihapus lewat aplikasi biasa.
- Stack trace hanya untuk pemegang `monitoring.detail.read`.
- Data sensitif disanitasi sebelum disimpan.
- Retensi 90 hari.
- Error berulang ≥ 10 kali/jam untuk fingerprint yang sama memicu notifikasi wajib (ADR-014) maksimal sekali per jam.
- Export CSV/XLSX maksimal 10.000 baris dan 7 hari.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat dashboard dan daftar error | `monitoring.read` | SA |
| Melihat stack trace/detail teknis | `monitoring.detail.read` | SA |
| Export error | `monitoring.read` | SA |
| Menulis error | token ingest internal | server |

Tidak ada role lain. `admin_gereja` tidak memiliki akses monitoring pada MVP.

## 3. Klasifikasi

### Severity

| Severity | Arti |
| :--- | :--- |
| `ERROR` | Request gagal, tetapi aplikasi tetap berjalan |
| `FATAL` | Proses tidak dapat melanjutkan; perlu perhatian segera |

### Fingerprint

`fingerprint = sha256(module + "|" + error_code + "|" + normalized_message + "|" + top_stack_frame)`.

Normalisasi:

- Buang ID dinamis (uuid, angka panjang, `MBR-000001`, `FAM-000001`).
- Buang timestamp.
- Buang query string.
- Ambil frame pertama dari kode aplikasi, bukan `node_modules`.
- Maks 500 karakter sebelum hash.

### Contoh error code

| Kode | Sumber |
| :--- | :--- |
| `VALIDATION_ERROR` | Zod |
| `PRISMA_UNIQUE_CONSTRAINT` | Prisma `P2002` |
| `PRISMA_FOREIGN_KEY` | Prisma `P2003` |
| `AUTH_INVALID_CREDENTIALS` | Auth |
| `STORAGE_UPLOAD_FAILED` | Cloudinary |
| `EMAIL_PROVIDER_ERROR` | Resend |
| `BACKUP_FAILED` | Backup |
| `INTERNAL_SERVER_ERROR` | fallback |

## 4. Functional requirements

### FR-ERR-001 — Production Error Monitoring

**Aktor:** server · **Priority:** Must

**Alur utama:**

1. Route handler/server action menangkap error tak tertangani.
2. Error dinormalisasi dan disanitasi.
3. Server mengirim ke `POST /internal/monitoring/errors` dengan token ingest.
4. Monitoring memvalidasi environment, menyimpan `system_error_logs`, dan mengembalikan `202`.
5. Dashboard menampilkan error.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Environment | hanya `production`; `development`/`preview` tidak disimpan |
| Transport | HTTPS internal, token `MONITORING_INGEST_TOKEN` |
| Retry | 1x; kegagalan ingest tidak boleh menggagalkan request asli |
| Ukuran | body maks 64 KB |
| Rate | 600/menit per token |
| Client error | Tidak dikirim |
| Duplikat | Tetap disimpan per occurrence; grouping di query |
| Waktu | `occurred_at` dari server; maks 5 menit lalu |
| Audit | Tidak setiap error; alert dan akses detail dicatat |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Token salah | 401 `MONITORING_INGEST_UNAUTHORIZED` |
| Environment bukan production | 202 tanpa simpan (diam-diam) |
| Body > 64 KB | 413; stack dipotong |
| Monitoring down | Error asli tetap dikembalikan; kegagalan dicatat lokal |
| Error terjadi saat error handling | Fallback log server; tidak rekursif |
| PII terdeteksi | Diredaksi sebelum simpan |

**Acceptance criteria:** error produksi tersimpan; non-produksi tidak; token wajib; kegagalan ingest tidak memblokir; PII diredaksi.

---

### FR-ERR-002 — Error Classification

**Aktor:** SA · **Permission:** `monitoring.read` · **Priority:** Must

**Alur:**

1. Ingest menghitung fingerprint dan severity.
2. Dashboard mengelompokkan berdasarkan fingerprint.
3. Setiap grup menampilkan jumlah, pertama, terakhir, severity, modul, dan sampel pesan.
4. SA dapat membuka daftar occurrence per grup.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Group key | `fingerprint` |
| Occurrence | Setiap kiriman satu baris |
| Severity | `ERROR`/`FATAL`; `FATAL` menang dalam grup |
| Modul | Dari error context; fallback `unknown` |
| Normalisasi | ID/timestamp/query dibuang |
| Grup | Dihitung real-time; tanpa tabel grup |
| Urutan | `last_seen DESC` |
| Batas grup | 200 per query |
| Error code | Stabil, bukan pesan bebas |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Fingerprint kosong | Hitung dari pesan; fallback `UNKNOWN` |
| Pesan berubah karena ID | Fingerprint sama |
| Stack tidak ada | Fingerprint tanpa frame |
| Error code null | `INTERNAL_SERVER_ERROR` |
| Dua modul error sama | Fingerprint berbeda karena modul |

**Acceptance criteria:** grup stabil; ID dinamis tidak memecah grup; severity; jumlah benar.

---

### FR-ERR-003 — Error Filtering

**Aktor:** SA · **Permission:** `monitoring.read` · **Priority:** Must

**Filter:**

| Filter | Aturan |
| :--- | :--- |
| `dateFrom`/`dateTo` | default 24 jam; maks 7 hari |
| `severity` | ERROR/FATAL |
| `module` | exact |
| `fingerprint` | exact |
| `errorCode` | exact |
| `requestId` | exact |
| `q` | pencarian pesan, maks 100 karakter |
| `page`/`limit` | default 20, maks 100 |

**Aturan:**

- Filter diterapkan ke occurrence; grup dihitung dari hasil filter.
- `q` hanya mencari `message`, bukan stack atau context.
- Tanggal inklusif; `dateTo` akhir hari.
- Filter tidak valid → 422.
- Hasil kosong bukan error.
- Tidak ada filter berdasarkan user id untuk menghindari profil.

**Acceptance criteria:** filter mempersempit; grup konsisten; q aman; rentang dibatasi.

---

### FR-ERR-004 — Error Detail Access

**Aktor:** SA · **Permission:** `monitoring.read` + `monitoring.detail.read` · **Priority:** Must

**Aturan:**

| Data | Tanpa detail | Dengan detail |
| :--- | :--- | :--- |
| Pesan | Ya (sudah disanitasi) | Ya |
| Modul/error code | Ya | Ya |
| Stack trace | Tidak | Ya |
| Context | Ringkasan | Penuh (sudah disanitasi) |
| Request id | Ya | Ya |
| User label | Tersamar | Tersamar |
| IP | Tidak | Tidak |

**Alur:**

1. SA membuka detail occurrence.
2. Sistem memeriksa `monitoring.detail.read`.
3. Tanpa permission, stack tidak dikirim (bukan error 403 seluruh halaman).
4. Setiap pembukaan stack dicatat audit `MONITORING_DETAIL_VIEWED`.
5. Detail tidak dapat diedit.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Stack tidak ada | `null` |
| Stack > 20.000 | Dipotong + flag |
| Context memuat token | Diredaksi |
| Detail fingerprint bukan occurrence | 404 |
| Akses tanpa read | 403 |

**Acceptance criteria:** stack hanya dengan permission; audit; tidak ada IP; redaksi.

---

### FR-ERR-005 — Error Export

**Aktor:** SA · **Permission:** `monitoring.read` · **Priority:** Must

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Format | CSV, XLSX |
| Baris maks | 10.000 |
| Rentang | maks 7 hari |
| Kolom | waktu, fingerprint (12 char), severity, modul, error code, pesan, request id |
| Stack | Tidak disertakan |
| Context | Tidak disertakan |
| Formula | Prefix `'` untuk sel berbahaya |
| Nama file | `monitoring-errors-YYYYMMDD-HHmm.csv` |
| Audit | `MONITORING_EXPORTED` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| > 10.000 | 422 `MONITORING_EXPORT_TOO_LARGE` |
| Format lain | 422 |
| Export gagal | 500; audit gagal |
| Data kosong | File header valid |

**Acceptance criteria:** CSV/XLSX; maks 10k; tanpa stack/context; audit; formula aman.

---

### FR-ERR-006 — Error Log Integrity

**Aturan:**

- `system_error_logs` append-only.
- Trigger database menolak update/delete untuk role aplikasi.
- Tidak ada endpoint update/delete.
- Retensi 90 hari dihapus oleh job dengan role operasional.
- Backup mengikuti backup database.
- Tidak ada UI edit.
- Ingest hanya menambah.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Update via SQL | Trigger error |
| Delete via API | 405 |
| Retensi | Job harian; hapus > 90 hari |
| Restore | Error lama kembali; dicatat di runbook |

**Acceptance criteria:** update/delete ditolak; retensi; tidak ada endpoint; backup.

---

### FR-ERR-007 — Sensitive Data Protection

**Aktor:** sistem · **Priority:** Must

**Redaksi sebelum simpan:**

| Pola | Tindakan |
| :--- | :--- |
| `password`, `passwd`, `secret`, `token`, `authorization`, `cookie` | Nilai → `[REDACTED]` |
| NIK 16 digit | `[NIK]` |
| Email | `[EMAIL]` |
| Nomor telepon Indonesia | `[PHONE]` |
| Nomor kartu/akun | `[NUMBER]` |
| Query string | Dibuang |
| Header | Hanya `user-agent`; authorization/cookie dibuang |

**Aturan:**

- Sanitasi dilakukan sebelum hashing fingerprint? Setelah normalisasi, sebelum simpan; fingerprint memakai pesan yang sudah dinormalisasi tanpa PII.
- Stack trace bisa memuat path absolut; path diubah relatif.
- `context` key allowlist: `route`, `method`, `statusCode`, `errorCode`, `module`, `requestId`, `release`, `durationMs`.
- Nilai `context` maks 500 karakter per key; total 4 KB.
- Tidak menyimpan body request.
- Tidak menyimpan query string.
- Tidak menyimpan IP mentah.
- User id boleh; label disamarkan.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Redaksi gagal | Ganti seluruh nilai dengan `[REDACTED]` |
| Pesan hanya PII | Simpan `[REDACTED]` |
| Stack memuat token | Redaksi baris |
| Context key tidak dikenal | Dibuang |

**Acceptance criteria:** password/token/NIK/email tidak tersimpan; context allowlist; stack relatif; tidak ada body.

---

### FR-ERR-008 — Environment Restriction

**Aturan:**

- Hanya `VERCEL_ENV=production` atau `NODE_ENV=production` yang diizinkan.
- Preview/development mengembalikan 202 tanpa menyimpan.
- Dashboard hanya menampilkan environment `production`.
- Tidak ada tombol ubah environment.
- Ingest menyertakan `environment`, tetapi server memvalidasi ulang.
- Error dari lokal tidak muncul di dashboard produksi.

**Acceptance criteria:** non-produksi tidak tersimpan; dashboard produksi; tidak ada override.

## 5. Notifikasi error berulang

- Jika fingerprint yang sama muncul ≥ 10 kali dalam 1 jam, panggil notifikasi `SYSTEM_ERROR_REPEATED`.
- Dedupe 1/jam per fingerprint.
- Penerima SA + AG; kanal in-app + email.
- Isi: fingerprint 12 karakter, modul, error code, jumlah, tautan dashboard.
- Tidak memuat stack atau PII.
- Kegagalan notifikasi tidak menggagalkan ingest.

## 6. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `MONITORING_INGEST_UNAUTHORIZED` | 401 | Token ingest tidak valid. |
| `MONITORING_ENV_INVALID` | 422 | Environment monitoring tidak valid. |
| `MONITORING_ERROR_NOT_FOUND` | 404 | Error tidak ditemukan. |
| `MONITORING_FILTER_INVALID` | 422 | Filter monitoring tidak valid. |
| `MONITORING_RANGE_INVALID` | 422 | Rentang monitoring maksimal tujuh hari. |
| `MONITORING_EXPORT_TOO_LARGE` | 422 | Export melebihi 10.000 baris. Persempit filter. |
| `MONITORING_FORMAT_INVALID` | 422 | Format export tidak valid. |
| `MONITORING_PAYLOAD_TOO_LARGE` | 413 | Payload error terlalu besar. |
| `MONITORING_LOG_IMMUTABLE` | 409 | Error log tidak dapat diubah. |

## 7. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-ERR-001 | FR-ERR-001 | `system_error_logs` | `POST /internal/monitoring/errors` |
| FR-ERR-002 | FR-ERR-002 | `system_error_logs` | `GET /monitoring/errors/groups` |
| FR-ERR-003 | FR-ERR-003 | `system_error_logs` | `GET /monitoring/errors` |
| FR-ERR-004 | FR-ERR-004 | `system_error_logs` | `GET /monitoring/errors/:id` |
| FR-ERR-005 | FR-ERR-005 | `system_error_logs` | `GET /monitoring/errors/export` |
| FR-ERR-006 | FR-ERR-006 | trigger | — |
| FR-ERR-007 | FR-ERR-007 | sanitasi service | — |
| FR-ERR-008 | FR-ERR-008 | `environment` | ingest |
