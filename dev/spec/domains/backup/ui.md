# Backup — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Dashboard backup | `/cms/backup` | `backup.read` | FR-BCK-001..008 |
| Backup manual | `/cms/backup/manual` | `backup.create` | FR-BCK-001 |
| Detail backup | drawer | `backup.read` | FR-BCK-003, 004 |
| Restore wizard | `/cms/backup/:id/restore` | `backup.restore` | FR-BCK-005 |
| Histori restore | `/cms/backup/restores` | `backup.read` | FR-BCK-005 |
| Maintenance | banner global | `backup.read` | FR-BCK-005 |

Hanya SA. Tidak ada kontrol edit metadata.

## 2. Dashboard

Kartu:

- Backup terakhir: status, waktu, jenis.
- Salinan valid: jumlah backup `VERIFIED` (minimal 2 salinan).
- Backup bulanan terakhir.
- Restore terakhir.
- Maintenance: aktif/tidak.

Tombol:

- \"Backup Database\" (bila `backup.create`).
- \"Riwayat Restore\".
- \"Muat Ulang\".

Panel:

- Jadwal: database manual, media/dokumen mingguan.
- Peringatan bila backup terakhir > 48 jam atau salinan valid < 2.
- Peringatan bila uji restore terakhir > 6 bulan.

Empty: \"Belum ada backup.\" + tombol backup.
Error: banner + coba lagi.

## 3. Daftar backup

Tabel: Nomor, Jenis, Status, Retensi, Ukuran, Salinan, Dibuat, Kedaluwarsa, Aksi.

- Status badge: `Menunggu`, `Berjalan`, `Selesai`, `Terverifikasi`, `Gagal`, `Kedaluwarsa`.
- Salinan: `2/2`, `1/2`, dengan warna + teks.
- Aksi: Detail, Unduh (verified/completed), Restore (verified), Hapus (expired/verified dengan guard).
- Filter jenis/status/retensi/tanggal.
- Pagination 20.
- Baris gagal menampilkan error code.
- Mobile: kartu.

## 4. Detail backup

Drawer 560 px (mobile full-screen):

- Nomor, jenis, status, retensi.
- Dua salinan: lokasi, ukuran, checksum (12 char + salin), verified at.
- Key version dan enkripsi.
- Waktu mulai/selesai/verifikasi/kedaluwarsa.
- Error (bila gagal).
- Tombol Unduh per salinan.
- Tombol Restore.
- Tidak ada tombol edit.

## 5. Backup manual

Form:

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Jenis | Read-only | Database |
| Retensi | Radio | Harian/Mingguan/Bulanan |
| Alasan | Textarea | 10–200 |
| Konfirmasi | Input | ketik `BACKUP` |

Tombol \"Mulai Backup\" nonaktif sampai konfirmasi cocok. Setelah mulai: panel progres + tautan ke daftar. Jika ada backup berjalan, tampilkan konflik.

Pesan: `Konfirmasi backup tidak valid.`, `Backup lain sedang berjalan.`, `Alasan wajib diisi (10–200 karakter).`, `Backup gagal dimulai. Coba lagi.`

## 6. Restore wizard

Langkah:

1. **Pilih backup** — hanya `VERIFIED`.
2. **Target** — `STAGING`/`PRODUCTION`; peringatan produksi.
3. **Alasan** — 10–500.
4. **Konfirmasi** — ketik `PULIHKAN`.
5. **Persetujuan** — tampilkan status menunggu SA kedua.
6. **Maintenance & eksekusi** — progres status.
7. **Validasi & selesai** — hasil smoke test.

Peringatan produksi:

- \"Restore produksi menimpa data saat ini. Pastikan backup terbaru valid.\"
- \"Layanan akan masuk maintenance mode.\"
- \"Restore membutuhkan persetujuan SA lain.\"
- Checkbox \"Saya memahami\" wajib.

Setelah request dibuat, halaman menampilkan kode restore dan tombol salin. SA kedua membuka detail dan menekan \"Setujui & Jalankan\" + konfirmasi `SETUJUI`.

Status:

| Status | UI |
| :--- | :--- |
| `REQUESTED` | Menunggu persetujuan; tombol batal |
| `CONFIRMED` | Menyiapkan maintenance |
| `MAINTENANCE` | Banner maintenance aktif |
| `RESTORING` | Progress |
| `VALIDATING` | Validasi integritas |
| `COMPLETED` | Hasil + tombol tutup maintenance |
| `FAILED` | Error + runbook + maintenance tetap |

Pesan: `Backup tidak valid untuk restore.`, `Restore harus disetujui akun lain.`, `Restore lain sedang berjalan.`, `Konfirmasi restore tidak valid.`, `Validasi integritas restore gagal.`

## 7. Maintenance

Bila aktif:

- Banner global di semua halaman CMS: \"Sistem dalam maintenance. Alasan: ...\".
- Website publik menampilkan halaman maintenance.
- Tombol \"Akhiri Maintenance\" hanya SA.
- Dialog konfirmasi `AKHIRI`.
- Setelah selesai, banner hilang dan pengguna diarahkan ke dashboard.

## 8. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton kartu/tabel |
| Empty | Pesan + aksi |
| Error | Banner + coba lagi |
| Backup berjalan | Progress + disable tombol |
| Backup gagal | Badge + error |
| Salinan 1/2 | Peringatan |
| Restore menunggu | Status + kode |
| Maintenance | Banner + disable mutasi |
| 403 | Halaman akses ditolak |

Mobile: kartu; wizard satu kolom; drawer full-screen; progres sticky; target sentuh 44 px.

## 9. Aksesibilitas

- Status memakai teks, bukan warna saja.
- Progress `role="progressbar"` + nilai.
- Dialog konfirmasi memerangkap fokus; `Esc` menutup bila tidak destruktif.
- Konfirmasi teks memiliki label dan autocomplete off.
- Banner maintenance `role="status"`.
- Checksum dapat disalin dengan `aria-label`.
- Kontras minimal 4,5:1.
- Tombol destruktif tidak otomatis fokus.
- Waktu `<time datetime>`.

## 10. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `backup.read` | Dashboard, histori, detail, maintenance |
| `backup.create` | Tombol Backup Database |
| `backup.download` | Tombol Unduh |
| `backup.restore` | Restore wizard, setujui, akhiri maintenance |
| `backup.delete` | Tombol Hapus |

Tanpa permission, tombol disembunyikan; akses langsung 403.
