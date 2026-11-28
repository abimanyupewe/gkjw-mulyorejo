# Backup — Requirement

Backup database/media/dokumen, enkripsi, verifikasi, histori, unduhan, restore dengan maintenance mode, dan perlindungan retensi.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/backup` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Backup menyimpan salinan database, media, dan dokumen ke dua lokasi berbeda. Setiap backup dienkripsi AES-256-GCM, memiliki checksum SHA-256, dan diverifikasi sebelum dihitung sebagai salinan valid. Restore membutuhkan konfirmasi, persetujuan operator kedua, maintenance mode, validasi integritas, dan histori.

Batas domain:

- Backup database produksi dijalankan manual oleh SA; backup media/dokumen otomatis mingguan.
- Backup bukan arsip data aktif; retensi mengikuti ADR-013.
- Kunci enkripsi berada di secret manager, terpisah dari file.
- Minimal dua salinan valid di lokasi/provider berbeda.
- Restore tidak menimpa produksi tanpa maintenance mode.
- Retensi: harian 14 hari, mingguan 8 minggu, bulanan 12 bulan.
- Uji restore minimal sebelum launch dan setiap 6 bulan (ADR-004).
- Semua aksi backup/restore dicatat audit.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat histori backup | `backup.read` | SA |
| Menjalankan backup manual | `backup.create` | SA |
| Mengunduh backup | `backup.download` | SA |
| Restore | `backup.restore` | SA |
| Menghapus backup | `backup.delete` | SA |

`backup.delete` adalah permission baru; hanya SA. Restore membutuhkan dua akun SA berbeda: pemohon dan penyetuju.

## 3. Jenis dan jadwal

| Jenis | Isi | Pemicu | Retensi |
| :--- | :--- | :--- | :--- |
| `DATABASE` | PostgreSQL logical dump | Manual SA | Harian 14 hari; bulanan 12 bulan |
| `MEDIA` | Bucket media publik | Otomatis mingguan | Mingguan 8 minggu; bulanan 12 bulan |
| `DOCUMENT` | Bucket dokumen publik/privat | Otomatis mingguan | Mingguan 8 minggu; bulanan 12 bulan |

Setiap backup menghasilkan dua salinan:

| Salinan | Lokasi | Contoh |
| :--- | :--- | :--- |
| Primer | Provider utama | Neon snapshot / Cloudinary export |
| Sekunder | Arsip objek terpisah | S3-compatible archive |

Kedua salinan memakai kunci enkripsi dan checksum sendiri.

## 4. Functional requirements

### FR-BCK-001 — Manual Database Backup

**Aktor:** SA · **Permission:** `backup.create` · **Priority:** Must

**Alur utama:**

1. SA membuka Backup dan memilih \"Backup Database\".\n2. SA mengisi alasan dan mengonfirmasi teks `BACKUP`.\n3. Sistem membuat `backup_records` status `PENDING`.\n4. Worker menjalankan `pg_dump` (logical) atau snapshot provider, mengenkripsi, mengunggah ke dua lokasi.\n5. Worker menghitung checksum, memverifikasi baca, dan mengubah status `COMPLETED` → `VERIFIED`.\n6. SA melihat histori dan dapat mengunduh file terenkripsi.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Konkurensi | Satu backup database berjalan pada satu waktu |
| Ukuran | Maks 10 GB per file |
| Enkripsi | AES-256-GCM; kunci dari secret manager |
| Checksum | SHA-256 sebelum enkripsi dan setelah dekripsi uji |
| Lokasi | Dua lokasi berbeda |
| Nama file | `backup/{type}/{yyyy}/{mm}/{backupNumber}.enc` |
| Verifikasi | Uji baca 1 MB pertama + checksum penuh |
| Status | `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `VERIFIED`, `EXPIRED` |
| Audit | `BACKUP_STARTED`, `BACKUP_COMPLETED`, `BACKUP_FAILED` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Backup lain berjalan | 409 `BACKUP_STILL_RUNNING` |
| Provider dump gagal | `FAILED` + error; notifikasi wajib |
| Upload salinan kedua gagal | `COMPLETED` dengan satu salinan; tidak `VERIFIED`; alert |
| Checksum mismatch | `FAILED` `BACKUP_CORRUPT` |
| Enkripsi gagal | `FAILED`; file sementara dihapus |
| Konfirmasi salah | 422 `RESTORE_CONFIRMATION_INVALID`? gunakan `BACKUP_CONFIRMATION_INVALID` |
| Waktu > 4 jam | `FAILED` timeout |

**Acceptance criteria:** backup manual berjalan; dua salinan; checksum; notifikasi gagal; hanya SA; audit.

---

### FR-BCK-002 — Backup Encryption

**Aktor:** sistem · **Priority:** Must

**Aturan:**

- AES-256-GCM untuk file saat disimpan dan transit.
- Kunci 32 byte dari secret manager, bukan database.
- Setiap file memakai nonce unik; nonce disimpan di header file, bukan database.
- Checksum SHA-256 dihitung sebelum enkripsi.
- Kunci tidak pernah muncul di log, error, atau audit.
- Rotasi kunci minimal tahunan; file lama tetap dapat didekripsi dengan key version.
- `key_version` disimpan di metadata backup.
- Uji dekripsi dilakukan saat verifikasi.
- Escrow kunci didokumentasikan di runbook; tidak di aplikasi.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Key tidak tersedia | Backup `FAILED`; restore diblokir |
| Key version tidak dikenal | Restore `FAILED` `BACKUP_KEY_UNAVAILABLE` |
| Nonce duplikat | Proses berhenti; alert |
| Checksum mismatch | `BACKUP_CORRUPT` |

**Acceptance criteria:** file terenkripsi; key terpisah; checksum; rotasi; tidak ada key di log.

---

### FR-BCK-003 — Backup History

**Aktor:** SA · **Permission:** `backup.read` · **Priority:** Must

**Alur:** SA melihat daftar backup dengan filter jenis/status/tanggal, ukuran, lokasi, checksum, verifikasi, kedaluwarsa, dan tautan unduh.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Urutan | `created_at DESC` |
| Pagination | 20, maks 100 |
| Filter | type, status, retention, date |
| Detail | Dua salinan, checksum, key version, error |
| Checksum | Ditampilkan 12 karakter + salin |
| Retensi | Histori metadata 2 tahun setelah `EXPIRED` |
| Hapus | Tidak ada hapus metadata; hanya file |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Backup gagal | Tampil dengan error |
| Salinan hilang | Status `COMPLETED` + alert; tidak valid |
| File kedaluwarsa | Status `EXPIRED`; unduh 410 |
| Tidak ada backup | Empty state |

**Acceptance criteria:** histori lengkap; filter; checksum; status; file kedaluwarsa.

---

### FR-BCK-004 — Backup Download

**Aktor:** SA · **Permission:** `backup.download` · **Priority:** Must

**Alur:** SA memilih backup `VERIFIED`/`COMPLETED`, mengonfirmasi, lalu menerima signed URL 15 menit untuk file terenkripsi.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Status | Hanya `COMPLETED`/`VERIFIED` |
| URL | Signed 15 menit; satu kali pakai |
| File | Terenkripsi; bukan plaintext |
| Nama | `BKP-20261128-001.enc` |
| Audit | `BACKUP_DOWNLOADED` |
| Rate | 5/jam per akun |
| Lokasi | Pilih primer/sekunder; default primer |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| File `EXPIRED` | 410 `BACKUP_DOWNLOAD_EXPIRED` |
| Salinan tidak ada | Coba salinan lain; bila tidak ada 404 |
| Checksum mismatch | 409 `BACKUP_CORRUPT` |
| URL kedaluwarsa | 410 |
| Backup `FAILED` | 409 `BACKUP_NOT_VERIFIED` |

**Acceptance criteria:** signed URL; file terenkripsi; audit; expired; dua lokasi.

---

### FR-BCK-005 — Restore

**Aktor:** SA · **Permission:** `backup.restore` · **Priority:** Must

**Alur utama:**

1. SA memilih backup `VERIFIED`.
2. Mengisi alasan, target (`STAGING`/`PRODUCTION`), konfirmasi teks `PULIHKAN`.
3. Sistem membuat `restore_records` status `REQUESTED`.
4. SA kedua menyetujui; status `CONFIRMED`.
5. Sistem mengaktifkan maintenance mode; status `MAINTENANCE`.
6. Worker menjalankan restore (provider/runbook); status `RESTORING`.
7. Validasi integritas + smoke test; status `VALIDATING`.
8. Sukses → `COMPLETED`; maintenance berakhir; notifikasi.
9. Gagal → `FAILED`; maintenance tetap sampai operator memutuskan; notifikasi.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Backup | Harus `VERIFIED`; dua salinan valid |
| Konfirmasi | Teks `PULIHKAN` |
| Persetujuan | SA berbeda; tidak boleh self-approve |
| Maintenance | Wajib untuk target `PRODUCTION` |
| Snapshot pra-restore | Backup database baru sebelum restore produksi |
| Integritas | Checksum + jumlah tabel + smoke test |
| RTO | ≤ 4 jam database; ≤ 8 jam layanan penuh |
| Audit | `RESTORE_REQUESTED`, `RESTORE_CONFIRMED`, `RESTORE_COMPLETED`, `RESTORE_FAILED` |
| Notifikasi | Wajib ke SA + AG |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Backup tidak valid | 409 `RESTORE_BACKUP_INVALID` |
| Self-approve | 409 `RESTORE_SAME_APPROVER` |
| Tidak ada SA kedua | 409 `RESTORE_SECOND_APPROVER_REQUIRED` |
| Maintenance aktif | 409 `MAINTENANCE_ACTIVE` |
| Restore gagal | `FAILED`; maintenance tetap; runbook |
| Checksum gagal | `FAILED` `RESTORE_INTEGRITY_FAILED` |
| Target staging | Maintenance tidak wajib |
| Dua restore | 409 `RESTORE_ALREADY_ACTIVE` |
| Dibatalkan sebelum mulai | `CANCELLED` |

**Acceptance criteria:** dua approver; maintenance; integritas; histori; notifikasi; RTO tercatat.

---

### FR-BCK-006 — Media & Document Backup

**Aktor:** sistem · **Priority:** Must

**Alur:** Job mingguan menyalin bucket media dan dokumen ke arsip, mengenkripsi, menghitung checksum, dan menyimpan dua salinan.

**Aturan:**

| Hal | Aturan |
| :--- | :--- |
| Jadwal | Mingguan, Minggu 02.00 WIB |
| Media | Bucket publik media |
| Dokumen | Bucket publik + privat |
| Incremental | MVP full copy; file tidak berubah sejak backup terakhir boleh dilewati |
| Retensi | 8 minggu + bulanan 12 bulan |
| Verifikasi | Checksum per file + manifest |
| Manifest | Daftar path, ukuran, checksum |
| Gagal sebagian | `COMPLETED` dengan `partial=true`? Tidak; `FAILED` bila file wajib gagal |
| Notifikasi | Gagal → wajib |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| File dihapus saat backup | Dilewati; dicatat |
| Bucket tidak tersedia | `FAILED` |
| Manifest mismatch | `FAILED` `BACKUP_CORRUPT` |
| Backup > 6 jam | `FAILED` timeout |
| File > 10 GB | Ditolak; alert |

**Acceptance criteria:** media+dokumen; dua salinan; manifest; mingguan; notifikasi.

---

### FR-BCK-007 — Backup Failure Notification

**Aktor:** sistem · **Priority:** Must

**Aturan:**

- Backup/restore gagal memanggil notifikasi wajib `BACKUP_FAILED`/`RESTORE_FAILED`.
- Penerima SA + AG; in-app + email.
- Dedupe per siklus backup/restore, bukan per retry.
- Isi: jenis, waktu, error code, tautan histori; tanpa path/kunci.
- Kegagalan notifikasi tidak menggagalkan backup.
- Notifikasi tidak dapat dimatikan (ADR-014).

**Acceptance criteria:** gagal memicu notifikasi; satu per siklus; tanpa rahasia; tidak dapat dimatikan.

---

### FR-BCK-008 — Retention Safeguard

**Aktor:** SA/sistem · **Priority:** Must

**Aturan:**

| Aturan | Detail |
| :--- | :--- |
| Minimal salinan | Tidak boleh menghapus backup bila menyisakan < 2 salinan valid total |
| Salinan valid | Kedua checksum terverifikasi dan file ada |
| Bulanan | Backup bulanan tidak dihapus sampai ada bulanan lebih baru `VERIFIED` |
| Retensi | Harian 14 hari, mingguan 8 minggu, bulanan 12 bulan |
| Manual delete | Butuh `backup.delete` + konfirmasi `HAPUS` |
| Guard | Hitung ulang setelah delete |
| Metadata | Tetap disimpan 2 tahun setelah expired |
| Audit | `BACKUP_DELETED`, `BACKUP_DELETE_BLOCKED` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Hapus menyisakan 1 salinan | 409 `BACKUP_DELETE_LAST_VALID` |
| Hapus bulanan terakhir | 409 `BACKUP_DELETE_MONTHLY_GUARD` |
| Backup sedang berjalan | 409 `BACKUP_STILL_RUNNING` |
| File sudah hilang | Tandai `EXPIRED`; metadata tetap |
| Retensi otomatis | Job mengikuti guard yang sama |

**Acceptance criteria:** guard menolak; bulanan aman; manual delete; audit; job menghormati guard.

## 5. Maintenance mode

| Hal | Aturan |
| :--- | :--- |
| Aktivasi | Hanya lewat restore atau SA |
| Efek | Website publik + CMS menampilkan halaman maintenance; API 503 |
| Pengecualian | `/api/v1/health`, halaman maintenance, aset statis |
| Durasi | `expected_end_at`; tidak auto-off tanpa validasi |
| End | Manual setelah smoke test |
| Audit | `MAINTENANCE_STARTED`, `MAINTENANCE_ENDED` |
| Akses | SA tetap dapat login? Tidak; gunakan bypass token runbook |

## 6. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `BACKUP_NOT_FOUND` | 404 | Backup tidak ditemukan. |
| `BACKUP_NOT_VERIFIED` | 409 | Backup belum terverifikasi. |
| `BACKUP_CORRUPT` | 409 | Checksum backup tidak cocok. |
| `BACKUP_STILL_RUNNING` | 409 | Backup lain sedang berjalan. |
| `BACKUP_CONFIRMATION_INVALID` | 422 | Konfirmasi backup tidak valid. |
| `BACKUP_KEY_UNAVAILABLE` | 500 | Kunci enkripsi backup tidak tersedia. |
| `BACKUP_DOWNLOAD_EXPIRED` | 410 | File backup sudah kedaluwarsa. |
| `BACKUP_DELETE_LAST_VALID` | 409 | Backup tidak dapat dihapus karena menyisakan kurang dari dua salinan valid. |
| `BACKUP_DELETE_MONTHLY_GUARD` | 409 | Backup bulanan terakhir tidak dapat dihapus. |
| `BACKUP_PROVIDER_ERROR` | 502 | Penyedia backup gagal. |
| `RESTORE_NOT_FOUND` | 404 | Restore tidak ditemukan. |
| `RESTORE_CONFIRMATION_INVALID` | 422 | Konfirmasi restore tidak valid. |
| `RESTORE_BACKUP_INVALID` | 409 | Backup tidak valid untuk restore. |
| `RESTORE_SAME_APPROVER` | 409 | Restore harus disetujui akun lain. |
| `RESTORE_SECOND_APPROVER_REQUIRED` | 409 | Restore membutuhkan persetujuan SA kedua. |
| `RESTORE_ALREADY_ACTIVE` | 409 | Restore lain sedang berjalan. |
| `RESTORE_INTEGRITY_FAILED` | 422 | Validasi integritas restore gagal. |
| `MAINTENANCE_ACTIVE` | 409 | Maintenance mode sedang aktif. |
| `MAINTENANCE_FAILED` | 500 | Maintenance mode gagal diaktifkan. |
| `BACKUP_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |

## 7. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-BCK-001 | FR-BCK-001 | `backup_records` | `POST /backup/manual` |
| FR-BCK-002 | FR-BCK-002 | `backup_records` | worker |
| FR-BCK-003 | FR-BCK-003 | `backup_records` | `GET /backup` |
| FR-BCK-004 | FR-BCK-004 | `backup_records` | `POST /backup/:id/download` |
| FR-BCK-005 | FR-BCK-005 | `restore_records`, `maintenance_windows` | `/restores` |
| FR-BCK-006 | FR-BCK-006 | `backup_records` | job |
| FR-BCK-007 | FR-BCK-007 | `backup_records` | notifikasi |
| FR-BCK-008 | FR-BCK-008 | `backup_records` | `DELETE /backup/:id` |
