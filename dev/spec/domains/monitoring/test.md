# Monitoring — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Ingest dan klasifikasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MON-001 | FR-ERR-001 | Error produksi | Token valid | POST ingest | 202 + row | P1 |
| TC-MON-002 | FR-ERR-001 | Token salah | Token invalid | POST | 401 | P1 |
| TC-MON-003 | FR-ERR-008 | Environment dev | `environment=development` | POST | 202 tanpa row | P1 |
| TC-MON-004 | FR-ERR-008 | Environment produksi | `production` | POST | Row | P1 |
| TC-MON-005 | FR-ERR-001 | Body > 64 KB | Stack besar | POST | 413 | P2 |
| TC-MON-006 | FR-ERR-001 | Stack 25.000 | — | POST | Dipotong + flag | P2 |
| TC-MON-007 | FR-ERR-001 | Ingest down | Mock DB error | Error asli | Request asli tetap | P1 |
| TC-MON-008 | FR-ERR-002 | Fingerprint sama | Dua ID beda | POST 2x | Satu grup, 2 occurrence | P1 |
| TC-MON-009 | FR-ERR-002 | Fingerprint beda | Modul beda | POST 2x | Dua grup | P1 |
| TC-MON-010 | FR-ERR-002 | UUID dinamis | Pesan UUID | Normalisasi | Fingerprint sama | P1 |
| TC-MON-011 | FR-ERR-002 | Timestamp dinamis | Pesan waktu | Normalisasi | Fingerprint sama | P2 |
| TC-MON-012 | FR-ERR-002 | Error code null | — | POST | `INTERNAL_SERVER_ERROR` | P2 |
| TC-MON-013 | FR-ERR-002 | Severity fatal | FATAL | POST | Grup fatal | P1 |
| TC-MON-014 | FR-ERR-001 | Occurred 6 menit lalu | — | POST | 422 | P3 |

## 2. Sensitivitas

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MON-020 | FR-ERR-007 | Password di pesan | `password=abc` | POST | `[REDACTED]` | P1 |
| TC-MON-021 | FR-ERR-007 | Token di stack | Bearer | POST | `[REDACTED]` | P1 |
| TC-MON-022 | FR-ERR-007 | NIK | 16 digit | POST | `[NIK]` | P1 |
| TC-MON-023 | FR-ERR-007 | Email | `a@b.com` | POST | `[EMAIL]` | P1 |
| TC-MON-024 | FR-ERR-007 | Telepon | `0812...` | POST | `[PHONE]` | P2 |
| TC-MON-025 | FR-ERR-007 | Context asing | `{password:...}` | POST | Key dibuang | P1 |
| TC-MON-026 | FR-ERR-007 | Path absolut | `/var/task/app` | POST | Path relatif | P2 |
| TC-MON-027 | FR-ERR-007 | Body request | — | POST | Tidak tersimpan | P1 |
| TC-MON-028 | FR-ERR-007 | Query string | URL `?token=` | POST | Dibuang | P1 |
| TC-MON-029 | FR-ERR-007 | Header auth | — | POST | Tidak tersimpan | P1 |

## 3. Filter, grup, detail

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MON-040 | FR-ERR-003 | Filter severity | 2 severity | GET groups | Hanya dipilih | P1 |
| TC-MON-041 | FR-ERR-003 | Filter tanggal | 3 hari | GET | Rentang | P1 |
| TC-MON-042 | FR-ERR-003 | Rentang > 7 hari | — | GET | 422 | P2 |
| TC-MON-043 | FR-ERR-003 | Pencarian pesan | — | GET q | Cocok | P2 |
| TC-MON-044 | FR-ERR-003 | q > 100 | — | GET | 422 | P3 |
| TC-MON-045 | FR-ERR-002 | Grup count | 12 occurrence | GET groups | Count 12 | P1 |
| TC-MON-046 | FR-ERR-002 | Urutan | — | GET groups | `lastSeen DESC` | P2 |
| TC-MON-047 | FR-ERR-004 | Detail SA | `detail.read` | GET | Stack ada | P1 |
| TC-MON-048 | FR-ERR-004 | Detail tanpa stack | Hanya `read` | GET | `stackRestricted` | P1 |
| TC-MON-049 | FR-ERR-004 | Audit detail | — | GET | Audit tercatat | P2 |
| TC-MON-050 | FR-ERR-004 | ID salah | — | GET | 404 | P2 |
| TC-MON-051 | FR-ERR-006 | Update DB | — | SQL | Trigger error | P1 |
| TC-MON-052 | FR-ERR-006 | Delete API | — | DELETE | 405 | P2 |

## 4. Export, alert, UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MON-060 | FR-ERR-005 | Export CSV | — | GET | File CSV | P1 |
| TC-MON-061 | FR-ERR-005 | Export XLSX | — | GET | File XLSX | P1 |
| TC-MON-062 | FR-ERR-005 | > 10.000 | — | Export | 422 | P1 |
| TC-MON-063 | FR-ERR-005 | Formula | Pesan `=x` | Export | Prefix `'` | P2 |
| TC-MON-064 | FR-ERR-005 | Audit export | — | Export | Audit | P2 |
| TC-MON-065 | FR-ERR-005 | Tanpa stack | — | Export | Stack tidak ada | P1 |
| TC-MON-066 | FR-ERR-002 | Alert 10/jam | 10 occurrence | Jalankan job | Notifikasi | P1 |
| TC-MON-067 | FR-ERR-002 | Alert 9/jam | 9 occurrence | Job | Tidak ada | P2 |
| TC-MON-068 | FR-ERR-002 | Dedupe alert | 20 occurrence | Job 2x | Satu notifikasi/jam | P1 |
| TC-MON-069 | FR-ERR-002 | Alert gagal | Mock notif error | Job | Ingest tetap | P2 |
| TC-MON-070 | FR-ERR-001 | Dashboard | Ada error | Buka | Kartu + grafik | P2 |
| TC-MON-071 | FR-ERR-001 | Refresh | Tab aktif | Tunggu 60 s | Terbarui | P3 |
| TC-MON-072 | FR-ERR-004 | Mobile drawer | 375 px | Buka | Full-screen | P2 |
| TC-MON-073 | FR-ERR-004 | Kontras | — | Audit | ≥ 4,5:1 | P2 |

## 5. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Ingest/klasifikasi | TC-MON-001..014 |
| Sensitivitas | TC-MON-020..029 |
| Filter/grup/detail | TC-MON-040..052 |
| Export/alert/UI | TC-MON-060..073 |
