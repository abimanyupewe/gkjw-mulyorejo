# Content — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar konten | `/cms/content` | `content.read` | FR-CNT-001..003 |
| Tambah konten | `/cms/content/new` | `content.create` | FR-CNT-001 |
| Editor konten | `/cms/content/:id/edit` | `content.update` | FR-CNT-001..005 |
| Detail konten | `/cms/content/:id` | `content.read` | FR-CNT-002..005 |
| Riwayat revisi | panel di detail | `content.read` | FR-CNT-003 |
| Kategori | `/cms/content/categories` | `content.read` | FR-CNT-001 |
| Tag | `/cms/content/tags` | `content.read` | FR-CNT-001 |
| Berita publik | `/berita` | publik | FR-CNT-003, FR-CNT-004 |
| Detail berita | `/berita/[slug]` | publik | FR-CNT-004 |
| Renungan publik | `/renungan` | publik | FR-CNT-003 |
| Detail renungan | `/renungan/[slug]` | publik | FR-CNT-004 |
| Halaman statis | `/halaman/[slug]` | publik | FR-CNT-004 |
| Pengumuman homepage | `/` | publik | FR-CNT-003 |

## 2. Daftar konten CMS

Susunan:

1. Judul "Konten" dan deskripsi singkat.
2. Tombol "Tambah Konten".
3. Filter: pencarian judul/slug, tipe, status, kategori, rentang tanggal, unggulan.
4. Tabel: Judul, Tipe, Kategori, Status, Terbit, Diperbarui, Aksi.

Kolom:

| Kolom | Isi |
| :--- | :--- |
| Judul | Judul + slug kecil di bawah |
| Tipe | Badge netral: Berita, Pengumuman, Renungan, Halaman |
| Kategori | Teks |
| Status | Badge: `Draf` abu, `Terjadwal` biru, `Terbit` hijau, `Diarsipkan` netral |
| Terbit | `dd MMM yyyy HH:mm` atau `—` |
| Diperbarui | `dd MMM yyyy HH:mm` |
| Aksi | "Lihat", "Ubah", menu `⋯` (Pratinjau, Jadwalkan, Arsipkan) |

State: skeleton 6 baris; kosong "Belum ada konten." + Tambah; empty filter + Reset; error "Gagal memuat konten. Coba lagi."; 403.

Mobile: kartu judul (maks 2 baris), tipe, status, tanggal; aksi di `⋯`.

## 3. Editor konten

Layout dua kolom: editor (70%) dan panel pengaturan (30%); pada mobile satu kolom dengan tab "Isi" dan "Pengaturan".

### Kolom utama

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| `title` | Input teks besar | 5–150; slug terisi otomatis |
| `slug` | Input teks | Pratinjau URL `/berita/{slug}`; read-only setelah terbit |
| `excerpt` | Textarea 3 baris | Maks 300, penghitung |
| `body` | Markdown editor | Toolbar bold, italic, heading, list, link, quote; tab Tulis/Pratinjau |

Toolbar menyisipkan sintaks Markdown, bukan HTML. Tombol "Pratinjau" memanggil render server dan menampilkan hasil tersanitasi. Tidak ada tombol unggah gambar inline; media dikelola di panel Media.

### Panel pengaturan

Bagian berurutan:

1. **Publikasi**: status, tombol "Simpan Draf", "Terbitkan", "Jadwalkan".
2. **Organisasi**: tipe, kategori, tag (multi-select maks 10), event (searchable select opsional), unggulan homepage.
3. **Media**: tombol "Tambah Gambar"; grid media; badge "Cover"; aksi jadikan cover, ubah alt/caption, hapus. Dropzone menerima jpg/png/webp maks 5 MB. Cover memakai crop 16:9; media lain bebas.
4. **SEO**: accordion berisi meta title, meta description, OG title, OG description, OG image. Semua opsional dengan fallback.
5. **Riwayat**: tautan "Lihat riwayat revisi".

### Aksi dan modal

| Aksi | Modal/Perilaku |
| :--- | :--- |
| Simpan Draf | Simpan tanpa validasi terbit; toast "Draf disimpan." |
| Terbitkan | Checklist: judul, slug, kategori, isi, cover untuk berita; konfirmasi |
| Jadwalkan | Date-time picker WIB, minimal 5 menit; konfirmasi ringkasan waktu |
| Batalkan jadwal | Konfirmasi; kembali `DRAFT` |
| Arsipkan | Textarea alasan 10–300 + konfirmasi destruktif |
| Pulihkan revisi | Dialog membandingkan judul/waktu; konfirmasi "Buat revisi baru dari versi ini" |

Peringatan navigasi bila ada perubahan belum disimpan. Jangan autosave ke server; simpan draf lokal maksimal 24 jam dan tawarkan pemulihan saat editor dibuka.

### Pesan validasi

| Kondisi | Pesan |
| :--- | :--- |
| Judul < 5 | `Judul wajib diisi (5–150 karakter).` |
| Slug duplikat | `Slug sudah dipakai konten lain.` |
| Slug diubah setelah terbit | `Slug tidak dapat diubah setelah konten terbit.` |
| Isi < 50 | `Isi konten wajib diisi (minimal 50 karakter).` |
| Kategori kosong | `Kategori wajib dipilih.` |
| Tag > 10 | `Maksimal 10 tag.` |
| Meta title > 60 | `Meta title maksimal 60 karakter.` |
| Meta description > 160 | `Meta description maksimal 160 karakter.` |
| Berita tanpa cover | `Berita wajib memiliki gambar cover sebelum terbit.` |
| Jadwal terlalu dekat | `Jadwal terbit minimal 5 menit dari sekarang.` |
| Arsip tanpa alasan | `Alasan arsip wajib diisi (10–300 karakter).` |
| Konflik simpan | `Data sudah diubah pengguna lain. Muat ulang halaman.` |

## 4. Detail dan riwayat revisi

Header: judul, badge tipe/status, kategori, waktu terbit, penulis, tombol "Ubah"/"Pratinjau".

Panel kanan: cover, tag, event, SEO ringkas, statistik revisi.

Riwayat revisi berupa drawer:

- Daftar revisi terbaru: nomor, aksi, aktor, waktu.
- Klik revisi membuka snapshot read-only dengan tombol "Pulihkan".
- Revisi saat ini diberi badge "Aktif".
- Tidak ada tombol hapus.

## 5. Kategori dan tag

### Kategori

Tabel: Nama, Slug, Deskripsi, Urutan, Jumlah Konten, Status, Aksi.

Form dialog: nama, slug otomatis, deskripsi, urutan, aktif. Pesan: "Nama kategori sudah dipakai.", "Kategori masih dipakai konten; nonaktifkan saja."

### Tag

Daftar tag dengan kolom Nama, Slug, Jumlah Konten. Form tambah sederhana. Tidak ada edit slug setelah dipakai; hapus tidak tersedia.

## 6. Halaman publik

### Berita `/berita`

- Hero judul "Berita" dan deskripsi singkat.
- Filter kategori (chip) dan pencarian.
- Grid kartu: 3 kolom desktop, 2 tablet, 1 mobile; gambar 16:9; judul maksimal 2 baris; tanggal + kategori.
- Pagination 9 per halaman dengan info `1–9 dari 24`.
- Empty: "Belum ada berita."
- Skeleton kartu saat memuat.
- SEO: title "Berita — GKJW Jemaat Mulyorejo", description dari pengaturan situs.

### Detail berita `/berita/[slug]`

- Breadcrumb: Berita / Judul.
- Judul, tanggal, kategori, penulis opsional.
- Cover 16:9 dengan alt text.
- Isi maksimal 720 px, tipografi nyaman, heading, list, tautan.
- Galeri media di bawah isi (grid, lightbox).
- Kartu event terkait bila ada.
- Tombol berbagi: WhatsApp, Facebook, X, "Salin tautan" (feedback toast).
- "Berita lain" maksimal 3 kartu.
- Metadata Open Graph dan canonical.
- Konten arsip → halaman 410 "Konten ini sudah tidak tersedia." dengan tautan ke Berita.
- Konten tidak ada → 404.

### Renungan `/renungan` dan `/renungan/[slug]`

Pola sama dengan berita; kartu tanpa filter kategori, urut terbaru. Detail menampilkan ayat/refleksi bila ada di isi Markdown.

### Halaman statis `/halaman/[slug]`

Layout satu kolom tanpa kartu terkait; tetap memakai navbar/footer dan metadata SEO. Halaman `PAGE` tidak muncul di daftar berita, tetapi masuk sitemap bila terbit.

### Pengumuman di homepage

- Daftar pengumuman terbit terbaru, maksimal 3.
- Kartu ringkas dengan tanggal; tautan hanya bila memiliki slug/halaman.
- Bila tidak ada, section disembunyikan.

## 7. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading CMS | Skeleton tabel/editor |
| Empty CMS | Pesan + aksi utama |
| Error CMS | "Gagal memuat konten. Coba lagi." |
| Forbidden | 403 + kembali ke dashboard |
| Loading publik | Skeleton kartu; detail skeleton judul + paragraf |
| Empty publik | "Belum ada konten." |
| Error publik | Halaman error ramah + tautan Beranda |

Mobile editor: sticky action bar "Simpan" + menu "Terbitkan"; panel pengaturan menjadi accordion. Media grid 2 kolom. Tabel CMS menjadi kartu.

## 8. Aksesibilitas

- Editor Markdown dapat dioperasikan keyboard; toolbar punya `aria-label`.
- Pratinjau diumumkan `aria-live="polite"` setelah render.
- Semua gambar memiliki alt text; cover wajib alt.
- Status tidak hanya warna; badge selalu berteks.
- Modal menangkap fokus dan mengembalikan ke pemicu.
- Lightbox galeri: panah kiri/kanan, `Esc`, fokus pada tombol tutup.
- Kontras teks di atas cover memakai overlay; minimum 4,5:1.
- Form error diumumkan `role="alert"`.
- `prefers-reduced-motion` menonaktifkan animasi kartu.

## 9. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `content.read` | Menu Konten, daftar, detail, riwayat |
| `content.create` | Tombol Tambah, unggah media |
| `content.update` | Tombol Ubah, kategori/tag, media |
| `content.publish` | Terbitkan, Jadwalkan, Batalkan jadwal; edit konten terbit |
| `content.archive` | Arsipkan, Pulihkan revisi |

Tanpa `content.publish`, tombol terbit/jadwal disembunyikan dan field editor untuk konten `PUBLISHED` menjadi read-only dengan banner "Konten terbit hanya dapat diubah oleh pengguna dengan izin publikasi."
