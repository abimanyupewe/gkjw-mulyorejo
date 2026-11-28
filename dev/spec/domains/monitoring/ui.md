# Monitoring — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Dashboard monitoring | `/cms/monitoring` | `monitoring.read` | FR-ERR-001..008 |
| Daftar grup | `/cms/monitoring/errors` | `monitoring.read` | FR-ERR-002, 003 |
| Occurrence | `/cms/monitoring/errors/:fingerprint` | `monitoring.read` | FR-ERR-003, 004 |
| Detail error | drawer | `monitoring.read` | FR-ERR-004 |
| Export | dialog | `monitoring.read` | FR-ERR-005 |

Hanya SA. Tidak ada tombol tambah, ubah, atau hapus.

## 2. Dashboard

- Judul \"Monitoring\" + badge `Production`.
- Kartu ringkasan: Total Error, Fatal, Modul Terdampak, Grup Unik.
- Grafik 24 jam (bar/line) dari `hourly`; sumbu waktu WIB; tooltip angka.
- Panel \"Grup Teratas\" 5 baris: fingerprint pendek, modul, error code, jumlah, terakhir.
- Rentang waktu: 1 jam, 24 jam, 7 hari (maks).
- Tombol \"Lihat Semua Error\".
- Refresh otomatis 60 detik saat tab aktif; tombol refresh manual.
- Empty: \"Tidak ada error pada rentang ini.\"
- Error: banner \"Gagal memuat monitoring. Coba lagi.\"

## 3. Daftar grup

Tabel: Fingerprint, Modul, Error Code, Severity, Jumlah, Pertama, Terakhir, Sampel.

- Fingerprint 12 karakter monospace + tombol salin.
- Severity badge `ERROR`/`FATAL`.
- Sampel pesan 1 baris, truncate.
- Klik baris membuka occurrence grup.
- Filter: tanggal, severity, modul, error code, pencarian pesan.
- Pagination 20; maks 200 grup per query.
- Sort default `lastSeenAt DESC`.
- Mobile: kartu.

## 4. Occurrence

Header grup: fingerprint penuh + salin, modul, error code, severity, total, pertama/terakhir.

Tabel: Waktu, Severity, Pesan, Request ID, Stack?, Aksi.

- Klik baris membuka drawer detail.
- `Stack?` badge \"Ada\"/\"Tidak\".
- Filter tanggal dan severity.
- Pagination 20.
- Empty: \"Tidak ada occurrence pada filter ini.\"

## 5. Detail error

Drawer kanan 560 px (mobile full-screen).

Bagian:

1. Ringkasan: waktu, severity, modul, error code, request id.
2. Pesan (pre-wrap, aman).
3. Context: key-value allowlist.
4. Stack trace: blok monospace, scroll, tombol salin.
5. Metadata: fingerprint, environment, aktor tersamar.

Stack:

- Bila `stackRestricted=true`: panel \"Stack trace memerlukan izin detail.\" tanpa konten.
- Bila `stackTrace=null`: \"Stack trace tidak tersedia.\"
- Bila `stackTruncated=true`: badge \"Dipotong\".
- Path relatif; tidak ada path absolut.
- Tidak ada tombol buka file.
- Tidak ada nilai token/NIK/email.

## 6. Export

Dialog:

- Rentang tanggal (maks 7 hari).
- Filter severity/modul/error code.
- Format CSV/XLSX.
- Perkiraan baris; peringatan bila > 10.000.
- Tombol \"Export\".
- Sukses: unduhan langsung; toast.
- Gagal: pesan + kode.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Rentang > 7 hari | `Rentang monitoring maksimal tujuh hari.` |
| > 10.000 | `Export melebihi 10.000 baris. Persempit filter.` |
| Format kosong | `Pilih format export.` |
| Gagal | `Export monitoring gagal. Coba lagi.` |

## 7. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading dashboard | Skeleton kartu + grafik |
| Loading tabel | Skeleton 8 baris |
| Empty | Pesan + reset filter |
| Error | Banner + coba lagi |
| 403 | Halaman akses ditolak |
| Stack restricted | Panel izin |
| Refresh gagal | Data lama + indikator kecil |
| Export besar | Peringatan sebelum kirim |

Mobile: grafik tinggi 180 px; tabel menjadi kartu; filter drawer; drawer detail full-screen; stack scroll horizontal; target sentuh 44 px.

## 8. Aksesibilitas

- Grafik memiliki ringkasan teks/tabel alternatif.
- Severity memakai teks, bukan warna saja.
- Drawer memerangkap fokus; `Esc` menutup.
- Tombol salin memiliki `aria-label` dan konfirmasi.
- Stack trace memakai `role=\"region\"` + label.
- Kontras minimal 4,5:1.
- Waktu `<time datetime>`.
- Refresh otomatis dapat dijeda; hormati `prefers-reduced-motion`.
- Pagination keyboard.

## 9. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `monitoring.read` | Dashboard, daftar, export, detail tanpa stack |
| `monitoring.detail.read` | Stack trace dan context teknis |

Tanpa `monitoring.read`, menu disembunyikan; akses langsung 403.
