# Notifications — Requirement

Notifikasi in-app dan email: penerima, template, rule, preferensi, delivery log, notifikasi wajib, dan notifikasi manual.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/notifications` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Notifikasi dibuat oleh domain pemilik kejadian melalui application service `notifications`. Domain pemilik tidak menulis langsung ke tabel notifikasi. Notifikasi menyimpan satu baris per kejadian, satu baris penerima per pengguna, dan delivery log per kanal.

Kanal MVP:

| Kanal | Status | Keterangan |
| :--- | :--- | :--- |
| `IN_APP` | Wajib | Tersimpan; muncul di lonceng dan halaman notifikasi |
| `EMAIL` | Wajib | Dikirim via Resend; status pengiriman dicatat |
| `WHATSAPP` | Future | Tidak diimplementasikan pada MVP |

Batas domain:

- Notifikasi bukan email marketing dan tidak punya unsubscribe publik.
- Penerima tidak dapat menghapus notifikasi.
- Template dan rule dikelola AG; notifikasi wajib tidak dapat dimatikan.
- Retry email maksimal 3 kali dengan backoff 1, 5, 30 menit (ADR-014, NFR-AVL-05).
- Retensi in-app dan delivery log 12 bulan (ADR-002).

## 2. Aktor dan permission

| Aksi | Permission | Role | Catatan |
| :--- | :--- | :--- | :--- |
| Melihat notifikasi sendiri | `notifications.read` | semua role CMS | Scope `own`; hanya penerima |
| Menandai dibaca | `notifications.read` | semua role CMS | Hanya baris penerima sendiri |
| Mengatur preferensi sendiri | `notifications.read` | semua role CMS | Tidak berlaku untuk notifikasi wajib |
| Mengirim notifikasi manual | `notifications.send` | AG | Pilih penerima dan kanal |
| Mengelola template | `notifications.template.manage` | AG | Termasuk preview, test, revisi |
| Mengelola rule | `notifications.rules.manage` | AG | Rule wajib hanya dapat diubah sistem |
| Melihat delivery log | `notifications.read` + `notifications.template.manage` | AG | Log agregat, bukan isi pesan |

Catatan: `notifications.rules.manage` adalah permission baru yang perlu ditambahkan ke matriks. `super_admin` memiliki semua permission lewat role kanonik.

## 3. Klasifikasi notifikasi

| Kelas | Dapat dimatikan | Penerima | Contoh |
| :--- | :--- | :--- | :--- |
| `MANDATORY` | Tidak | SA + AG aktif | Backup gagal, restore gagal, error berulang, undangan akun, reset password, perubahan role |
| `OPTIONAL` | Ya, per pengguna per kanal | Ditentukan rule atau pengirim | Jadwal ibadah berubah, event berubah, pesan kontak baru, ringkasan laporan |
| `MANUAL` | Ya, per pengguna per kanal | Dipilih AG | Pengumuman internal, pengingat rapat |

Notifikasi `MANDATORY` selalu dikirim ke seluruh akun aktif `super_admin` dan `admin_gereja`, tanpa menghiraukan preferensi. Bila tidak ada penerima aktif, pembuatan notifikasi tetap dicatat dan delivery log `SKIPPED`.

## 4. Event dan rule

### Event type kanonik

| Event type | Kelas | Sumber | Kanal default | Dedupe |
| :--- | :--- | :--- | :--- | :--- |
| `BACKUP_FAILED` | `MANDATORY` | backup | `IN_APP`, `EMAIL` | per siklus backup |
| `RESTORE_FAILED` | `MANDATORY` | backup | `IN_APP`, `EMAIL` | per restore |
| `SYSTEM_ERROR_REPEATED` | `MANDATORY` | monitoring | `IN_APP`, `EMAIL` | 1/jam per fingerprint |
| `ACCOUNT_INVITED` | `MANDATORY` | auth | `EMAIL` | per undangan |
| `PASSWORD_RESET` | `MANDATORY` | auth | `EMAIL` | per permintaan |
| `ROLE_CHANGED` | `MANDATORY` | access | `IN_APP`, `EMAIL` | per perubahan |
| `WORSHIP_SCHEDULE_UPDATED` | `OPTIONAL` | worship | `IN_APP` | 1/jam per jadwal |
| `WORSHIP_SCHEDULE_CANCELLED` | `OPTIONAL` | worship | `IN_APP`, `EMAIL` | per jadwal |
| `EVENT_PUBLISHED` | `OPTIONAL` | events | `IN_APP` | per event |
| `EVENT_SCHEDULE_UPDATED` | `OPTIONAL` | events | `IN_APP` | 1/jam per event |
| `EVENT_CANCELLED` | `OPTIONAL` | events | `IN_APP`, `EMAIL` | per event |
| `EVENT_PARTICIPANT_SCHEDULE_CHANGED` | `OPTIONAL` | events | `EMAIL` | 1/jam per event dan peserta |
| `EVENT_PARTICIPANT_CANCELLED` | `OPTIONAL` | events | `EMAIL` | per event dan peserta |
| `EVENT_REGISTRATION_CONFIRMED` | `OPTIONAL` | events | `EMAIL` | per peserta |
| `EVENT_PARTICIPANT_CONFIRMED` | `OPTIONAL` | events | `EMAIL` | per peserta |
| `CONTACT_MESSAGE_RECEIVED` | `OPTIONAL` | contact | `IN_APP` | 1/jam per pesan? tidak; per pesan |
| `REPORT_READY` | `OPTIONAL` | reporting | `IN_APP` | per report run |
| `MANUAL` | `MANUAL` | AG | pilihan | tidak ada |

Catatan: `CONTACT_MESSAGE_RECEIVED` dikirim ke AG dan SEKR, bukan ke semua CMS user.

### Rule

Rule menentukan event type, kanal, tipe penerima, role, pengguna spesifik, dan kondisi. Rule wajib (`MANDATORY`) di-seed dan tidak dapat dinonaktifkan. Rule opsional dapat dinonaktifkan; notifikasi tetap dapat dikirim manual.

## 5. Functional requirements

### FR-NOT-001 — In-App Notification

**Aktor:** semua pengguna CMS · **Permission:** `notifications.read` (scope `own`) · **Priority:** Must

**Alur utama:**

1. Domain pemilik memanggil `notificationService.dispatch(event)`.
2. Service menyelesaikan penerima, merender template, dan menyimpan `notifications`.
3. Service menyimpan `notification_recipients` untuk setiap penerima.
4. Penerima melihat lonceng dengan jumlah belum dibaca.
5. Penerima membuka daftar, lalu menandai satu atau semua sebagai dibaca.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Kepemilikan | Pengguna hanya dapat membaca/menandai baris miliknya |
| Hapus | Tidak ada endpoint hapus |
| Read | `read_at` diisi sekali; menandai ulang idempoten |
| Unread count | Dihitung dari `read_at IS NULL` |
| Urutan | `created_at DESC` |
| Pagination | default 20, maks 100 |
| Link | Hanya path internal yang diawali `/` atau URL `https://` |
| Kedaluwarsa | `expires_at` opsional; setelah lewat tidak tampil di daftar |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Notifikasi milik pengguna lain | 404, bukan 403, agar tidak membocorkan id |
| Notifikasi kedaluwarsa | Tidak tampil; 404 bila diakses |
| Penerima nonaktif | Tetap tersimpan; tidak dapat login |
| Mark read ganda | 200 idempoten |
| Read all tanpa notifikasi | 200 `{ updated: 0 }` |
| User dihapus | `notification_recipients` dipertahankan dengan `user_label` snapshot |

**Audit:** `NOTIFICATION_READ_ALL` (jumlah), `NOTIFICATION_READ` tidak diaudit per baris untuk menghindari noise.

**Acceptance criteria:**

- Given event baru, Then satu baris notifikasi dan satu baris penerima per user.
- Given 3 belum dibaca, Then badge `3`.
- Given tandai satu, Then badge `2`.
- Given milik user lain, Then 404.
- Given read all, Then semua `read_at` terisi.

---

### FR-NOT-002 — Email Notification

**Aktor:** sistem · **Priority:** Must

**Alur utama:**

1. Dispatcher membuat `notification_delivery_logs` status `PENDING` untuk kanal email.
2. Worker merender template email dan mengirim via Resend.
3. Respons Resend `200` → `SENT` + `provider_message_id`.
4. Respons gagal → `FAILED` + `error_code`/`error_message`.
5. Worker retry maksimal 3 kali dengan backoff 1, 5, 30 menit.
6. Setelah percobaan ke-4 gagal (3 retry), status tetap `FAILED`; tidak ada retry otomatis berikutnya.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| From | `EMAIL_FROM` terverifikasi di Resend |
| Reply-To | `EMAIL_REPLY_TO` atau email gereja |
| Subject | 3–150 karakter setelah render |
| Body | teks + HTML sederhana; semua variabel di-escape |
| Attachment | Tidak ada |
| Retry | Maks 3 retry setelah percobaan awal; backoff 1, 5, 30 menit |
| Idempotensi | Satu delivery log per notifikasi/penerima/kanal |
| Status | `PENDING`, `SENT`, `FAILED`, `SKIPPED` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Resend down | `FAILED`; notifikasi in-app tetap ada |
| Email bounce/complaint | Dicatat via webhook Resend sebagai `FAILED` dengan `error_code` |
| Penerima tanpa email | `SKIPPED` dengan alasan `NO_EMAIL` |
| Template tidak aktif | `SKIPPED`; fallback template default |
| Notifikasi wajib | Tetap dikirim walau preferensi email false |
| Retry ke-4 (percobaan ke-5) | Tidak dijadwalkan; UI menampilkan gagal permanen |

**Audit:** `NOTIFICATION_EMAIL_FAILED`, `NOTIFICATION_EMAIL_RETRIED`.

**Acceptance criteria:**

- Given Resend sukses, Then `SENT` dan provider id tersimpan.
- Given Resend gagal, Then `FAILED` dan error tersimpan.
- Given gagal 1x, Then retry terjadwal.
- Given gagal 4x, Then tidak ada retry berikutnya.
- Given user tanpa email, Then `SKIPPED`.

---

### FR-NOT-003 — Notification Recipient

**Aktor:** AG · **Permission:** `notifications.send`, `notifications.rules.manage` · **Priority:** Must

**Tipe penerima:**

| Tipe | Resolusi |
| :--- | :--- |
| `ALL_CMS` | Semua user aktif, kecuali yang dinonaktifkan |
| `ROLE` | Semua user aktif dengan role yang dipilih |
| `USERS` | User spesifik yang aktif |
| `MANDATORY` | SA + AG aktif; tidak dapat diubah |

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `recipientType` | enum | `Tipe penerima tidak valid.` |
| `roleCodes` | wajib untuk `ROLE`; 1–12 role | `Pilih minimal satu role.` |
| `userIds` | wajib untuk `USERS`; maks 50 | `Pilih minimal satu pengguna.` |
| Penerima aktif | minimal 1 | `Tidak ada penerima aktif.` |
| Duplikat | dihapus | — |
| Penerima nonaktif | dilewati | — |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Role tidak dikenal | 422 `NOTIFICATION_ROLE_INVALID` |
| User tidak ada | 422 `NOTIFICATION_USER_INVALID` |
| User nonaktif | Dilewati; bila semua nonaktif → 422 |
| Duplikat user dari role + user | Satu penerima |
| Penerima > 500 | 422 `NOTIFICATION_RECIPIENT_LIMIT` |
| SA menonaktifkan mandatory recipient | Ditolak; recipient mandatory immutable |

**Aturan bisnis:** penerima disimpan sebagai snapshot `user_label` dan `user_email` untuk delivery log; perubahan role setelah pengiriman tidak mengubah penerima lama. Notifikasi manual tidak dapat dikirim ke alamat email luar.

**Acceptance criteria:**

- Given role AG, Then semua AG aktif menerima.
- Given user duplikat, Then satu baris.
- Given user nonaktif, Then dilewati.
- Given 501 penerima, Then 422.
- Given mandatory, Then SA+AG.

---

### FR-NOT-004 — Notification Template

**Aktor:** AG · **Permission:** `notifications.template.manage` · **Priority:** Must

**Alur utama:**

1. AG membuka daftar template.
2. Membuat/mengubah template: kode, nama, kanal, subjek, body.
3. Sistem menyimpan revisi ke-1 atau revisi baru.
4. AG mempreview dengan data contoh.
5. AG mengirim test ke email sendiri.
6. Template dapat dinonaktifkan; tidak dapat dihapus.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `code` | 3–50, `UPPER_SNAKE_CASE`, unik per kanal | `Kode template tidak valid atau sudah dipakai.` |
| `channel` | `EMAIL`/`IN_APP` | `Kanal template tidak valid.` |
| `name` | 3–100 | `Nama template wajib diisi (3–100 karakter).` |
| `subject` | 3–150; wajib untuk email | `Subjek template wajib diisi (3–150 karakter).` |
| `body` | 10–5.000 | `Isi template wajib diisi (10–5.000 karakter).` |
| Variabel | hanya allowlist | `Variabel template tidak dikenal.` |
| `isActive` | boolean | — |

**Variabel allowlist:**

`{{actorName}}`, `{{eventType}}`, `{{entityType}}`, `{{entityName}}`, `{{action}}`, `{{occurredAt}}`, `{{link}}`, `{{churchName}}`, `{{recipientName}}`.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Variabel di luar allowlist | 422 `NOTIFICATION_TEMPLATE_VARIABLE` |
| Variabel tidak diisi | Render string kosong; tidak error |
| Template `MANDATORY` dinonaktifkan | Ditolak 409 `NOTIFICATION_TEMPLATE_MANDATORY` |
| Template dipakai rule aktif | Nonaktif diizinkan; rule jatuh ke template default |
| Test email | Dikirim ke email aktor; tidak ke penerima asli |
| Preview | Data contoh, tidak menyimpan |
| Revisi | Append-only; restore membuat revisi baru |

**Audit:** `NOTIFICATION_TEMPLATE_CREATED`, `NOTIFICATION_TEMPLATE_UPDATED`, `NOTIFICATION_TEMPLATE_TESTED`.

**Acceptance criteria:**

- Given template valid, Then revisi 1.
- Given variabel salah, Then 422.
- Given preview, Then terisi contoh.
- Given test, Then email diterima.
- Given template mandatory dinonaktifkan, Then 409.
- Given edit, Then revisi bertambah.

---

### FR-NOT-005 — Notification Rules

**Aktor:** AG · **Permission:** `notifications.rules.manage` · **Priority:** Must

**Alur utama:**

1. AG membuka daftar rule.
2. Mengubah kanal, tipe penerima, role/user, atau kondisi untuk event opsional.
3. Sistem memvalidasi dan menyimpan.
4. Event berikutnya memakai rule baru.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `eventType` | event kanonik | `Event notifikasi tidak valid.` |
| `channels` | minimal 1, unik | `Pilih minimal satu kanal.` |
| `recipientType` | enum | `Tipe penerima tidak valid.` |
| `roleCodes` | wajib untuk `ROLE` | `Pilih minimal satu role.` |
| `userIds` | wajib untuk `USERS` | `Pilih minimal satu pengguna.` |
| `conditions` | objek; maks 1 KB | `Kondisi rule tidak valid.` |
| Rule mandatory | tidak dapat diubah/dinonaktifkan | `Rule wajib tidak dapat diubah.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Rule mandatory diubah | 409 `NOTIFICATION_RULE_MANDATORY` |
| Dua rule event sama | 409 `NOTIFICATION_RULE_DUPLICATE` |
| Kanal kosong | 422 |
| Rule nonaktif | Event tidak mengirim; tidak error |
| Rule dihapus | Tidak ada delete; nonaktifkan |
| Perubahan saat event berjalan | Event yang sudah dibuat tidak berubah |

**Audit:** `NOTIFICATION_RULE_UPDATED`.

**Acceptance criteria:**

- Given rule role, Then penerima role tersebut.
- Given rule nonaktif, Then tidak ada notifikasi.
- Given rule mandatory diubah, Then 409.
- Given kanal kosong, Then 422.
- Given dua rule sama, Then 409.

---

### FR-NOT-006 — Event Notification

**Aktor:** domain pemilik event · **Priority:** Must

**Alur utama:**

1. Domain worship/events/contact/backup/monitoring/auth/access memanggil `dispatch`.
2. Service memeriksa rule, dedupe, template, preferensi.
3. Service menyimpan notifikasi + penerima + delivery log.
4. In-app langsung tersedia; email masuk antrean.

**Aturan event:**

| Event | Penerima | Dedupe | Kelas |
| :--- | :--- | :--- | :--- |
| Jadwal ibadah berubah | petugas terkait + role terpilih | 1/jam per jadwal | Optional |
| Jadwal ibadah dibatalkan | petugas + jemaat? tidak; CMS | per jadwal | Optional |
| Event berubah | peserta terdaftar? Tidak; CMS | 1/jam per event | Optional |
| Event dibatalkan | CMS | per event | Optional |
| Contact message | AG, SEKR | per pesan | Optional |
| Backup gagal | SA, AG | per backup cycle | Mandatory |
| Restore gagal | SA, AG | per restore | Mandatory |
| Error berulang | SA, AG | 1/jam per fingerprint | Mandatory |
| Undangan akun | user diundang | per undangan | Mandatory |
| Reset password | user | per permintaan | Mandatory |
| Role berubah | user + SA, AG | per perubahan | Mandatory |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Dedupe key sudah ada | Tidak membuat notifikasi baru; increment `dedupe_hits` |
| Tidak ada penerima | Notifikasi tetap dicatat; delivery log `SKIPPED` |
| Template tidak ada | Fallback template default event |
| Template error | 500; event pemilik tidak rollback? Notifikasi dicatat gagal |
| Event wajib gagal | Dicatat di monitoring; tidak boleh menggagalkan operasi inti |
| Redis dedupe down | Fail open untuk notifikasi opsional, fail closed untuk mandatory? Wajib kirim; dedupe fallback database |

**Aturan bisnis:** notifikasi wajib dibuat dalam alur pemilik, bukan job terpisah (ADR-014). Kegagalan notifikasi tidak boleh menggagalkan backup/restore/transaksi keuangan; kegagalan dicatat dan dimonitor.

**Acceptance criteria:**

- Given jadwal berubah, Then petugas menerima.
- Given dedupe key sama, Then tidak ada duplikat.
- Given backup gagal, Then SA+AG menerima in-app+email.
- Given template tidak ada, Then fallback.
- Given notifikasi gagal, Then operasi inti tetap sukses.

---

### FR-NOT-007 — Manual Notification

**Aktor:** AG · **Permission:** `notifications.send` · **Priority:** Must

**Alur utama:**

1. AG memilih "Kirim Notifikasi".
2. Mengisi judul, isi, link opsional, kanal, penerima.
3. Sistem memvalidasi dan menampilkan ringkasan penerima.
4. AG mengonfirmasi; sistem membuat notifikasi dan delivery log.
5. AG melihat hasil pengiriman.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `title` | 3–150 | `Judul notifikasi wajib diisi (3–150 karakter).` |
| `body` | 10–2.000 | `Isi notifikasi wajib diisi (10–2.000 karakter).` |
| `linkUrl` | internal `/` atau `https://` | `Tautan notifikasi tidak valid.` |
| `channels` | 1–2 | `Pilih minimal satu kanal.` |
| Penerima | minimal 1 aktif | `Tidak ada penerima aktif.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Penerima > 500 | 422 `NOTIFICATION_RECIPIENT_LIMIT` |
| Email kosong | Hanya in-app; email `SKIPPED` |
| Kirim ke role sendiri | Diizinkan |
| Kirim ke `ALL_CMS` | Butuh konfirmasi teks `KIRIM` bila > 100 penerima |
| Duplikat manual 10 menit | Ditolak 409 `NOTIFICATION_DUPLICATE` |
| Link eksternal | `target="_blank"` + `rel` |
| Notifikasi manual | Tidak pernah `MANDATORY`; preferensi berlaku |

**Audit:** `NOTIFICATION_MANUAL_SENT` (id, jumlah penerima, kanal; tanpa isi pesan).

**Acceptance criteria:**

- Given penerima valid, Then notifikasi terkirim.
- Given > 500, Then 422.
- Given judul kosong, Then 422.
- Given link javascript, Then 422.
- Given duplikat 10 menit, Then 409.
- Given 101 penerima, Then konfirmasi.

## 6. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `NOTIFICATION_NOT_FOUND` | 404 | Notifikasi tidak ditemukan. |
| `NOTIFICATION_TEMPLATE_NOT_FOUND` | 404 | Template notifikasi tidak ditemukan. |
| `NOTIFICATION_RULE_NOT_FOUND` | 404 | Rule notifikasi tidak ditemukan. |
| `NOTIFICATION_TEMPLATE_VARIABLE` | 422 | Variabel template tidak dikenal. |
| `NOTIFICATION_TEMPLATE_DUPLICATE` | 409 | Kode template sudah dipakai pada kanal ini. |
| `NOTIFICATION_TEMPLATE_MANDATORY` | 409 | Template notifikasi wajib tidak dapat dinonaktifkan. |
| `NOTIFICATION_RULE_MANDATORY` | 409 | Rule notifikasi wajib tidak dapat diubah. |
| `NOTIFICATION_RULE_DUPLICATE` | 409 | Rule untuk event ini sudah ada. |
| `NOTIFICATION_ROLE_INVALID` | 422 | Role penerima tidak valid. |
| `NOTIFICATION_USER_INVALID` | 422 | Pengguna penerima tidak valid. |
| `NOTIFICATION_RECIPIENT_LIMIT` | 422 | Maksimal 500 penerima per notifikasi. |
| `NOTIFICATION_DUPLICATE` | 409 | Notifikasi serupa baru saja dikirim. |
| `NOTIFICATION_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |
| `NOTIFICATION_EMAIL_FAILED` | 502 | Email notifikasi gagal dikirim. |
| `NOTIFICATION_PREFERENCE_MANDATORY` | 422 | Preferensi tidak berlaku untuk notifikasi wajib. |

## 7. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-NOT-001 | FR-NOT-001 | `notifications`, `notification_recipients` | `GET /notifications`, `PATCH /notifications/:id/read` |
| FR-NOT-002 | FR-NOT-002 | `notification_delivery_logs` | Worker email |
| FR-NOT-003 | FR-NOT-003 | `notification_rules`, `notification_recipients` | `POST /notifications/send` |
| FR-NOT-004 | FR-NOT-004 | `notification_templates`, `notification_template_revisions` | `/notification-templates` |
| FR-NOT-005 | FR-NOT-005 | `notification_rules` | `/notification-rules` |
| FR-NOT-006 | FR-NOT-006, ADR-014 | `notifications`, `notification_delivery_logs` | `notificationService.dispatch` |
| FR-NOT-007 | FR-NOT-007 | `notifications`, `notification_recipients` | `POST /notifications/send` |
