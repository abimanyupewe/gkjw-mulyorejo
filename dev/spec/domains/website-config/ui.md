# Website Configuration — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Konfigurasi website | `/cms/website` | `website_config.read` | FR-WEB-001..005 |
| Navigasi header | tab `/cms/website/navigation` | `website_config.read` | FR-WEB-001 |
| Footer | tab `/cms/website/footer` | `website_config.read` | FR-WEB-002 |
| Pengumuman | tab `/cms/website/announcements` | `website_config.read` | FR-WEB-003 |
| Tema musiman | tab `/cms/website/themes` | `website_config.read` | FR-WEB-004 |
| Pengaturan situs | tab `/cms/website/settings` | `website_config.read` | FR-WEB-005 |
| Header publik | semua halaman publik | publik | FR-WEB-001, FR-WEB-003 |
| Footer publik | semua halaman publik | publik | FR-WEB-002 |
| Tema publik | semua halaman publik | publik | FR-WEB-004 |

## 2. Kerangka CMS

Halaman memiliki:

- Judul \"Konfigurasi Website\" dan deskripsi singkat.
- Tab horizontal: Navigasi, Footer, Pengumuman, Tema Musiman, Pengaturan.
- Tombol \"Lihat Website\" di kanan atas (membuka tab baru).
- Banner kuning bila ada perubahan yang belum disimpan.
- Setiap tab memuat data sendiri; tab yang tidak diakses tidak memuat data.

Tab tanpa `website_config.manage` bersifat read-only; tombol simpan, tambah, hapus, dan drag-and-drop disembunyikan.

## 3. Navigasi header

Layout dua kolom: editor pohon (60%) dan pratinjau (40%); mobile satu kolom dengan tombol \"Pratinjau\".

### Editor

- Daftar item dapat di-drag; drop ke dalam item menjadikannya submenu (maksimal level 2).
- Setiap baris: handle drag, label, URL, badge \"Nonaktif\", menu `⋯` (Ubah, Tambah Submenu, Hapus).
- Tombol \"Tambah Menu\" di atas.
- Penghitung: `7/7 menu utama`, `12/12 total item`.
- Peringatan saat mendekati batas.
- Item nonaktif tampil redup; anak dari induk nonaktif diberi catatan \"Tidak tampil karena induk nonaktif\".

### Dialog item

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Label | Input | 1–50 |
| Tipe tautan | Radio Internal/Eksternal | |
| URL | Input | Internal: `/...`; eksternal: `https://...` |
| Target | Select \"Tab sama\" / \"Tab baru\" | Eksternal default tab baru |
| Induk | Select item level 1 | Kosong = menu utama |
| Urutan | Number | 0–999 |
| Aktif | Toggle | |

Pesan error:

| Kondisi | Pesan |
| :--- | :--- |
| Label kosong | `Label menu wajib diisi (1–50 karakter).` |
| URL internal salah | `URL internal harus diawali /.` |
| URL eksternal salah | `URL eksternal harus menggunakan https://.` |
| Level 3 | `Submenu maksimal dua level.` |
| Menu utama > 7 | `Maksimal 7 menu utama pada header.` |
| Total > 12 | `Maksimal 12 item navigasi header.` |
| Hapus berisi submenu | Dialog konfirmasi \"Submenu ikut terhapus.\" |

### Pratinjau

- Desktop 1440 px dan mobile 390 px.
- Menampilkan header lengkap dengan dropdown submenu.
- Item nonaktif tidak tampil.
- Perubahan langsung terlihat sebelum disimpan.

## 4. Footer

Layout: form teks (40%) dan editor grup (60%).

### Form teks

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Tentang footer | Textarea | maks 300 |
| Copyright | Input | maks 120; token `{year}` |
| Sosial | Repeater | maks 6; platform + URL |

Repeater sosial: select platform (Facebook, Instagram, YouTube, TikTok, WhatsApp, X), input URL, tombol hapus. Tombol \"Tambah Sosial\" nonaktif saat 6.

### Editor grup

- Maksimal 4 grup; setiap grup memiliki nama (1–40), urutan, dan maksimal 8 tautan.
- Tautan memakai dialog yang sama dengan navigasi, dengan `location=FOOTER`.
- Grup kosong diberi badge \"Tidak tampil\".
- Drag-and-drop antar grup diizinkan; pindah grup mengubah `groupLabel`.

Pratinjau footer menampilkan 4 kolom desktop dan accordion mobile.

Pesan: `Maksimal 4 grup footer.`, `Maksimal 8 tautan per grup.`, `Maksimal 6 tautan sosial.`, `Platform sosial duplikat.`

## 5. Pengumuman

Daftar kartu/tabel: pesan (maks 2 baris), status efektif, periode, tautan, urutan, aksi.

Badge status:

| Status | Warna | Teks |
| :--- | :--- | :--- |
| `ACTIVE` | hijau | Aktif |
| `SCHEDULED` | biru | Terjadwal |
| `EXPIRED` | netral | Kedaluwarsa |
| `INACTIVE` | abu | Nonaktif |

Form dialog:

- Pesan textarea 3 baris + penghitung 200.
- Tautan opsional: label + URL + tipe.
- Mulai (date-time WIB), selesai opsional.
- Aktif toggle.
- Urutan.

Peringatan saat sudah 5 aktif: banner \"Maksimal 5 pengumuman aktif. Nonaktifkan salah satu terlebih dahulu.\" Tombol simpan nonaktif.

Aksi cepat: Aktifkan/Nonaktifkan, Ubah, Hapus (konfirmasi).

Pratinjau bar di atas header, termasuk tampilan reduced motion (statis).

## 6. Tema musiman

### Daftar tema

Kartu grid 3 kolom:

- Swatch tiga warna.
- Nama, slug, periode.
- Badge: `Aktif manual`, `Terjadwal`, `Periode aktif`, `Nonaktif`.
- Tombol \"Aktifkan Sekarang\" atau \"Nonaktifkan\".
- Menu `⋯`: Ubah, Unggah Hero, Hapus.

Tema yang sedang efektif diberi border primary dan label \"Sedang dipakai\".

### Form tema

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Nama | Input | 3–60 |
| Slug | Input | otomatis |
| Deskripsi | Textarea | maks 200 |
| Primary | Color picker + hex | kontras dicek langsung |
| Accent | Color picker + hex | |
| Surface | Color picker + hex | |
| Hero | Dropzone 16:9 | crop 16:9, alt text wajib |
| Mulai | Date-time | wajib bila terjadwal |
| Selesai | Date-time | wajib bila terjadwal |
| Jadwalkan otomatis | Toggle | `isEnabled` |

Pratinjau langsung: tombol primary, link accent, latar surface, hero. Indikator kontras: hijau \"Kontras 7,2:1\" atau merah \"Kontras 3,1:1 — minimum 4,5:1\".

Pesan: `Periode bertabrakan dengan tema lain.`, `Waktu selesai harus setelah waktu mulai.`, `Warna primary tidak memenuhi kontras minimum.`, `Gambar hero harus 16:9.`, `Tema sedang aktif; nonaktifkan sebelum menghapus.`

Aktivasi manual: dialog \"Tema akan berlaku di seluruh website sampai dinonaktifkan. Tema manual lain akan dinonaktifkan.\"

## 7. Pengaturan situs

Form panjang dengan section collapsible:

1. **Identitas**: nama gereja, tagline, deskripsi, logo (upload + alt), favicon.
2. **Kontak**: alamat, telepon, WhatsApp, email, URL peta.
3. **Sosial**: repeater maksimal 6.
4. **Footer**: tentang, copyright.
5. **SEO**: meta title, meta description, OG image (16:9) dengan preview kartu.
6. **Zona waktu**: read-only `Asia/Jakarta`.

Setiap upload menampilkan pratinjau, ukuran, dan tombol hapus. Logo tanpa gambar memakai inisial gereja pada pratinjau.

Pesan: `Nama gereja wajib diisi (3–120 karakter).`, `Nomor WhatsApp tidak valid.`, `Email tidak valid.`, `Favicon harus PNG 512×512.`, `Gambar OG harus 16:9.`, `Meta title maksimal 60 karakter.`, `Meta description maksimal 160 karakter.`, `Maksimal 6 tautan sosial.`

Perubahan belum disimpan memicu dialog konfirmasi saat pindah tab.

## 8. Tampilan publik

### Announcement bar

- Di atas header, tinggi 40–48 px.
- Warna primary/accent tema; teks putih/terang dengan kontras ≥ 4,5:1.
- Satu item statis; lebih dari satu bergiliran setiap 6 detik dengan fade.
- Tombol tutup `×` di kanan; menyimpan id di `sessionStorage`.
- Reduced motion: statis, item pertama, tanpa rotasi otomatis.
- Tidak mengambil ruang bila tidak ada pengumuman aktif.

### Header

- Logo kiri, navigasi tengah/kanan, CTA \"Hubungi Kami\" opsional.
- Maksimal 7 menu utama.
- Submenu dropdown dengan fokus keyboard; `Esc` menutup.
- Menu aktif ditandai garis bawah dan `aria-current=\"page\"`.
- Mobile: tombol hamburger, drawer dari kanan, submenu accordion; fokus terperangkap.
- Sticky saat scroll dengan bayangan tipis; reduced motion tanpa animasi.

### Footer

- Desktop 4 kolom: tentang + sosial, 3 grup tautan.
- Mobile accordion per grup.
- Copyright di bawah dengan tahun berjalan.
- Tautan eksternal `target=\"_blank\" rel=\"noopener noreferrer\"`.
- Logo dan alamat kontak.

### Tema

- Token CSS disuntikkan server-side pada `<html>` agar tidak ada flash.
- Hanya homepage memakai hero tema; halaman lain memakai warna.
- Tema default dipakai bila tidak ada tema efektif.
- Badge tema tidak ditampilkan di publik.

## 9. State dan aksesibilitas

| State | Tampilan |
| :--- | :--- |
| Loading CMS | Skeleton tab |
| Empty navigasi | \"Belum ada menu.\" + Tambah |
| Empty pengumuman | \"Belum ada pengumuman.\" |
| Empty tema | \"Belum ada tema musiman.\" |
| Error simpan | Banner + toast, data form dipertahankan |
| Konflik | \"Data sudah diubah pengguna lain. Muat ulang halaman.\" |
| 403 | Halaman akses ditolak |

- Semua kontrol memiliki label; color picker memiliki input hex sebagai fallback.
- Drag-and-drop memiliki tombol naik/turun sebagai alternatif keyboard.
- Dialog mengembalikan fokus ke pemicu.
- Status memakai teks, bukan hanya warna.
- Kontras teks pada announcement/theme diuji.
- `prefers-reduced-motion` menonaktifkan rotasi dan transisi.
- Pratinjau header/footer diberi label `aria-label`.
