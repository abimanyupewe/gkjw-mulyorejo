# Notifications — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. In-app dan penerima

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-NOT-001 | FR-NOT-001 | Dispatch event | Rule aktif | Panggil service | Notifikasi + penerima tersimpan | P1 |
| TC-NOT-002 | FR-NOT-001 | Unread count | 3 belum dibaca | GET count | `3` | P1 |
| TC-NOT-003 | FR-NOT-001 | Mark read | 1 belum dibaca | PATCH read | `read_at` terisi | P1 |
| TC-NOT-004 | FR-NOT-001 | Mark read ganda | Sudah dibaca | PATCH read | 200 idempoten | P2 |
| TC-NOT-005 | FR-NOT-001 | Notifikasi user lain | Milik user B | User A PATCH | 404 | P1 |
| TC-NOT-006 | FR-NOT-001 | Read all | 3 belum dibaca | POST read-all | 3 diperbarui | P1 |
| TC-NOT-007 | FR-NOT-001 | Read all kosong | 0 belum dibaca | POST | `updated: 0` | P3 |
| TC-NOT-008 | FR-NOT-001 | Kedaluwarsa | `expiresAt` lewat | GET list | Tidak tampil | P2 |
| TC-NOT-009 | FR-NOT-003 | Penerima role | 3 AG aktif | Dispatch role AG | 3 penerima | P1 |
| TC-NOT-010 | FR-NOT-003 | Duplikat role+user | AG yang sama | Dispatch | Satu penerima | P1 |
| TC-NOT-011 | FR-NOT-003 | User nonaktif | 1 nonaktif | Dispatch | Dilewati | P1 |
| TC-NOT-012 | FR-NOT-003 | Semua nonaktif | 2 nonaktif | Dispatch | 422/tidak ada penerima | P2 |
| TC-NOT-013 | FR-NOT-003 | 501 penerima | 501 user | Manual | 422 `NOTIFICATION_RECIPIENT_LIMIT` | P2 |
| TC-NOT-014 | FR-NOT-003 | User dihapus | User dihapus setelah kirim | Buka daftar | Snapshot label tetap | P3 |

## 2. Wajib, dedupe, preferensi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-NOT-020 | FR-NOT-006 | Backup gagal | Backup FAILED | Dispatch | SA+AG in-app+email | P1 |
| TC-NOT-021 | FR-NOT-006 | Restore gagal | Restore FAILED | Dispatch | SA+AG | P1 |
| TC-NOT-022 | FR-NOT-006 | Error 10/jam | 10 error fingerprint sama | Flush | Satu notifikasi | P1 |
| TC-NOT-023 | FR-NOT-006 | Error 9/jam | 9 error | Flush | Tidak ada notifikasi | P2 |
| TC-NOT-024 | FR-NOT-006 | Error jam berikutnya | Sudah kirim jam lalu | Error baru | Notifikasi baru | P2 |
| TC-NOT-025 | FR-NOT-006 | Backup dedupe | 1 siklus retry 3x | Dispatch | Satu notifikasi | P1 |
| TC-NOT-026 | FR-NOT-001 | Preferensi mandatory | User matikan email | PATCH | 422 | P1 |
| TC-NOT-027 | FR-NOT-001 | Preferensi opsional | User matikan email | Dispatch opsional | Email `SKIPPED` | P1 |
| TC-NOT-028 | FR-NOT-006 | Mandatory abaikan preferensi | Email false | Backup gagal | Email tetap dikirim | P1 |
| TC-NOT-029 | FR-NOT-006 | Tanpa penerima | Semua SA/AG nonaktif | Backup gagal | Notifikasi tercatat, `SKIPPED` | P2 |
| TC-NOT-030 | FR-NOT-006 | Domain gagal | Mock dispatch error | Backup sukses | Backup tetap sukses | P1 |
| TC-NOT-031 | FR-NOT-006 | Redis down | Mock Redis error | Dispatch opsional | Fallback DB dedupe | P2 |
| TC-NOT-032 | FR-NOT-006 | Kontak baru | Pesan masuk | Dispatch | AG+SEKR menerima | P2 |

## 3. Email dan delivery

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-NOT-040 | FR-NOT-002 | Email sukses | Mock Resend 200 | Worker | `SENT`, provider id | P1 |
| TC-NOT-041 | FR-NOT-002 | Email gagal | Mock 500 | Worker | `FAILED`, error | P1 |
| TC-NOT-042 | FR-NOT-002 | Retry 1 | `FAILED` attempt 1 | Worker retry | `PENDING`, attempt 2 | P1 |
| TC-NOT-043 | FR-NOT-002 | Retry habis | attempt 4 gagal | Worker | Tidak retry lagi | P1 |
| TC-NOT-044 | FR-NOT-002 | Tanpa email | User email null | Dispatch | `SKIPPED NO_EMAIL` | P2 |
| TC-NOT-045 | FR-NOT-002 | Resend down | Mock timeout | Worker | In-app tetap ada | P1 |
| TC-NOT-046 | FR-NOT-002 | Bounce webhook | Webhook bounce | Proses | `FAILED` + code | P2 |
| TC-NOT-047 | FR-NOT-002 | HTML injection | Variabel `<script>` | Render | Ter-escape | P1 |
| TC-NOT-048 | FR-NOT-002 | Satu delivery log | Dispatch ulang | Cek DB | Tidak duplikat | P2 |

## 4. Template dan rule

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-NOT-060 | FR-NOT-004 | Buat template | — | POST | 201 revisi 1 | P1 |
| TC-NOT-061 | FR-NOT-004 | Kode duplikat | — | POST code+channel sama | 409 | P1 |
| TC-NOT-062 | FR-NOT-004 | Variabel salah | — | POST `{{password}}` | 422 | P1 |
| TC-NOT-063 | FR-NOT-004 | Preview | Template valid | POST preview | Terisi | P2 |
| TC-NOT-064 | FR-NOT-004 | Test email | — | POST test | Email terkirim | P2 |
| TC-NOT-065 | FR-NOT-004 | Nonaktifkan mandatory | Template mandatory | PATCH false | 409 | P1 |
| TC-NOT-066 | FR-NOT-004 | Edit template | — | PATCH | Revisi bertambah | P1 |
| TC-NOT-067 | FR-NOT-004 | Restore revisi | 2 revisi | Restore 1 | Revisi 3 | P2 |
| TC-NOT-068 | FR-NOT-005 | Rule role | — | PATCH role AG | Tersimpan | P1 |
| TC-NOT-069 | FR-NOT-005 | Rule mandatory | — | PATCH | 409 | P1 |
| TC-NOT-070 | FR-NOT-005 | Kanal kosong | — | PATCH `[]` | 422 | P2 |
| TC-NOT-071 | FR-NOT-005 | Rule nonaktif | — | PATCH false | Event tidak kirim | P2 |
| TC-NOT-072 | FR-NOT-005 | Rule duplikat | Ada rule | POST/PATCH event sama | 409 | P3 |
| TC-NOT-073 | FR-NOT-004 | Template statis | Tanpa variabel | POST | 201 | P2 |

## 5. Manual, UI, akses

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-NOT-080 | FR-NOT-007 | Kirim manual | AG | POST send | 201, penerima dibuat | P1 |
| TC-NOT-081 | FR-NOT-007 | Penerima > 100 | 101 user | POST tanpa confirm | 422 | P2 |
| TC-NOT-082 | FR-NOT-007 | Konfirmasi | 101 user | POST `KIRIM` | 201 | P2 |
| TC-NOT-083 | FR-NOT-007 | Link javascript | — | POST | 422 | P1 |
| TC-NOT-084 | FR-NOT-007 | Duplikat 10 menit | Kirim 2x | POST | 409 | P2 |
| TC-NOT-085 | FR-NOT-007 | Tanpa permission | SEKR | POST send | 403 | P1 |
| TC-NOT-086 | FR-NOT-001 | Bell badge | 3 unread | Buka header | Badge `3` | P2 |
| TC-NOT-087 | FR-NOT-001 | Polling | Tab aktif | Tunggu 60 s | Count terbarui | P3 |
| TC-NOT-088 | FR-NOT-004 | Editor mobile | 375 px | Buka editor | Satu kolom | P2 |
| TC-NOT-089 | FR-NOT-002 | Log tanpa email | Ada log | Buka log | Email tersamar | P2 |
| TC-NOT-090 | FR-NOT-001 | Kontras badge | — | Audit aksesibilitas | ≥ 4,5:1 | P2 |
| TC-NOT-091 | FR-NOT-007 | Rate limit manual | 10/jam | Kirim ke-11 | 429 | P3 |
| TC-NOT-092 | FR-NOT-005 | Rule user 51 | 51 user | PATCH | 422 | P2 |

## 6. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| In-app/penerima | TC-NOT-001..014 |
| Wajib/dedupe/preferensi | TC-NOT-020..032 |
| Email/delivery | TC-NOT-040..048 |
| Template/rule | TC-NOT-060..073 |
| Manual/UI | TC-NOT-080..092 |
