# Contact — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Form publik dan rate limit

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CON-001 | FR-CON-001 | Kirim valid | — | POST form | 202 generik, pesan `NEW` | P1 |
| TC-CON-002 | FR-CON-001 | Nama 1 karakter | — | POST | 422 | P1 |
| TC-CON-003 | FR-CON-001 | Email invalid | — | POST | 422 | P1 |
| TC-CON-004 | FR-CON-001 | Subjek 4 karakter | — | POST | 422 | P1 |
| TC-CON-005 | FR-CON-001 | Pesan 19 karakter | — | POST | 422 | P1 |
| TC-CON-006 | FR-CON-001 | Pesan 2.001 | — | POST | 422 | P1 |
| TC-CON-007 | FR-CON-001 | Consent false | — | POST | 422 `CONTACT_CONSENT_REQUIRED` | P1 |
| TC-CON-008 | FR-CON-001 | Honeypot terisi | — | POST `website=\"x\"` | 202, tidak ada baris | P1 |
| TC-CON-009 | FR-CON-001 | HTML di pesan | — | POST `<script>` | Tersimpan teks, tampil escaped | P1 |
| TC-CON-010 | FR-CON-001 | Idempotency key sama | Kirim 2x | POST dengan key sama | Hanya satu baris | P2 |
| TC-CON-011 | FR-CON-005 | Email 4x/10 menit | 3 kiriman | Kirim ke-4 | 429 `CONTACT_RATE_LIMITED` | P1 |
| TC-CON-012 | FR-CON-005 | IP 11x/10 menit | 10 kiriman beda email | Kirim ke-11 | 429 | P1 |
| TC-CON-013 | FR-CON-005 | Redis down | Mock Redis error | POST | 503, tidak ada baris | P2 |
| TC-CON-014 | FR-CON-005 | TTL habis | 3 kiriman | Tunggu 10 menit, kirim | 202 | P2 |
| TC-CON-015 | FR-CON-005 | Raw IP tidak tersimpan | — | Periksa DB | Hanya `ipHash` 64 hex | P1 |
| TC-CON-016 | FR-CON-005 | IP tidak tampil | — | Buka detail | Tidak ada IP/hash di UI | P1 |

## 2. Status dan pengelolaan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CON-020 | FR-CON-002 | Buka pesan | Pesan `NEW` | GET detail | `firstReadAt` terisi | P1 |
| TC-CON-021 | FR-CON-002 | Buka kedua kali | Sudah dibaca | GET detail | `firstReadAt` tetap | P2 |
| TC-CON-022 | FR-CON-002 | Dua pembaca | Pesan baru | Buka paralel | Timestamp pertama menang | P3 |
| TC-CON-023 | FR-CON-003 | Mark in progress | `NEW` | PATCH status | `IN_PROGRESS` | P1 |
| TC-CON-024 | FR-CON-003 | Mark resolved | `IN_PROGRESS` | PATCH | `RESOLVED`, `resolvedAt` | P1 |
| TC-CON-025 | FR-CON-003 | Mark spam | `NEW` | PATCH + reason | `SPAM`, `spamAt` | P1 |
| TC-CON-026 | FR-CON-003 | Spam tanpa alasan | — | PATCH | 422 `CONTACT_SPAM_REASON_REQUIRED` | P1 |
| TC-CON-027 | FR-CON-003 | Buka kembali spam | `SPAM` | PATCH `NEW` | `spamAt` kosong | P2 |
| TC-CON-028 | FR-CON-003 | Transisi tidak valid | `SPAM` → `RESOLVED` | PATCH | 409 `CONTACT_INVALID_TRANSITION` | P2 |
| TC-CON-029 | FR-CON-003 | Filter status | 5 status | GET filter | Hanya status dipilih | P1 |
| TC-CON-030 | FR-CON-003 | Counts | 37 pesan | GET list | Counts benar semua status | P2 |
| TC-CON-031 | FR-CON-003 | Pencarian isi | — | GET search | Cocok pada message | P1 |
| TC-CON-032 | FR-CON-003 | Konflik | Dua admin | PATCH paralel | Satu 409 `CONTACT_STALE_DATA` | P2 |

## 3. Balasan email

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CON-040 | FR-CON-004 | Balas valid | `NEW` | POST reply | 202 `QUEUED`, status jadi `IN_PROGRESS` | P1 |
| TC-CON-041 | FR-CON-004 | Worker sukses | `QUEUED` | Jalankan worker | `SENT`, provider id | P1 |
| TC-CON-042 | FR-CON-004 | Worker gagal | Mock Resend 500 | Jalankan worker | `FAILED`, error tersimpan | P1 |
| TC-CON-043 | FR-CON-004 | Retry gagal | `FAILED` | POST retry | `QUEUED`, attempts+1 | P1 |
| TC-CON-044 | FR-CON-004 | Retry 4x | attempts 3 | POST retry | 422 `CONTACT_REPLY_RETRY_LIMIT` | P2 |
| TC-CON-045 | FR-CON-004 | Balas spam | `SPAM` | POST reply | 422 `CONTACT_SPAM_CANNOT_REPLY` | P1 |
| TC-CON-046 | FR-CON-004 | Balas resolved | `RESOLVED` | POST reply | Kembali `IN_PROGRESS` | P2 |
| TC-CON-047 | FR-CON-004 | Body 19 | — | POST | 422 | P1 |
| TC-CON-048 | FR-CON-004 | Body 2.001 | — | POST | 422 | P1 |
| TC-CON-049 | FR-CON-004 | HTML body | — | POST `<b>` | Email escaped, bukan render HTML | P1 |
| TC-CON-050 | FR-CON-004 | Rate limit balasan | 20/jam | Kirim ke-21 | 429 | P3 |
| TC-CON-051 | FR-CON-004 | Riwayat | 2 balasan | GET detail | 2 balasan urut waktu | P1 |
| TC-CON-052 | FR-CON-004 | Email snapshot | Email berubah | Kirim balasan | Recipient lama dipakai | P3 |

## 4. Hapus permanen dan UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CON-060 | FR-CON-006 | Hapus valid | AG, `confirmText=HAPUS` | DELETE | 204, pesan+balasan hilang | P1 |
| TC-CON-061 | FR-CON-006 | Konfirmasi salah | AG | DELETE `hapus` | 422 `CONTACT_DELETE_CONFIRMATION` | P1 |
| TC-CON-062 | FR-CON-006 | SEKR hapus | Role SEKR | DELETE | 403 | P1 |
| TC-CON-063 | FR-CON-006 | Hapus berulang | Sudah dihapus | DELETE | 404 | P2 |
| TC-CON-064 | FR-CON-006 | Audit tanpa isi | Hapus | Periksa audit | Hanya id/aktor/waktu | P1 |
| TC-CON-065 | FR-CON-006 | Hapus dengan balasan | 2 balasan | DELETE | Balasan ikut hilang | P1 |
| TC-CON-066 | FR-CON-001 | Sukses form | — | Kirim | Panel sukses, form reset | P2 |
| TC-CON-067 | FR-CON-001 | Error rate limit UI | Mock 429 | Kirim | Banner generik | P2 |
| TC-CON-068 | FR-CON-004 | Balasan `QUEUED` lama | Mock worker lambat | Tunggu 2 menit | Catatan antrean | P3 |
| TC-CON-069 | FR-CON-006 | Dialog hapus | AG | Buka dialog | Tombol nonaktif sampai `HAPUS` | P2 |
| TC-CON-070 | FR-CON-001 | Mobile form | 375 px | Buka `/kontak` | Satu kolom, tanpa overflow | P2 |
| TC-CON-071 | FR-CON-002 | Badge belum dibaca | Pesan baru | Buka list | Baris tebal + titik | P3 |
| TC-CON-072 | FR-CON-005 | Rate limit tidak bocor | Email kena limit | Kirim | Pesan generik, bukan \"email sudah 3x\" | P2 |

## 5. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Form/rate limit | TC-CON-001..016 |
| Status/pengelolaan | TC-CON-020..032 |
| Balasan | TC-CON-040..052 |
| Hapus/UI | TC-CON-060..072 |
