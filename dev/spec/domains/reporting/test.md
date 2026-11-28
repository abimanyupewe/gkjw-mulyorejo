# Reporting — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Katalog, akses, filter

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REP-001 | FR-REP-004 | Katalog terfilter | User punya `reporting.read` + `members.read` | GET types | Hanya `MEMBERS` | P1 |
| TC-REP-002 | FR-REP-004 | Tanpa permission domain | Hanya `reporting.read` | GET types | Daftar kosong | P1 |
| TC-REP-003 | FR-REP-004 | Akses langsung tipe terlarang | SEKR tanpa `finance.read` | Preview finance | 403 | P1 |
| TC-REP-004 | FR-REP-002 | Filter valid | — | Preview members status ACTIVE | Hanya aktif | P1 |
| TC-REP-005 | FR-REP-002 | `dateFrom` > `dateTo` | — | Preview | 422 | P1 |
| TC-REP-006 | FR-REP-002 | Rentang > 1 tahun | Rekap ibadah | Preview | 422 | P2 |
| TC-REP-007 | FR-REP-002 | Periode salah | Finance | Preview `2026-13` | 422 | P1 |
| TC-REP-008 | FR-REP-002 | Filter tidak relevan | Members | Kirim `periodFrom` | 422 | P2 |
| TC-REP-009 | FR-REP-002 | Filter tersimpan | — | Export | `filters` di run | P2 |
| TC-REP-010 | FR-REP-004 | Scope komisi | User scope komisi A | Preview ministries | Hanya komisi A | P1 |
| TC-REP-011 | FR-REP-004 | Scope kosong | `commission` tanpa assignment | Preview | 0 baris | P1 |
| TC-REP-012 | FR-REP-004 | Report type invalid | — | Preview `X` | 422 | P3 |

## 2. Preview dan export

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REP-020 | FR-REP-001 | Preview 50 | 100 baris | Preview | 50 baris, `truncated` | P1 |
| TC-REP-021 | FR-REP-001 | Data kosong | 0 baris | Preview | Tabel kosong | P2 |
| TC-REP-022 | FR-REP-001 | Export PDF | 842 baris | Export PDF | Run completed, file valid | P1 |
| TC-REP-023 | FR-REP-003 | Export XLSX | — | Export | File dapat dibuka | P1 |
| TC-REP-024 | FR-REP-003 | Export CSV | — | Export | UTF-8, header, escape | P1 |
| TC-REP-025 | FR-REP-003 | 50.001 baris | — | Export | 422 `REPORT_TOO_LARGE` | P1 |
| TC-REP-026 | FR-REP-003 | File > 20 MB | Mock besar | Export | 422 `REPORT_FILE_TOO_LARGE` | P2 |
| TC-REP-027 | FR-REP-003 | Formula injection | Nama `=cmd` | Export CSV/XLSX | Prefix `'` | P1 |
| TC-REP-028 | FR-REP-003 | Timeout | Mock worker 31 s | Export | `FAILED` `REPORT_TIMEOUT` | P2 |
| TC-REP-029 | FR-REP-003 | Worker crash | `RUNNING` 11 menit | Job pemulihan | `FAILED` | P2 |
| TC-REP-030 | FR-REP-003 | Download valid | Run completed | Download | Signed URL 15 menit | P1 |
| TC-REP-031 | FR-REP-003 | File kedaluwarsa | `expiresAt` lewat | Download | 410 | P2 |
| TC-REP-032 | FR-REP-004 | Unduh run orang lain | User B | Download | 403 | P1 |
| TC-REP-033 | FR-REP-001 | Retry export | Run failed | Export ulang | Run baru | P2 |
| TC-REP-034 | FR-REP-001 | CSV header saja | 0 baris | Export CSV | File header valid | P2 |

## 3. Laporan khusus

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REP-040 | FR-REP-007 | NIK tidak ada | Member punya NIK | Export members | Tidak ada kolom/nilai NIK | P1 |
| TC-REP-041 | FR-REP-007 | Kontak default mati | — | Preview | Tanpa alamat/telepon | P1 |
| TC-REP-042 | FR-REP-007 | Kontak diminta | `includeContact=true` | Preview | Kontak muncul | P2 |
| TC-REP-043 | FR-REP-007 | Kontak tanpa izin | Tanpa `members.read` kontak | Preview | 403 | P2 |
| TC-REP-044 | FR-REP-007 | Deceased default | Anggota meninggal | Preview default | Tidak muncul | P2 |
| TC-REP-045 | FR-REP-007 | Deceased filter | Pilih DECEASED | Preview | Muncul | P2 |
| TC-REP-046 | FR-REP-006 | Hanya posted | Ada DRAFT/SUBMITTED/POSTED | Export finance | Hanya posted | P1 |
| TC-REP-047 | FR-REP-006 | Transfer terpisah | Ada transfer posted | Ringkasan | Tidak masuk pendapatan/beban | P1 |
| TC-REP-048 | FR-REP-006 | Saldo benar | Saldo awal + posted | Ringkasan | Saldo akhir sesuai | P1 |
| TC-REP-049 | FR-REP-006 | Periode tutup | Periode CLOSED | Export | Tetap bisa | P2 |
| TC-REP-050 | FR-REP-006 | Format rupiah | Angka 1000000 | PDF/XLSX | `Rp 1.000.000` | P2 |

## 4. Jadwal

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REP-060 | FR-REP-005 | Buat jadwal | AG | POST schedule | 201, `nextRunAt` | P1 |
| TC-REP-061 | FR-REP-005 | Harian | — | Buat daily | `dayOfWeek`/`dayOfMonth` null | P2 |
| TC-REP-062 | FR-REP-005 | Mingguan tanpa hari | — | POST weekly | 422 | P2 |
| TC-REP-063 | FR-REP-005 | Bulanan tanggal 29 | — | POST | 422 | P2 |
| TC-REP-064 | FR-REP-005 | Maks 20 | 20 jadwal | POST ke-21 | 422 | P2 |
| TC-REP-065 | FR-REP-005 | Job jatuh tempo | `nextRunAt` lewat | Jalankan cron | Satu run | P1 |
| TC-REP-066 | FR-REP-005 | Tidak dobel | Cron dua kali | Jalankan | Satu run | P1 |
| TC-REP-067 | FR-REP-005 | Nonaktifkan | Jadwal aktif | PATCH false | `nextRunAt` null | P1 |
| TC-REP-068 | FR-REP-005 | Run sekarang | Jadwal aktif | POST run | 202, run baru | P2 |
| TC-REP-069 | FR-REP-005 | Tidak ada email | Jadwal selesai | Cek Resend | Tidak ada email | P1 |
| TC-REP-070 | FR-REP-005 | Timezone | 06:00 WIB | Hitung | 23:00 UTC sebelumnya | P1 |
| TC-REP-071 | FR-REP-005 | Filter absolut | Jadwal bulanan | Jalankan | Periode berjalan | P2 |
| TC-REP-072 | FR-REP-005 | Run gagal | Mock error | Jalankan | `FAILED`, jadwal tetap aktif | P2 |

## 5. UI, permission, keamanan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-REP-080 | FR-REP-001 | Kartu terfilter | Hanya members | Buka pusat | Satu kartu | P2 |
| TC-REP-081 | FR-REP-003 | Tombol export | Tanpa export | Buka laporan | Tombol tidak ada | P1 |
| TC-REP-082 | FR-REP-001 | Mobile preview | 375 px | Buka | Filter drawer, tabel scroll | P2 |
| TC-REP-083 | FR-REP-003 | Progress | Export | Buka halaman | Status live | P2 |
| TC-REP-084 | FR-REP-003 | Kontras status | — | Audit | ≥ 4,5:1 | P2 |
| TC-REP-085 | FR-REP-003 | Rate limit export | 10/jam | Export ke-11 | 429 | P3 |
| TC-REP-086 | FR-REP-003 | Audit export | — | Export | Audit tercatat | P1 |
| TC-REP-087 | FR-REP-004 | File privat | — | Akses bucket | Tidak publik | P1 |
| TC-REP-088 | FR-REP-001 | Nama file | Export | Unduh | Nama bermakna | P3 |
| TC-REP-089 | FR-REP-005 | Form jadwal mobile | 375 px | Buka | Satu kolom | P2 |

## 6. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Katalog/akses/filter | TC-REP-001..012 |
| Preview/export | TC-REP-020..034 |
| Laporan khusus | TC-REP-040..050 |
| Jadwal | TC-REP-060..072 |
| UI/keamanan | TC-REP-080..089 |
