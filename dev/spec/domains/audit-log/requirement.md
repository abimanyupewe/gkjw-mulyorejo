# Audit Log — Requirement

Pencatatan aktivitas penting, perubahan data, akses, dan export audit secara append-only.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/audit-log` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Audit log adalah catatan append-only untuk aktivitas autentikasi, perubahan data penting, keputusan keuangan, akses data sensitif, backup/restore, dan export. Audit log tidak dapat diubah atau dihapus melalui aplikasi biasa.

Batas domain:

- Audit log bukan application log dan bukan monitoring error.
- Tidak menyimpan password, token, NIK mentah, isi pesan kontak, atau rahasia.
- Setiap perubahan data penting mencatat field yang berubah, nilai lama/baru, aktor, waktu, dan request id.
- Nilai sensitif disamarkan; akses ke NIK dicatat sebagai peristiwa tanpa nilai NIK.
- Retensi 5 tahun; partisi bulanan dilepas setelah 5 tahun oleh proses operasional.
- Akses baca/export audit dicatat di `audit_log_accesses`.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat audit log | `audit_log.read` | AG, KM |
| Melihat detail perubahan | `audit_log.read` | AG, KM |
| Melihat riwayat akses audit | `audit_log.read` | AG, KM |
| Export audit | `audit_log.export` | AG |
| Menulis audit | internal service | sistem |

Tidak ada permission create/update/delete audit. `super_admin` memiliki semua permission; tetap tidak dapat mengubah baris audit.

## 3. Cakupan event

### Autentikasi dan akses

| Action | Kapan | Data minimal |
| :--- | :--- | :--- |
| `AUTH_LOGIN_SUCCESS` | Login berhasil | actor, role, request id |
| `AUTH_LOGIN_FAILURE` | Login gagal | label akun/identifier tersamarkan, alasan umum |
| `AUTH_LOGOUT` | Logout | actor |
| `AUTH_PASSWORD_RESET_REQUESTED` | Permintaan reset | actor/identifier tersamarkan |
| `AUTH_PASSWORD_RESET_COMPLETED` | Reset selesai | actor |
| `USER_INVITED` | Undangan akun | actor, target |
| `ROLE_CHANGED` | Perubahan role | target, role lama/baru |
| `PERMISSION_CHANGED` | Perubahan permission role | role, permission |
| `SCOPE_CHANGED` | Perubahan scope | target, scope lama/baru |

### Data jemaat dan pelayanan

| Action | Kapan |
| :--- | :--- |
| `MEMBER_CREATED`, `MEMBER_UPDATED`, `MEMBER_STATUS_CHANGED` | Perubahan anggota |
| `MEMBER_NIK_VIEWED` | NIK ditampilkan; tanpa nilai NIK |
| `MEMBER_DELETED` | Soft delete/nonaktif |
| `FAMILY_CREATED`, `FAMILY_UPDATED`, `FAMILY_MEMBER_CHANGED` | Perubahan keluarga |
| `ORGANIZATION_PERIOD_PUBLISHED` | Periode organisasi dipublikasikan |
| `MINISTRY_MEMBERSHIP_CHANGED` | Anggota komisi berubah |
| `WORSHIP_SCHEDULE_PUBLISHED`, `WORSHIP_SCHEDULE_CANCELLED` | Jadwal ibadah |
| `EVENT_PUBLISHED`, `EVENT_CANCELLED` | Event |
| `ADMINISTRATION_ISSUED`, `ADMINISTRATION_REJECTED` | Dokumen administrasi |

### Keuangan, konten, dan operasional

| Action | Kapan |
| :--- | :--- |
| `FINANCE_TRANSACTION_SUBMITTED`, `VERIFIED`, `APPROVED`, `POSTED` | Perubahan status transaksi |
| `FINANCE_TRANSACTION_REVERSED` | Reversal |
| `FINANCE_PERIOD_CLOSED`, `FINANCE_PERIOD_REOPENED` | Periode |
| `FINANCE_TRANSFER_VERIFIED`, `FINANCE_TRANSFER_APPROVED` | Transfer |
| `CONTENT_PUBLISHED`, `CONTENT_ARCHIVED` | Konten |
| `DOCUMENT_CREATED`, `DOCUMENT_VERSION_ADDED`, `DOCUMENT_DOWNLOADED` | Dokumen |
| `CONTACT_MESSAGE_DELETED` | Hapus permanen pesan kontak |
| `BACKUP_STARTED`, `BACKUP_COMPLETED`, `BACKUP_FAILED`, `BACKUP_VERIFIED`, `BACKUP_DOWNLOADED`, `BACKUP_DELETED` | Backup |
| `RESTORE_REQUESTED`, `RESTORE_CONFIRMED`, `RESTORE_COMPLETED`, `RESTORE_FAILED` | Restore |
| `MAINTENANCE_STARTED`, `MAINTENANCE_ENDED` | Maintenance |
| `MONITORING_DETAIL_VIEWED`, `MONITORING_EXPORTED` | Akses monitoring |
| `AUDIT_LOG_EXPORTED` | Export audit |
| `REPORT_EXPORTED` | Export laporan |

Daftar action bersifat kode aplikasi; penambahan action wajib melalui review.

## 4. Functional requirements

### FR-AUD-001 — Audit Event Logging

**Aktor:** sistem · **Priority:** Must

**Alur utama:**

1. Application service memanggil `auditService.record(entry)`.
2. Service memvalidasi action, aktor, dan metadata.
3. Service menulis `audit_logs` dan `audit_log_changes` dalam transaksi yang sama bila perubahan data.
4. Untuk event autentikasi, penulisan dilakukan setelah hasil autentikasi diketahui.
5. Kegagalan penulisan dicatat ke monitoring; operasi yang sedang diaudit tidak otomatis dibatalkan kecuali transaksi data.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Bentuk | Append-only; tanpa update/delete |
| Aktor | User id + snapshot label + role; `SYSTEM` untuk proses |
| Waktu | `created_at` server UTC |
| Request | `request_id` dari request atau job id |
| Outcome | `SUCCESS`/`FAILURE` |
| Metadata | JSON maks 4 KB; disanitasi |
| Idempotensi | `request_id` + action + entity tidak wajib unik; event berulang sah |
| Transaksi | Perubahan data + audit dalam satu transaksi |
| Retry | Outbox/retry untuk event non-transaksional; maks 3 |
| Gagal tulis | `AUDIT_WRITE_FAILED` ke monitoring; jangan memblokir login? Login tetap dicatat best-effort |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Metadata > 4 KB | Dipotong dan `metadata_truncated=true` |
| Action tidak dikenal | 422 internal; tidak menulis |
| User dihapus | `actor_user_id` null; `actor_label` snapshot |
| Database down saat login | Login gagal? Auth tetap berjalan; audit masuk retry queue |
| Audit write gagal pada perubahan data | Transaksi rollback |
| Audit write gagal pada event sistem | Event tetap berjalan; error dimonitor |

**Acceptance criteria:** event tercatat; perubahan data + audit atomik; metadata disanitasi; gagal tulis terdeteksi; tidak ada update/delete.

---

### FR-AUD-002 — Authentication Logging

**Aktor:** sistem · **Priority:** Must

**Alur:** login sukses/gagal, logout, reset password, undangan akun dicatat.

**Aturan:**

| Event | Field | Larangan |
| :--- | :--- | :--- |
| Login sukses | actor, role, ip_hash, user_agent, request_id | Tidak ada password/token |
| Login gagal | identifier tersamarkan, alasan (`INVALID_CREDENTIALS`, `LOCKED`, `INACTIVE`) | Tidak membedakan email ada/tidak di respons |
| Logout | actor, session id hash | Tidak ada token |
| Reset | actor/identifier, metode | Tidak ada token reset |
| Undangan | actor, target, role | Tidak ada token undangan |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Login gagal berulang | Setiap percobaan dicatat; rate limit terpisah |
| Akun tidak ada | Dicatat sebagai `INVALID_CREDENTIALS` dengan identifier tersamarkan |
| SSO/gagal provider | `AUTH_LOGIN_FAILURE` alasan `PROVIDER_ERROR` |
| Logout semua perangkat | Satu event per sesi? Cukup satu event dengan jumlah sesi |

**Acceptance criteria:** sukses/gagal/logout tercatat; tidak ada kredensial; identifier tersamarkan; alasan stabil.

---

### FR-AUD-003 — Data Change Logging

**Aktor:** sistem · **Priority:** Must

**Alur:**

1. Service membandingkan nilai lama dan baru.
2. Hanya field yang berubah dicatat.
3. Field sensitif disamarkan.
4. `audit_logs` + baris `audit_log_changes` ditulis dalam transaksi yang sama.
5. Nilai baru tidak boleh memuat objek besar; gunakan ringkasan.

**Aturan perubahan:**

| Tipe field | Contoh | Nilai lama/baru |
| :--- | :--- | :--- |
| Teks biasa | nama, status | Disimpan |
| Sensitif | NIK, telepon, email, alamat | Disamarkan `***` atau hash |
| Rahasia | password, token | Tidak dicatat |
| Relasi | family_id, category_id | ID + label snapshot |
| Keuangan | nominal, status | Nominal + status |
| JSON besar | metadata | Ringkasan + hash |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tidak ada field berubah | Tidak menulis audit perubahan; update idempoten |
| Field sensitif | `is_sensitive=true`; nilai `***` |
| NIK dilihat | `MEMBER_NIK_VIEWED`; tanpa nilai |
| Bulk update | Satu audit per entitas; maks 100 entitas per request |
| Bulk > 100 | Ditolak 422 sebelum update |
| Field baru tidak dikenal | Disamarkan default bila nama mengandung `nik`, `phone`, `email`, `address`, `token`, `password` |

**Acceptance criteria:** hanya field berubah; sensitif disamarkan; atomik; bulk per entitas; tidak ada rahasia.

---

### FR-AUD-004 — Audit Log Integrity

**Aktor:** sistem · **Priority:** Must

**Aturan:**

- Tabel `audit_logs` dan `audit_log_changes` append-only.
- Trigger database menolak `UPDATE` dan `DELETE` untuk role aplikasi.
- Tidak ada endpoint update/delete.
- Retensi 5 tahun; partisi bulanan dilepas oleh role operasional, bukan aplikasi.
- Backup audit mengikuti backup database.
- Perubahan definisi action diaudit lewat review kode, bukan UI.
- `audit_log_accesses` juga append-only.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Percobaan update via SQL aplikasi | Trigger error; 500; monitoring |
| Percobaan delete via API | 405/404 |
| Partisi lama dilepas | Hanya setelah 5 tahun + persetujuan AG |
| Restore database | Audit restore dicatat setelah sistem hidup; celah didokumentasikan |
| Audit log rusak | Restore dari backup + catatan insiden |

**Acceptance criteria:** update/delete ditolak; tidak ada endpoint; partisi > 5 tahun; restore tercatat.

---

### FR-AUD-005 — Audit Log Access

**Aktor:** AG, KM · **Permission:** `audit_log.read` · **Priority:** Must

**Alur:**

1. Pelaku membuka daftar audit.
2. Filter aktor/action/modul/entitas/outcome/tanggal.
3. Sistem menampilkan tabel dan detail.
4. Setiap query daftar/detail membuat `audit_log_accesses` tipe `VIEW` dengan filter hash dan jumlah baris.
5. Detail menampilkan perubahan field; nilai sensitif tetap tersamar.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Rentang daftar | maks 1 tahun per query |
| Pagination | default 20, maks 100 |
| Pencarian | action, actor label, entity id; bukan isi perubahan |
| Detail | hanya baris yang cocok filter akses |
| Nilai sensitif | tetap `***` |
| Audit akses | tidak membuat audit log baru untuk setiap baris |
| Export | membuat `audit_log_accesses` `EXPORT` + audit `AUDIT_LOG_EXPORTED` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Rentang > 1 tahun | 422 `AUDIT_RANGE_INVALID` |
| Filter kosong | Default 7 hari terakhir |
| Tidak ada hasil | 200 kosong; akses tetap dicatat? Tidak; akses hanya bila ada hasil |
| KM membuka detail | Diizinkan |
| Nilai sensitif diminta | Tetap tersamar; tidak ada endpoint reveal |
| Akses langsung tanpa permission | 403 |

**Acceptance criteria:** filter bekerja; akses tercatat; sensitif tersamar; rentang dibatasi; export tercatat.

---

### FR-AUD-006 — Audit Log Export

**Aktor:** AG · **Permission:** `audit_log.export` · **Priority:** Must

**Alur:**

1. AG memilih filter dan format CSV/XLSX.
2. Sistem menghitung baris; bila > 10.000 → 422.
3. File dibuat streaming; header: waktu, aktor, role, action, modul, entitas, outcome, deskripsi.
4. Export dicatat di `audit_log_accesses` dan `audit_logs`.
5. File diunduh langsung; tidak disimpan permanen.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Format | `CSV`, `XLSX` |
| Baris maks | 10.000 |
| Rentang | maks 1 tahun |
| Kolom perubahan | Tidak disertakan pada export daftar |
| Nilai sensitif | Tidak ada |
| Formula injection | Prefix `'` untuk sel berbahaya |
| Nama file | `audit-log-YYYYMMDD-HHmm.csv` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| > 10.000 | 422 `AUDIT_EXPORT_TOO_LARGE`; persempit filter |
| Format PDF | 422 |
| Export gagal | 500; tidak membuat akses sukses |
| Dua export bersamaan | Diizinkan; rate limit |
| Filter memuat injection | Tetap teks; di-escape |

**Acceptance criteria:** CSV/XLSX valid; maks 10.000; audit akses; tanpa sensitif; formula aman.

---

### FR-AUD-007 — Export Audit

**Aktor:** AG · **Priority:** Must

**Aturan:**

- Setiap export audit menulis `AUDIT_LOG_EXPORTED` dengan aktor, filter hash, jumlah baris, format.
- Setiap akses daftar/detail menulis `audit_log_accesses`.
- Riwayat akses dapat dilihat AG/KM di `/cms/audit-logs/access`.
- Akses terhadap riwayat akses juga dicatat? Tidak, untuk menghindari rekursi; hanya query agregat.
- Audit log tidak menyimpan isi file export.
- Kegagalan export dicatat sebagai `AUDIT_LOG_EXPORT_FAILED`.

**Acceptance criteria:** export tercatat; riwayat akses tampil; tidak ada isi file; kegagalan tercatat.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `AUDIT_LOG_NOT_FOUND` | 404 | Audit log tidak ditemukan. |
| `AUDIT_RANGE_INVALID` | 422 | Rentang audit maksimal satu tahun. |
| `AUDIT_FILTER_INVALID` | 422 | Filter audit tidak valid. |
| `AUDIT_EXPORT_TOO_LARGE` | 422 | Export audit melebihi 10.000 baris. Persempit filter. |
| `AUDIT_FORMAT_INVALID` | 422 | Format export audit tidak valid. |
| `AUDIT_LOG_IMMUTABLE` | 409 | Audit log tidak dapat diubah atau dihapus. |
| `AUDIT_ACCESS_DENIED` | 403 | Anda tidak memiliki akses ke audit log. |
| `AUDIT_WRITE_FAILED` | 500 | Audit log gagal disimpan. |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-AUD-001 | FR-AUD-001 | `audit_logs`, `audit_log_changes` | internal |
| FR-AUD-002 | FR-AUD-002 | `audit_logs` | internal |
| FR-AUD-003 | FR-AUD-003 | `audit_log_changes` | internal |
| FR-AUD-004 | FR-AUD-004 | trigger append-only | — |
| FR-AUD-005 | FR-AUD-005 | `audit_log_accesses` | `GET /audit-logs` |
| FR-AUD-006 | FR-AUD-006 | `audit_log_accesses` | `GET /audit-logs/export` |
| FR-AUD-007 | FR-AUD-007 | `audit_log_accesses`, `audit_logs` | `GET /audit-logs/accesses` |
