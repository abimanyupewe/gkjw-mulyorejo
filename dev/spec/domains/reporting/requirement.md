# Reporting — Requirement

Pembuatan laporan operasional dan keuangan, filter, preview, export PDF/XLSX/CSV, laporan terjadwal, dan riwayat file.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/reporting` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Reporting menyediakan laporan read-only dari data domain lain. Reporting tidak menduplikasi data sumber dan tidak memiliki tabel data jemaat/keuangan. Laporan on-demand dihitung dari query; laporan terjadwal disimpan sebagai `report_runs` dan file privat.

Batas domain:

- Laporan tidak dapat mengubah data sumber.
- Laporan keuangan hanya memakai jurnal `POSTED`; transfer tidak dihitung sebagai pendapatan/beban.
- Laporan anggota tidak memuat NIK.
- File laporan privat; tidak ada email pada MVP.
- Export maksimal 50.000 baris dan 30 detik (NFR-PERF-07).
- Retensi file laporan 90 hari; metadata run 12 bulan.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat katalog dan preview | `reporting.read` + permission domain | AG, PDT, KM, WKM, SEKR, BU, BK, DIA, PDK |
| Export laporan | `reporting.export` + permission domain | AG, PDT, KM, SEKR, BU, BK |
| Membuat/mengubah jadwal | `reporting.schedule` | AG, BU |
| Mengunduh hasil | `reporting.export` | AG, PDT, KM, SEKR, BU, BK |
| Menjalankan jadwal sekarang | `reporting.schedule` | AG, BU |

Permission domain yang wajib menyertai:

| Report type | Permission domain |
| :--- | :--- |
| `MEMBERS` | `members.read` |
| `FAMILIES` | `families.read` |
| `MINISTRIES` | `ministries.read` |
| `WORSHIP_ATTENDANCE` | `worship.read` |
| `EVENTS` | `events.read` |
| `ADMINISTRATION` | `administration.read` |
| `FINANCE_SUMMARY` | `finance.read` |
| `FINANCE_TRANSACTIONS` | `finance.read` |
| `FINANCE_TRANSFERS` | `finance.read` |

Data scope (`all`/`commission`/`own`) mempersempit query. `commission` tanpa `user_scopes` berarti akses nol.

## 3. Katalog laporan

| Kode | Nama | Sumber | Filter utama | Format |
| :--- | :--- | :--- | :--- | :--- |
| `MEMBERS` | Daftar Anggota | members | kategori, status, tanggal bergabung | PDF, XLSX, CSV |
| `FAMILIES` | Daftar Keluarga | families | status, kategori, tanggal | PDF, XLSX, CSV |
| `MINISTRIES` | Keanggotaan Komisi | ministries | komisi, periode, status | PDF, XLSX, CSV |
| `WORSHIP_ATTENDANCE` | Rekap Ibadah | worship | tanggal, kategori, status | PDF, XLSX, CSV |
| `EVENTS` | Rekap Event | events | tanggal, kategori, status | PDF, XLSX, CSV |
| `ADMINISTRATION` | Rekap Administrasi | administration | tanggal, jenis, status | PDF, XLSX, CSV |
| `FINANCE_SUMMARY` | Ringkasan Keuangan | finance | periode, akun, kategori | PDF, XLSX, CSV |
| `FINANCE_TRANSACTIONS` | Transaksi Keuangan | finance | tanggal, akun, kategori, jenis | PDF, XLSX, CSV |
| `FINANCE_TRANSFERS` | Transfer Keuangan | finance | tanggal, akun asal/tujuan | PDF, XLSX, CSV |

## 4. Functional requirements

### FR-REP-001 — Report Generation

**Aktor:** pengguna CMS · **Permission:** `reporting.read` + domain · **Priority:** Must

**Alur utama:**

1. Pengguna membuka `/cms/reports`.
2. Memilih kartu laporan.
3. Mengisi filter.
4. Sistem menampilkan preview maksimal 50 baris.
5. Pengguna memilih format dan menekan "Export".
6. Sistem membuat `report_runs` status `QUEUED`, worker menghasilkan file, lalu `COMPLETED`.
7. Pengguna mengunduh file dari riwayat.

**Aturan preview:**

| Hal | Aturan |
| :--- | :--- |
| Baris preview | maks 50 |
| Waktu | p95 ≤ 2 detik |
| Kolom | subset kolom penting |
| Export | seluruh baris sesuai filter |
| Cache | tidak ada cache lintas pengguna |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Filter kosong | Default 30 hari terakhir untuk laporan bertanggal |
| Rentang > 5 tahun | 422 `REPORT_RANGE_TOO_LARGE` |
| Baris > 50.000 | 422 `REPORT_TOO_LARGE` sebelum file dibuat |
| Timeout 30 detik | `FAILED` `REPORT_TIMEOUT` |
| Permission domain tidak ada | 403 `REPORT_TYPE_FORBIDDEN` |
| Report type tidak dikenal | 422 `REPORT_TYPE_INVALID` |
| Data kosong | Preview kosong; export tetap menghasilkan file header |
| Worker gagal | `FAILED` + error; dapat dijalankan ulang |

**Aturan bisnis:** laporan memakai waktu `Asia/Jakarta`. PDF memuat nama gereja, judul, filter aktif, waktu cetak, dan nomor halaman. XLSX memakai satu sheet data + sheet filter. CSV UTF-8 dengan header. Semua nilai teks di-escape; tidak ada formula injection: sel yang diawali `=`, `+`, `-`, `@` diberi prefix `'`.

**Audit:** `REPORT_EXPORT_REQUESTED`, `REPORT_EXPORT_COMPLETED`, `REPORT_EXPORT_FAILED`.

**Acceptance criteria:**

- Given filter valid, Then preview ≤ 50 baris.
- Given export, Then run dibuat dan file dapat diunduh.
- Given 50.001 baris, Then 422.
- Given report type tanpa permission, Then 403.
- Given data kosong, Then file header tetap valid.
- Given sel `=cmd`, Then tidak dieksekusi Excel.

---

### FR-REP-002 — Report Filtering

**Aktor:** pengguna CMS · **Permission:** `reporting.read` · **Priority:** Must

**Filter per laporan:**

| Report | Filter | Aturan |
| :--- | :--- | :--- |
| `MEMBERS` | `categoryId`, `status`, `joinedFrom`, `joinedTo` | tanggal valid; status enum |
| `FAMILIES` | `status`, `categoryId`, `createdFrom`, `createdTo` | tanggal valid |
| `MINISTRIES` | `ministryId`, `periodId`, `status` | komisi/periode ada |
| `WORSHIP_ATTENDANCE` | `dateFrom`, `dateTo`, `categoryId`, `status` | maks 1 tahun |
| `EVENTS` | `dateFrom`, `dateTo`, `category`, `status` | maks 1 tahun |
| `ADMINISTRATION` | `dateFrom`, `dateTo`, `typeId`, `status` | maks 1 tahun |
| `FINANCE_SUMMARY` | `periodFrom`, `periodTo`, `accountId`, `categoryId` | periode `YYYY-MM` |
| `FINANCE_TRANSACTIONS` | `dateFrom`, `dateTo`, `accountId`, `categoryId`, `type` | maks 1 tahun |
| `FINANCE_TRANSFERS` | `dateFrom`, `dateTo`, `fromAccountId`, `toAccountId` | maks 1 tahun |

**Aturan:**

- Semua filter opsional kecuali rentang tanggal untuk tipe tertentu.
- Tanggal inklusif; `dateTo` diubah ke akhir hari.
- Filter yang tidak relevan ditolak 422, bukan diabaikan.
- Filter disimpan sebagai snapshot pada `report_runs.filters`.
- Nilai filter ditampilkan di header laporan.
- Filter tidak boleh memuat NIK atau data sensitif.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| `dateFrom` > `dateTo` | 422 `REPORT_DATE_RANGE_INVALID` |
| Rentang > 1 tahun untuk rekap | 422 `REPORT_RANGE_TOO_LARGE` |
| `period` bukan `YYYY-MM` | 422 `REPORT_PERIOD_INVALID` |
| Filter komisi di luar scope | 403/empty |
| Filter status tidak dikenal | 422 |

**Acceptance criteria:** filter valid mempersempit hasil; filter salah 422; filter tampil di header; filter tersimpan di run.

---

### FR-REP-003 — Report Export

**Aktor:** pengguna CMS · **Permission:** `reporting.export` · **Priority:** Must

**Format:**

| Format | Aturan |
| :--- | :--- |
| `PDF` | A4, header gereja, filter, nomor halaman; maks 50.000 baris |
| `XLSX` | Satu sheet data; header tebal; freeze row; kolom auto-width |
| `CSV` | UTF-8, delimiter koma, header; escape kutip |

**Alur:**

1. Export membuat `report_runs` `QUEUED`.
2. Worker mengubah `RUNNING`, membangun file di storage privat.
3. Sukses → `COMPLETED`, `fileKey`, `fileSize`, `rowCount`, `expiresAt`.
4. Gagal → `FAILED`, `errorCode`, `errorMessage`.
5. File tersedia 90 hari; download memakai signed URL 15 menit.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| File > 20 MB | 422 `REPORT_FILE_TOO_LARGE` |
| Format tidak didukung | 422 `REPORT_FORMAT_INVALID` |
| Download setelah 90 hari | 410 `REPORT_FILE_EXPIRED` |
| Dua export paralel | Dua run terpisah |
| Worker crash | `RUNNING` lebih 10 menit → `FAILED` oleh job pemulihan |
| Format PDF gagal render | `FAILED`; XLSX/CSV tetap bisa dicoba |

**Audit:** `REPORT_EXPORTED` (report type, format, row count, filter hash; tanpa isi).

**Acceptance criteria:**

- Given PDF, Then file valid dan berheader.
- Given XLSX, Then dapat dibuka dan filter terlihat.
- Given CSV, Then UTF-8 dan escape benar.
- Given 50.001 baris, Then 422.
- Given file kedaluwarsa, Then 410.
- Given formula injection, Then prefix `'`.

---

### FR-REP-004 — Report Access

**Aktor:** pengguna CMS · **Priority:** Must

**Aturan akses:**

| Hal | Aturan |
| :--- | :--- |
| Katalog | Hanya report type yang permission domain-nya dimiliki |
| Preview | `reporting.read` + domain read |
| Export | `reporting.export` + domain read |
| Download | Hanya pembuat run atau role dengan `reporting.export` dan domain yang sama |
| Scope | Filter `commission`/`own` diterapkan ke query |
| File | Bucket privat; signed URL 15 menit |
| NIK | Tidak pernah disertakan pada laporan anggota |
| Finance | Hanya jurnal `POSTED` |
| Audit | Setiap export dan download dicatat |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| User lain mengunduh run | 403 `REPORT_ACCESS_DENIED` |
| Run milik user nonaktif | Tetap dapat diunduh AG |
| Scope commission tanpa assignment | Hasil kosong, bukan semua |
| Permission domain dicabut | 403 pada akses berikutnya |
| Signed URL kedaluwarsa | 410 |

**Acceptance criteria:** katalog terfilter; preview/export butuh permission; NIK tidak ada; finance posted only; file privat; audit tercatat.

---

### FR-REP-005 — Scheduled Report

**Aktor:** AG, BU · **Permission:** `reporting.schedule` · **Priority:** Must

**Alur utama:**

1. Pelaku membuat jadwal: nama, report type, filter, format, frekuensi.
2. Sistem menghitung `nextRunAt`.
3. Job setiap 5 menit membuat `report_runs` untuk jadwal yang jatuh tempo.
4. Hasil tersimpan di CMS; tidak dikirim via email.
5. Riwayat run dapat dilihat dan diunduh.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `name` | 3–100 | `Nama laporan wajib diisi (3–100 karakter).` |
| `reportType` | katalog | `Jenis laporan tidak valid.` |
| `format` | PDF/XLSX/CSV | `Format laporan tidak valid.` |
| `frequency` | `DAILY`/`WEEKLY`/`MONTHLY` | `Frekuensi tidak valid.` |
| `dayOfWeek` | 0–6 untuk weekly | `Hari tidak valid.` |
| `dayOfMonth` | 1–28 untuk monthly | `Tanggal harus 1–28.` |
| `timeOfDay` | `HH:mm` | `Waktu tidak valid.` |
| `filters` | schema report type | `Filter laporan tidak valid.` |
| Maks jadwal | 20 per akun | `Maksimal 20 jadwal per akun.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Dua jadwal sama | Diizinkan; run terpisah |
| `nextRunAt` lewat | Job menjalankan sekali, lalu hitung berikutnya |
| Run jadwal gagal | `FAILED`; jadwal tetap aktif |
| Run > 50.000 | `FAILED` `REPORT_TOO_LARGE` |
| Jadwal dinonaktifkan | Tidak ada run baru; riwayat tetap |
| Timezone | Selalu `Asia/Jakarta` |
| Email | Tidak ada pengiriman email pada MVP |

**Audit:** `REPORT_SCHEDULE_CREATED`, `REPORT_SCHEDULE_UPDATED`, `REPORT_SCHEDULE_DISABLED`, `REPORT_SCHEDULE_RUN`.

**Acceptance criteria:** jadwal membuat run; run tersimpan; tidak ada email; riwayat tampil; maks 20; timezone benar.

---

### FR-REP-006 — Financial Report

**Aktor:** BU, BK, AG · **Permission:** `reporting.read` + `finance.read` · **Priority:** Must

**Aturan:**

- Hanya jurnal dengan transaksi `POSTED`.
- Transfer tidak dihitung sebagai pendapatan atau beban; transfer ditampilkan terpisah.
- Ringkasan memuat saldo awal, pendapatan, beban, saldo akhir per akun/periode.
- Transaksi menampilkan tanggal, nomor, akun, kategori, deskripsi, debit, kredit.
- Tidak ada kolom saldo editable.
- Laporan periode `CLOSED` tetap dapat dibuat dari data posted.
- Filter periode wajib `YYYY-MM`; rentang maks 24 bulan.
- Angka memakai format `Rp` dan pemisah ribuan Indonesia.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Periode belum ada jurnal posted | Saldo 0; bukan error |
| Akun tanpa transaksi | Tetap tampil bila diminta |
| Transfer masuk | Ditampilkan di bagian transfer, bukan pendapatan |
| Data > 50.000 baris | 422 |
| Format PDF | Ringkasan + tabel; halaman cukup |

**Acceptance criteria:** hanya posted; transfer terpisah; saldo benar; filter periode; angka Indonesia; 422 jika terlalu besar.

---

### FR-REP-007 — Member Report

**Aktor:** AG, SEKR, PDT, KM · **Permission:** `reporting.read` + `members.read` · **Priority:** Must

**Aturan:**

- Kolom: nomor anggota, nama, kategori, status, tanggal lahir (opsional), tanggal bergabung, keluarga, komisi.
- NIK tidak pernah disertakan.
- Alamat/telepon hanya bila `includeContact=true` dan pemilik permission `members.read`; default false.
- Anggota `DECEASED` disertakan bila filter status memilih; default aktif.
- Data scope diterapkan.
- Export mengikuti aturan yang sama.
- Tidak ada foto.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| `includeContact=true` tanpa izin | 403 |
| Filter kategori kosong | Semua kategori |
| Anggota tanpa keluarga | Kolom keluarga kosong |
| NIK diminta lewat filter | 422 `REPORT_FIELD_NOT_ALLOWED` |

**Acceptance criteria:** NIK tidak ada; kontak default tidak ada; deceased sesuai filter; scope; export sama.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `REPORT_TYPE_INVALID` | 422 | Jenis laporan tidak valid. |
| `REPORT_TYPE_FORBIDDEN` | 403 | Anda tidak memiliki akses ke laporan ini. |
| `REPORT_DATE_RANGE_INVALID` | 422 | Rentang tanggal tidak valid. |
| `REPORT_RANGE_TOO_LARGE` | 422 | Rentang laporan terlalu besar. |
| `REPORT_PERIOD_INVALID` | 422 | Periode harus berformat YYYY-MM. |
| `REPORT_FILTER_INVALID` | 422 | Filter laporan tidak valid. |
| `REPORT_FORMAT_INVALID` | 422 | Format laporan tidak valid. |
| `REPORT_TOO_LARGE` | 422 | Laporan melebihi 50.000 baris. |
| `REPORT_FILE_TOO_LARGE` | 422 | File laporan melebihi 20 MB. |
| `REPORT_TIMEOUT` | 422 | Laporan melebihi batas waktu 30 detik. |
| `REPORT_NOT_FOUND` | 404 | Laporan tidak ditemukan. |
| `REPORT_ACCESS_DENIED` | 403 | Anda tidak memiliki akses ke file laporan ini. |
| `REPORT_FILE_EXPIRED` | 410 | File laporan sudah kedaluwarsa. |
| `REPORT_SCHEDULE_NOT_FOUND` | 404 | Jadwal laporan tidak ditemukan. |
| `REPORT_SCHEDULE_LIMIT` | 422 | Maksimal 20 jadwal per akun. |
| `REPORT_FIELD_NOT_ALLOWED` | 422 | Kolom tidak diizinkan pada laporan ini. |
| `REPORT_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-REP-001 | FR-REP-001 | `report_runs` | `POST /reports/export`, `/reports/runs` |
| FR-REP-002 | FR-REP-002 | `report_runs.filters` | `POST /reports/preview` |
| FR-REP-003 | FR-REP-003 | `report_runs` | `POST /reports/export` |
| FR-REP-004 | FR-REP-004, FR-REP-006, FR-REP-007 | `report_runs` | semua endpoint |
| FR-REP-005 | FR-REP-005 | `scheduled_reports` | `/reports/schedules` |
| FR-REP-006 | FR-REP-006 | read-only finance | `FINANCE_*` |
| FR-REP-007 | FR-REP-007 | read-only members | `MEMBERS` |
