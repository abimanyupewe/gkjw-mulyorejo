# Administration — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Jenis dan persyaratan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-001 | FR-ADM-001 | Buat jenis | Login admin_gereja | Isi kode, nama, butuh nomor | Jenis aktif tersimpan | P1 |
| TC-ADM-002 | FR-ADM-001 | Kode jenis duplikat | `BAPTIS` ada | Buat kode sama | 409 `ADM_TYPE_CODE_DUPLICATE` | P1 |
| TC-ADM-003 | FR-ADM-001 | Nonaktifkan jenis terpakai | Ada administrasi `DRAFT` | Nonaktifkan | 409 `ADM_TYPE_IN_USE` | P1 |
| TC-ADM-004 | FR-ADM-001 | Ubah kode jenis | Jenis dipakai | PATCH `code` | 422 `ADM_TYPE_CODE_IMMUTABLE` | P2 |
| TC-ADM-005 | FR-ADM-001 | Tambah persyaratan | Jenis tanpa persyaratan | Tambah 2 persyaratan | Tersimpan, urut `sortOrder` | P1 |
| TC-ADM-006 | FR-ADM-001 | Kode persyaratan duplikat | Persyaratan `SURAT` ada | Tambah kode sama | 409 `ADM_REQUIREMENT_CODE_DUPLICATE` | P2 |
| TC-ADM-007 | FR-ADM-001 | Persyaratan tersalin saat dibuat | Jenis punya 3 persyaratan | Buat administrasi | 3 submissions dibuat | P1 |
| TC-ADM-008 | FR-ADM-001 | Ubah persyaratan tidak berlaku surut | Administrasi lama ada | Ubah nama persyaratan | Submission lama tetap nama lama | P1 |
| TC-ADM-009 | FR-ADM-001 | Nonaktifkan persyaratan | Persyaratan aktif | Nonaktifkan | Tidak disalin ke administrasi baru | P2 |

## 2. Pencatatan administrasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-010 | FR-ADM-002 | Buat administrasi anggota | Anggota aktif, jenis baptis | Isi jenis, anggota, tanggal | `DRAFT`, snapshot nama, submissions dibuat | P1 |
| TC-ADM-011 | FR-ADM-002 | Jenis nonaktif | Jenis nonaktif | Buat administrasi | 422 `ADM_TYPE_INACTIVE` | P2 |
| TC-ADM-012 | FR-ADM-002 | Anggota nonaktif | Anggota `INACTIVE` | Buat administrasi | 422 `ADM_MEMBER_NOT_ACTIVE` | P1 |
| TC-ADM-013 | FR-ADM-002 | Tanggal kejadian besok | — | Isi besok | 422 `ADM_EVENT_DATE_FUTURE` | P1 |
| TC-ADM-014 | FR-ADM-002 | Tanggal catat sebelum kejadian | — | `recordedDate` lebih awal | 422 `ADM_RECORDED_BEFORE_EVENT` | P2 |
| TC-ADM-015 | FR-ADM-002 | Ubah jenis | Administrasi `DRAFT` | PATCH `typeId` | 422 `ADM_TYPE_IMMUTABLE` | P2 |
| TC-ADM-016 | FR-ADM-002 | Tambah peserta | Administrasi `DRAFT` | Tambah pasangan | Tersimpan | P1 |
| TC-ADM-017 | FR-ADM-002 | Peserta duplikat | Pasangan sama sudah ada | Tambah lagi | 409 `ADM_PARTICIPANT_DUPLICATE` | P2 |
| TC-ADM-018 | FR-ADM-002 | Tambah peserta setelah submit | `SUBMITTED` | POST participant | 409 `ADM_RECORD_LOCKED` | P1 |
| TC-ADM-019 | FR-ADM-002 | Snapshot nama | Administrasi tersimpan | Ubah nama anggota | Subjek administrasi tidak berubah | P2 |

## 3. Persyaratan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-020 | FR-ADM-003 | Tandai selesai tanpa dokumen | Persyaratan tanpa dokumen | Centang | Tersimpan selesai | P1 |
| TC-ADM-021 | FR-ADM-003 | Butuh dokumen tanpa tautan | Persyaratan butuh dokumen | Centang | 422 `ADM_REQUIREMENT_DOCUMENT_REQUIRED` | P1 |
| TC-ADM-022 | FR-ADM-003 | Selesai dengan dokumen | Dokumen sudah ditautkan | Centang + pilih dokumen | Tersimpan | P1 |
| TC-ADM-023 | FR-ADM-003 | Dokumen administrasi lain | Dokumen milik adm lain | Lampirkan | 422 `ADM_DOCUMENT_MISMATCH` | P2 |
| TC-ADM-024 | FR-ADM-003 | Buka kembali | Persyaratan selesai | Centang ulang | `is_completed` false, audit tercatat | P2 |
| TC-ADM-025 | FR-ADM-003 | Ubah setelah verified | `VERIFIED` | Buka kembali | 409 `ADM_RECORD_LOCKED` | P1 |
| TC-ADM-026 | FR-ADM-003 | Salinan persyaratan | Persyaratan diubah setelah adm dibuat | Buka adm lama | Persyaratan lama tidak berubah | P1 |

## 4. Workflow

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-030 | FR-ADM-004 | Submit lengkap | Semua wajib selesai | POST submit | `SUBMITTED` | P1 |
| TC-ADM-031 | FR-ADM-004 | Submit kurang | 1 wajib belum selesai | POST submit | 422 dengan daftar kekurangan | P1 |
| TC-ADM-032 | FR-ADM-004 | Verifikasi orang lain | Login verifikator berbeda | POST verify | `VERIFIED` | P1 |
| TC-ADM-033 | FR-ADM-004 | Verifikasi sendiri | Login pembuat | POST verify | 403 `ADM_SELF_VERIFY` | P1 |
| TC-ADM-034 | FR-ADM-004 | Setujui | Login pendeta berbeda | POST approve | `APPROVED` | P1 |
| TC-ADM-035 | FR-ADM-004 | Setujui sendiri | Penyetuju = pembuat | POST approve | 403 `ADM_SELF_APPROVE` | P1 |
| TC-ADM-036 | FR-ADM-004 | Setujui oleh pemverifikasi | Penyetuju = pemverifikasi | POST approve | 403 `ADM_SELF_APPROVE` | P1 |
| TC-ADM-037 | FR-ADM-004 | Tolak tanpa alasan | `SUBMITTED` | POST reject kosong | 422 `ADM_REJECT_REASON_REQUIRED` | P1 |
| TC-ADM-038 | FR-ADM-004 | Tolak dengan alasan | `SUBMITTED` | POST reject + alasan | `REJECTED`, alasan tersimpan | P1 |
| TC-ADM-039 | FR-ADM-004 | Perbaiki | `REJECTED` | POST reopen + alasan | `DRAFT`, dapat diedit | P1 |
| TC-ADM-040 | FR-ADM-004 | Reopen bukan dari rejected | `DRAFT` | POST reopen | 409 `ADM_INVALID_TRANSITION` | P2 |
| TC-ADM-041 | FR-ADM-004 | Terbitkan sebelum approved | `VERIFIED` | POST issue | 409 `ADM_INVALID_TRANSITION` | P1 |
| TC-ADM-042 | FR-ADM-004 | Terbitkan | `APPROVED` | POST issue | `ISSUED`, nomor terbentuk | P1 |
| TC-ADM-043 | FR-ADM-004 | Terbitkan dua kali | `ISSUED` | POST issue lagi | 409 `ADM_ALREADY_ISSUED` | P1 |
| TC-ADM-044 | FR-ADM-004 | Arsipkan | `ISSUED` | POST archive | `ARCHIVED` | P1 |
| TC-ADM-045 | FR-ADM-004 | Arsipkan sebelum terbit | `APPROVED` | POST archive | 409 `ADM_INVALID_TRANSITION` | P2 |
| TC-ADM-046 | FR-ADM-004 | Ubah setelah terbit | `ISSUED` | PATCH | 409 `ADM_RECORD_LOCKED` | P1 |
| TC-ADM-047 | FR-ADM-004 | Riwayat lengkap | Serangkaian transisi | GET histories | Semua aksi dan aktor tercatat | P1 |

## 5. Nomor dan dokumen

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-050 | FR-ADM-005 | Format nomor | `APPROVED` | Issue | Format `NNN/BAPTIS/XI/2026` | P1 |
| TC-ADM-051 | FR-ADM-005 | Nomor unik paralel | Dua admin menerbitkan bersamaan | Kirim paralel | Dua nomor berbeda | P1 |
| TC-ADM-052 | FR-ADM-005 | Nomor tidak dipakai ulang | Transaksi issue gagal setelah sequence | Issue ulang | Nomor baru, gap boleh | P2 |
| TC-ADM-053 | FR-ADM-005 | Jenis tanpa nomor | `requiresNumber = false` | Issue | `administrationNumber` null, status `ISSUED` | P2 |
| TC-ADM-054 | FR-ADM-005 | Tambah tautan Drive | `DRAFT` | POST JSON `driveUrl` valid | Metadata tersimpan, tautan dikembalikan | P1 |
| TC-ADM-055 | FR-ADM-005 | Domain selain Drive | `DRAFT` | POST `driveUrl` `example.com` | 422 `VALIDATION_ERROR` | P1 |
| TC-ADM-056 | FR-ADM-005 | Tautan bukan HTTPS | `DRAFT` | POST `http://drive.google.com/...` | 422 `VALIDATION_ERROR` | P1 |
| TC-ADM-057 | FR-ADM-005 | URL tidak valid | `DRAFT` | POST `driveUrl` teks biasa | 422 `VALIDATION_ERROR` | P1 |
| TC-ADM-058 | FR-ADM-005 | Tambah tautan setelah submit | `SUBMITTED` | POST dokumen | 409 `ADM_RECORD_LOCKED` | P2 |
| TC-ADM-059 | FR-ADM-005 | Buka tautan dokumen | Dokumen ada | GET download | `{url, provider:"google_drive"}` | P1 |
| TC-ADM-060 | FR-ADM-005 | Akses tanpa sesi | — | GET download tanpa sesi | 401 | P1 |
| TC-ADM-061 | FR-ADM-005 | Arsipkan dokumen sebelum terbit | `DRAFT` | POST archive | 409 `ADM_DOCUMENT_NOT_ARCHIVABLE` | P2 |
| TC-ADM-062 | FR-ADM-005 | Arsipkan dokumen setelah terbit | `ISSUED` | POST archive | `archived_at` terisi, metadata tetap | P2 |
| TC-ADM-063 | FR-ADM-005 | Nomor dokumen duplikat | Nomor dokumen dipakai | Tambah tautan dengan nomor sama | 409 `ADM_DOCUMENT_NUMBER_DUPLICATE` | P2 |
| TC-ADM-064 | FR-ADM-005 | Maksimal 20 dokumen | 20 dokumen aktif | Tambah tautan ke-21 | Ditolak validasi | P3 |

## 6. Data historis dan kematian

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-070 | FR-ADM-006 | Simpan data historis | Login admin_gereja | Isi data 2010 + nomor lama | Status `ARCHIVED`, badge historis | P1 |
| TC-ADM-071 | FR-ADM-006 | Tanggal kejadian hari ini | — | Simpan | 422 `ADM_HISTORICAL_DATE_INVALID` | P1 |
| TC-ADM-072 | FR-ADM-006 | Tanpa nomor lama | — | Simpan | Nomor dibuat dari `recordedDate` | P2 |
| TC-ADM-073 | FR-ADM-006 | Nomor lama bentrok | Nomor sudah dipakai | Simpan | 409 `ADM_NUMBER_CONFLICT` | P2 |
| TC-ADM-074 | FR-ADM-006 | Ubah data historis | Tersimpan | PATCH | 409 `ADM_RECORD_LOCKED` | P1 |
| TC-ADM-075 | FR-ADM-006 | Tanpa izin issue | Login pelayan_duka | Simpan historis | 403 | P1 |
| TC-ADM-080 | FR-ADM-007 | Konfirmasi kematian valid | Anggota aktif, punya keluarga dan 2 komisi | POST konfirmasi | Status `DECEASED`, keluarga/komisi ditutup, 1 konfirmasi | P1 |
| TC-ADM-081 | FR-ADM-007 | Konfirmasi ganda | Sudah `DECEASED` | POST lagi | 409 `ADM_DEATH_ALREADY_CONFIRMED` | P1 |
| TC-ADM-082 | FR-ADM-007 | Tanggal kematian besok | — | POST | 422 `ADM_DEATH_DATE_INVALID` | P1 |
| TC-ADM-083 | FR-ADM-007 | Administrasi salah | Administrasi jenis baptis | POST dengan `administrationId` itu | 422 `ADM_DEATH_RECORD_MISMATCH` | P2 |
| TC-ADM-084 | FR-ADM-007 | Anggota berbeda | Administrasi kematian anggota lain | POST | 422 `ADM_DEATH_RECORD_MISMATCH` | P2 |
| TC-ADM-085 | FR-ADM-007 | Rollback | Buat kegagalan di `members.markDeceased` | POST | Tidak ada baris konfirmasi, status anggota tetap | P1 |
| TC-ADM-086 | FR-ADM-007 | Konfirmasi paralel | Dua admin bersamaan | Kirim paralel | Satu berhasil, satu 409 | P1 |
| TC-ADM-087 | FR-ADM-007 | Tanpa izin deceased | Login pendeta | POST konfirmasi | 403 | P1 |

## 7. Otorisasi dan audit

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-ADM-090 | FR-ADM-001 | Kelola jenis tanpa izin | Login sekretaris | POST types | 403 | P1 |
| TC-ADM-091 | FR-ADM-002 | Buat administrasi tanpa izin | Login pendeta | POST /administrations | 403 | P1 |
| TC-ADM-092 | FR-ADM-004 | Verifikasi tanpa izin | Login pelayan_duka | POST verify | 403 | P1 |
| TC-ADM-093 | FR-ADM-004 | Setujui tanpa izin | Login sekretaris | POST approve | 403 | P1 |
| TC-ADM-094 | FR-ADM-005 | Tambah tautan tanpa izin | Login pendeta | POST documents | 403 | P1 |
| TC-ADM-095 | FR-ADM-002 | Baca tanpa izin | Login bendahara_umum | GET /administrations | 403 | P2 |
| TC-ADM-096 | FR-ADM-004 | Audit append-only | — | Coba PATCH/DELETE histories | Tidak ada endpoint, 405/404 | P2 |
| TC-ADM-097 | FR-ADM-004 | Riwayat penolakan tetap ada | Tolak lalu reopen | GET histories | Aksi `REJECTED` dan `REOPENED` tetap tampil | P2 |

## 8. Cakupan

| FR | Total TC | Happy | Negative |
| :--- | :--- | :--- | :--- |
| FR-ADM-001 | 10 | 001, 005, 007 | 002–004, 006, 008, 009, 090 |
| FR-ADM-002 | 12 | 010, 016, 019 | 011–015, 017, 018, 091, 095 |
| FR-ADM-003 | 7 | 020, 022, 026 | 021, 023–025 |
| FR-ADM-004 | 22 | 030, 032, 034, 038, 039, 042, 044, 047 | 031, 033, 035–037, 040, 041, 043, 045, 046, 092, 093, 096, 097 |
| FR-ADM-005 | 16 | 050, 054, 059 | 051–053, 055–058, 060–064, 094 |
| FR-ADM-006 | 6 | 070, 072 | 071, 073–075 |
| FR-ADM-007 | 8 | 080 | 081–087 |
