# Gallery — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Galeri CMS | `/cms/gallery` | `gallery.read` | FR-GAL-001..002 |
| Unggah foto | dialog di `/cms/gallery` | `gallery.upload` | FR-GAL-001 |
| Detail/edit foto | `/cms/gallery/:id` | `gallery.read` / `gallery.update` | FR-GAL-002 |
| Galeri publik | `/galeri` | publik | FR-GAL-003..004 |
| Detail foto publik | `/galeri/[slug]` | publik | FR-GAL-003..004 |

## 2. Galeri CMS

Susunan:

1. Header \"Galeri\" + deskripsi singkat.
2. Tombol \"Unggah Foto\" (hanya `gallery.upload`).
3. Toolbar filter: pencarian, rentang tanggal dokumentasi, status tampil, urutan.
4. Grid foto: 4 kolom desktop, 3 tablet, 2 mobile.
5. Pagination 24 per halaman.

Kartu foto:

- Gambar persegi dengan `object-fit: cover`.
- Badge \"Tidak tampil\" di kiri atas bila `isPublished = false`.
- Judul maksimal 2 baris; tanggal dokumentasi kecil.
- Menu `⋯`: Lihat, Ubah, Salin tautan, Hapus.
- Klik kartu membuka detail/edit.

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 8 kartu persegi |
| Empty | \"Belum ada foto.\" + tombol Unggah |
| Empty filter | \"Tidak ada foto yang cocok.\" + Reset |
| Error | \"Gagal memuat galeri. Coba lagi.\" |
| 403 | Halaman akses ditolak |

## 3. Dialog unggah

### Langkah 1 — Pilih berkas

- Dropzone atau tombol pilih; menerima `jpg,jpeg,png,webp`.
- Maksimal 10 berkas per antrean. Berkas ke-11 ditolak dengan pesan `Maksimal 10 foto per unggahan.`
- Daftar antrean menampilkan nama file, ukuran, status, dan tombol hapus.
- Validasi awal di klien: tipe, ukuran, dimensi; validasi final tetap di server.

### Langkah 2 — Crop 1:1

- Setiap foto masuk editor crop persegi dengan panduan 1:1.
- Pengguna dapat zoom dan menggeser; tombol \"Atur ulang\".
- Pratinjau hasil 400×400 dan 1200×1200.
- Foto yang sudah persegi dapat langsung lanjut tanpa crop.
- Rasio akhir tidak boleh meleset lebih dari 1%.

### Langkah 3 — Metadata

Field per foto (dapat diisi massal untuk judul/deskripsi? Tidak; judul unik):

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Judul | Input | 3–150, wajib |
| Slug | Input | otomatis dari judul, dapat diedit |
| Deskripsi | Textarea | maks 300, penghitung |
| Tanggal dokumentasi | Date picker | tidak boleh masa depan |
| Alt text | Input | 5–150, wajib |
| Persetujuan foto anak | Checkbox | wajib bila foto memuat anak |
| Tampilkan di publik | Toggle | default aktif |
| Urutan | Number | 0–999 |

Tombol: \"Batal\", \"Unggah n\". Setelah selesai, tampilkan ringkasan sukses/gagal per file. File gagal tetap di antrean untuk diperbaiki.

### Pesan error

| Kondisi | Pesan |
| :--- | :--- |
| Tipe tidak didukung | `Tipe foto tidak didukung.` |
| Ukuran > 5 MB | `Ukuran foto maksimal 5 MB.` |
| Dimensi < 300 px | `Dimensi foto tidak valid.` |
| Bukan 1:1 | `Foto galeri harus berbentuk persegi (1:1).` |
| Magic bytes salah | `Isi berkas tidak sesuai tipe.` |
| Slug duplikat | `Slug sudah dipakai foto lain.` |
| Tanggal masa depan | `Tanggal dokumentasi tidak boleh melewati hari ini.` |
| Consent kosong | `Persetujuan foto anak wajib dicentang.` |
| Cloudinary gagal | `Gagal mengunggah foto. Coba lagi.` |

## 4. Detail/edit foto

Layout dua kolom: pratinjau (60%) dan form (40%); mobile satu kolom.

Pratinjau menampilkan gambar persegi, ukuran asli, dan tombol \"Lihat di publik\" bila terbit.

Form berisi field yang sama dengan unggah, ditambah:

- Status tampil (toggle) dengan keterangan \"Foto langsung terlihat di galeri publik.\"
- Tanggal terbit (read-only).
- Diunggah oleh dan waktu.
- Tombol \"Simpan Perubahan\".
- Tombol \"Hapus Foto\" dengan dialog konfirmasi dan alasan opsional.

Perubahan belum disimpan memicu peringatan navigasi. Simpan yang berhasil memakai toast \"Perubahan disimpan.\" Konflik versi menampilkan banner \"Data sudah diubah pengguna lain. Muat ulang halaman.\"

Hapus: dialog destruktif, tombol kanan `danger`, menjelaskan bahwa foto hilang dari publik dan file dihapus permanen setelah 30 hari.

## 5. Galeri publik `/galeri`

### Header

- Judul \"Galeri\".
- Deskripsi singkat dari pengaturan situs atau teks default.
- Filter: pencarian (placeholder \"Cari dokumentasi...\"), tanggal dari/sampai.
- Tombol \"Terapkan\" dan \"Reset\".

### Grid

| Breakpoint | Kolom | Gap |
| :--- | :--- | :--- |
| ≥1024 px | 4 | 16 px |
| 640–1023 px | 3 | 12 px |
| <640 px | 2 | 8 px |

Setiap kartu:

- Gambar persegi, `loading=\"lazy\"` kecuali 4 gambar pertama.
- Overlay judul saat hover/focus (desktop); di mobile judul selalu tampil di bawah gambar.
- Alt text dari metadata.
- Fokus keyboard terlihat.

Pagination 12 per halaman dengan info `1–12 dari 37`.

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 8 kotak persegi |
| Empty | \"Belum ada foto.\" |
| Filter kosong | \"Tidak ada foto yang cocok.\" + Reset |
| Error | \"Gagal memuat galeri. Coba lagi.\" |
| Gambar gagal | Placeholder abu-abu + alt text |

## 6. Lightbox

- Dibuka saat kartu diklik; URL berubah ke `/galeri/{slug}` tanpa reload penuh.
- Latar gelap, gambar `detail` di tengah, maksimal 90vw/85vh.
- Judul, tanggal dokumentasi, deskripsi di bawah gambar.
- Tombol sebelumnya/berikutnya; panah kiri/kanan; `Esc` menutup.
- Fokus terperangkap di dialog; setelah tutup kembali ke kartu pemicu.
- Tombol berbagi: WhatsApp, Facebook, X, salin tautan.
- Tidak ada loop di ujung daftar.
- Di mobile: gambar penuh, tombol tutup jelas, geser kiri/kanan opsional.

## 7. Detail publik `/galeri/[slug]`

- Breadcrumb: Galeri / Judul.
- Gambar besar 1:1, maksimal 900 px.
- Judul, tanggal dokumentasi, deskripsi.
- Tombol \"Lihat semua galeri\".
- Tombol berbagi.
- Metadata Open Graph: judul, deskripsi, gambar 1200×1200.
- Foto lain (maksimal 4) di bawah.
- Foto tidak ditemukan/tidak tampil → 404 dengan tautan ke Galeri.
- Foto terhapus → 410 \"Foto ini sudah tidak tersedia.\"

## 8. Responsif dan aksesibilitas

- Filter publik menjadi sheet \"Filter\" di mobile; jumlah filter aktif ditampilkan.
- Semua gambar memiliki `alt`; dekoratif memakai `alt=\"\"`.
- Lightbox memakai `role=\"dialog\"`, `aria-modal=\"true\"`, label judul.
- Tombol ikon memiliki label teks tersembunyi.
- Badge status selalu berteks, bukan hanya warna.
- Kontras overlay minimal 4,5:1.
- Animasi hover dinonaktifkan pada `prefers-reduced-motion`.
- Crop editor dapat dioperasikan keyboard (panah menggeser, `+`/`-` zoom).
- Error form diumumkan `role=\"alert\"`.

## 9. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `gallery.read` | Menu Galeri, grid CMS, detail |
| `gallery.upload` | Tombol Unggah Foto |
| `gallery.update` | Form edit, toggle tampil, simpan |
| `gallery.delete` | Tombol Hapus Foto |

Tanpa `gallery.update`, form read-only dan tombol simpan disembunyikan. Tanpa `gallery.delete`, aksi hapus tidak dirender.
