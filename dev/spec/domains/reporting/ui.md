# Reporting — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Pusat laporan | `/cms/reports` | `reporting.read` | FR-REP-001..007 |
| Preview/export | `/cms/reports/:type` | `reporting.read` | FR-REP-001..004, 006, 007 |
| Jadwal laporan | `/cms/reports/schedules` | `reporting.schedule` | FR-REP-005 |
| Form jadwal | `/cms/reports/schedules/new`, `/:id/edit` | `reporting.schedule` | FR-REP-005 |
| Riwayat laporan | `/cms/reports/runs` | `reporting.read` | FR-REP-001, 003, 005 |

## 2. Pusat laporan

- Judul "Laporan" + deskripsi.
- Kartu per laporan yang dapat diakses, dikelompokkan: Keanggotaan, Pelayanan, Keuangan, Administrasi.
- Setiap kartu: ikon, nama, deskripsi satu baris, badge format, tombol "Buka".
- Kartu yang tidak diizinkan tidak dirender (bukan disabled).
- Panel kanan: shortcut "Riwayat Laporan" dan "Jadwal Laporan" bila berizin.
- Empty: "Belum ada laporan yang tersedia." bila tidak punya permission domain.
- Loading: skeleton 6 kartu; error banner.

## 3. Halaman laporan

Layout dua kolom: filter (35%) dan preview (65%); mobile filter menjadi drawer.

### Filter

Field dinamis sesuai katalog:

| Tipe | Kontrol |
| :--- | :--- |
| Tanggal | Date picker; validasi `from <= to` |
| Periode | Month picker `YYYY-MM` |
| Kategori/status | Select |
| Komisi/akun | Searchable select |
| Teks | Input dengan debounce |

Tombol "Terapkan" dan "Reset". Filter aktif ditampilkan sebagai chip di atas preview.

### Preview

- Tabel maksimal 50 baris; kolom horizontal scroll.
- Header tabel sticky.
- Angka rata kanan; tanggal format Indonesia.
- Baris kosong: "Tidak ada data untuk filter ini."
- Info: `Menampilkan 50 dari 842 baris` + "Export untuk data lengkap".
- Tombol "Export" membuka menu format PDF/XLSX/CSV; nonaktif tanpa `reporting.export`.
- Loading preview: skeleton tabel; error: banner + coba lagi.

### Export

Dialog konfirmasi:
- Ringkasan laporan, filter, format.
- Peringatan bila perkiraan > 10.000 baris: "Proses mungkin memakan waktu."
- Tombol "Mulai Export".

Setelah mulai:
- Toast "Export dimulai." + progress panel.
- Polling status; `COMPLETED` menampilkan tombol "Unduh".
- `FAILED` menampilkan kode dan tombol "Coba Lagi".
- Bila pengguna meninggalkan halaman, run tetap berjalan dan muncul di riwayat.

## 4. Riwayat laporan

Tabel: Waktu, Laporan, Format, Status, Baris, Ukuran, Diminta oleh, Kedaluwarsa, Aksi.

Status badge: `Menunggu`, `Diproses`, `Selesai`, `Gagal`.

- Filter report type/status/tanggal.
- Aksi: Unduh (completed), Lihat error (failed).
- File kedaluwarsa: teks "Kedaluwarsa" + bantuan "Buat laporan baru."
- Pagination 20.
- Mobile: kartu.

## 5. Jadwal laporan

Daftar: Nama, Laporan, Format, Frekuensi, Berikutnya, Status, Aksi.

Aksi: Ubah, Jalankan Sekarang, Nonaktifkan. Tidak ada hapus permanen pada MVP.

Form:

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Nama | Input | 3–100 |
| Laporan | Select | hanya yang diizinkan |
| Format | Radio | PDF/XLSX/CSV |
| Filter | Komponen filter laporan | mengikuti tipe |
| Frekuensi | Radio | Harian/Mingguan/Bulanan |
| Hari | Select | muncul untuk mingguan |
| Tanggal | Number 1–28 | muncul untuk bulanan |
| Waktu | Time | WIB |
| Aktif | Toggle | |

Peringatan filter tanggal absolut: "Untuk jadwal berulang, periode mengikuti frekuensi. Filter tanggal absolut diabaikan." Tampilkan preview `nextRunAt` dalam WIB.

Pesan: `Nama laporan wajib diisi (3–100 karakter).`, `Jenis laporan tidak valid.`, `Tanggal harus 1–28.`, `Waktu tidak valid.`, `Maksimal 20 jadwal per akun.`, `Filter laporan tidak valid.`

## 6. Laporan keuangan

- Filter periode wajib; default bulan berjalan.
- Ringkasan kartu: total pendapatan, total beban, selisih, saldo akhir.
- Tabel per akun/kategori.
- Badge "Hanya transaksi posted" terlihat.
- Transfer ditampilkan di section terpisah, bukan pendapatan/beban.
- Warna angka: pendapatan hijau, beban merah, saldo netral; jangan hanya warna.
- Tidak ada tombol edit.

## 7. Laporan anggota

- Filter kategori/status/tanggal bergabung.
- Kolom default tanpa NIK dan tanpa kontak.
- Toggle "Sertakan kontak" hanya muncul bila pengguna berizin; default mati.
- Peringatan privasi: "Laporan ini memuat data pribadi. Simpan dan bagikan secara aman."
- NIK tidak pernah ditampilkan, bahkan sebagai kolom tersembunyi.

## 8. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading katalog | Skeleton kartu |
| Loading preview | Skeleton tabel |
| Empty data | Pesan + reset filter |
| Filter invalid | Error field + ringkasan |
| Export berjalan | Progress panel |
| Export gagal | Error + coba lagi |
| File kedaluwarsa | Badge + buat baru |
| 403 | Halaman akses ditolak |
| Worker down | Banner "Laporan sedang tidak tersedia." |

Mobile: filter drawer; preview tabel scroll; tombol export sticky; kartu riwayat; target sentuh 44 px.

## 9. Aksesibilitas

- Tabel memiliki caption dan header scope.
- Status memakai teks.
- Tombol export menyebut format dan jumlah baris.
- Progress diumumkan `aria-live="polite"`.
- Dialog export/jadwal memerangkap fokus; `Esc` menutup.
- Filter memiliki label; error `aria-describedby`.
- Angka tidak hanya dibedakan warna.
- Kontras minimal 4,5:1.
- File download diberi nama yang bermakna.

## 10. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `reporting.read` | Pusat laporan, preview, riwayat milik sendiri |
| `reporting.export` | Tombol export dan unduh |
| `reporting.schedule` | Menu jadwal dan aksi jalankan |
| Permission domain | Menentukan kartu yang terlihat |

Tanpa `reporting.export`, preview tetap tersedia; tombol export disembunyikan. Tanpa permission domain, kartu tidak muncul dan akses langsung 403.
