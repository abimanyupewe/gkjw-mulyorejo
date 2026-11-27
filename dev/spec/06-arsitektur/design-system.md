# Design System

Token dan aturan UI yang mengikat halaman publik dan CMS.

**Versi:** 0.1 · **Status:** Draft · **Referensi:** Development Document §19, ADR-010

## 1. Prinsip visual

- Flat modern: permukaan bersih, border tipis, shadow minimal.
- Dominan putih, aksen cokelat, pendukung cream dan beige.
- Satu aksen per layar. Warna aksen dipakai untuk aksi utama dan penanda aktif, bukan dekorasi.
- Kepadatan CMS lebih tinggi dari website publik, tetapi tetap lega untuk pengguna gereja yang tidak terbiasa sistem.
- Tidak ada animasi dekoratif. Animasi hanya untuk umpan balik aksi.

## 2. Token warna

Nilai brand tetap. Komponen memakai token semantik, bukan hex langsung.

| Token brand | Hex | Catatan kontras |
| :--- | :--- | :--- |
| `brand-white` | `#FFFFFF` | latar utama |
| `brand-offwhite` | `#F8F8F6` | latar alternatif |
| `brand-charcoal` | `#242424` | teks utama, kontras 14,6:1 di putih |
| `brand-gray` | `#777777` | teks sekunder, kontras 4,48:1 — hanya untuk teks ≥ 16 px reguler atau 14 px bold |
| `brand-border` | `#E7E5E4` | border |
| `brand-brown` | `#79543B` | aksen utama, kontras 5,1:1 di putih |
| `brand-cream` | `#F4EFE6` | latar pendukung |
| `brand-beige` | `#D8C2A7` | aksen pendukung, bukan untuk teks di putih |
| `brand-darkbrown` | `#392D25` | aksen gelap |

Token semantik:

| Token | Nilai | Dipakai |
| :--- | :--- | :--- |
| `surface` | `#FFFFFF` | kartu, dialog, tabel |
| `surface-muted` | `#F8F8F6` | header tabel, area nonaktif |
| `text` | `#242424` | teks utama |
| `text-muted` | `#777777` | metadata, placeholder, bantuan |
| `border` | `#E7E5E4` | garis |
| `accent` | `#79543B` | tombol utama, link, focus ring |
| `accent-foreground` | `#FFFFFF` | teks di atas aksen |
| `success` | `#2F6B4F` | status sukses |
| `warning` | `#8A5A00` | peringatan |
| `danger` | `#A03024` | error, hapus |
| `info` | `#2C5578` | informasi |

Aturan:

1. Warna status tidak boleh dipakai untuk teks kecil tanpa ikon atau label. Jangan mengandalkan warna saja.
2. `brand-gray` tidak boleh dipakai untuk teks < 16 px non-bold. Untuk teks 14 px pakai `#5F5F5F` (kontras 6,3:1).
3. Tidak ada warna baru di luar tabel ini. Kebutuhan baru masuk sebagai token, bukan hex.

## 3. Tipografi

| Peran | Font | Ukuran | Line height |
| :--- | :--- | :--- | :--- |
| Display publik | DM Serif Display | 40–56 px | 1,1 |
| H1 | Plus Jakarta Sans 700 | 32 px | 1,25 |
| H2 | Plus Jakarta Sans 700 | 24 px | 1,3 |
| H3 | Plus Jakarta Sans 600 | 20 px | 1,35 |
| Body | Plus Jakarta Sans 400 | 16 px | 1,6 |
| Body kecil | Plus Jakarta Sans 400 | 14 px | 1,5 |
| Label form | Plus Jakarta Sans 500 | 14 px | 1,4 |
| Caption | Plus Jakarta Sans 400 | 12 px | 1,4 |
| Angka tabel | Plus Jakarta Sans 400, `tabular-nums` | 14 px | 1,4 |

Aturan:

- Maksimal dua font per layar. DM Serif Display hanya untuk heading dekoratif publik, tidak di CMS.
- Panjang baris teks 60–75 karakter.
- Tidak memakai huruf kapital semua untuk kalimat; hanya untuk label singkat.

## 4. Spacing dan layout

Skala 4 px: `4, 8, 12, 16, 24, 32, 48, 64, 96`.

| Konteks | Aturan |
| :--- | :--- |
| Padding halaman publik | 16 px mobile, 24 px tablet, 32 px desktop |
| Padding halaman CMS | 16 px mobile, 24 px desktop |
| Jarak antar section publik | 64 px mobile, 96 px desktop |
| Jarak antar field form | 16 px; field terkait dalam grup 8 px |
| Container maksimum | 1200 px, rata tengah |
| Lebar form CMS | 640 px untuk form tunggal; 100% untuk form dua kolom |

Breakpoint: `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Mobile-first.

## 5. Radius dan elevasi

| Elemen | Radius |
| :--- | :--- |
| Button, input, select | 8 px |
| Card, dialog, dropdown, image container | 12 px |
| Badge, chip | 6 px |
| Accordion | 8 px |
| Navbar, tabel | 0 |

Shadow:

- `shadow-card`: `0 1px 2px rgba(36,36,36,0.06)`
- `shadow-overlay`: `0 8px 24px rgba(36,36,36,0.12)` untuk dialog dan dropdown
- Tidak ada shadow pada tombol dan tabel.

## 6. Komponen

Basis: shadcn/ui, ditambah komponen domain.

| Komponen | Aturan |
| :--- | :--- |
| Button | Varian `primary` (aksen), `secondary` (border), `ghost`, `danger`. Satu `primary` per layar. |
| Input / Select / Textarea | Label di atas, pesan bantuan di bawah, pesan error menggantikan bantuan. Tinggi 40 px. |
| Form field | Wajib: label, indikator wajib, pesan error dengan `aria-describedby`. |
| Table | Header `surface-muted`, baris 48 px, aksi baris di kolom terakhir. Mobile: berubah jadi daftar kartu di bawah `md`. |
| Badge status | Teks + warna. Contoh `Aktif`, `Menunggu Verifikasi`. |
| Dialog | Maksimal 560 px, judul, deskripsi, dua tombol. Aksi destruktif di kanan dengan varian `danger`. |
| Toast | Muncul kanan atas, hilang 5 detik, tidak untuk error yang butuh tindakan. |
| Pagination | Tombol sebelumnya/berikutnya + info `1–20 dari 137`. |
| Empty state | Ikon, satu kalimat penjelas, satu aksi utama. |
| Skeleton | Untuk tabel dan kartu, bukan untuk form. |
| Breadcrumb | Hanya di CMS, maksimal 3 level. |
| Sidebar CMS | Mengikuti permission; item tanpa akses tidak dirender. |

## 7. State wajib

Setiap layar dan komponen data wajib punya:

| State | Perilaku |
| :--- | :--- |
| Loading | Skeleton untuk list; spinner pada tombol submit dengan tombol dinonaktifkan |
| Empty | Pesan kosong + aksi (misalnya "Belum ada anggota. Tambah anggota.") |
| Error | Pesan penyebab + tombol "Coba lagi"; bukan halaman putih |
| Forbidden | Halaman 403 dengan tautan kembali ke dashboard |
| Success | Toast atau banner, bukan dialog |
| Disabled | Alasan terlihat (tooltip atau teks bantuan), bukan sekadar abu-abu |

## 8. Pola CMS

- Halaman list: judul, deskripsi singkat, tombol aksi utama, filter, tabel, pagination.
- Filter di atas tabel, satu baris, dapat dilipat di mobile.
- Aksi baris: maksimal 3 tombol terlihat, sisanya di menu `⋯`.
- Form panjang dipecah jadi section berjudul, bukan satu kolom panjang.
- Simpan dan batal selalu di posisi yang sama (kanan bawah pada desktop, sticky di mobile).
- Perubahan yang belum disimpan memicu peringatan saat navigasi.
- Hapus dan ubah status destruktif selalu lewat dialog konfirmasi dengan nama data disebut.

## 9. Pola website publik

- Navbar sticky, tinggi 64 px mobile, 80 px desktop, maksimal 7 item.
- Hero memakai satu gambar utama 16:9 dengan overlay teks yang tetap terbaca (kontras ≥ 4,5:1).
- Kartu berita dan event: gambar 16:9, judul maksimal 2 baris, tanggal, kategori.
- Galeri: grid 12 per halaman, 4 kolom desktop, 3 tablet, 2 mobile, lightbox dengan navigasi keyboard.
- FAQ: accordion, satu item terbuka per grup.
- Form kontak: 4 field, validasi inline, status pengiriman jelas.
- Footer: alamat, kontak, media sosial, navigasi sekunder.

## 10. Nada penulisan UI

- Bahasa Indonesia, sapaan netral, tidak memakai "Anda" berlebihan.
- Tombol memakai kata kerja: "Simpan", "Tambah Anggota", "Kirim Undangan".
- Judul halaman menyebut objek: "Anggota", bukan "Manajemen Data Anggota Jemaat".
- Pesan error menyebut apa yang salah dan cara memperbaiki.
- Tidak ada istilah teknis ke pengguna: "Terjadi kesalahan saat menyimpan. Coba lagi." bukan "500 Internal Server Error".
- Tidak ada singkatan yang tidak dikenal pengguna gereja.

## 11. Aksesibilitas

- Target WCAG 2.1 AA.
- Fokus terlihat: outline 2 px `accent` dengan offset 2 px.
- Urutan tab mengikuti urutan visual.
- Dialog menangkap fokus dan mengembalikannya saat ditutup.
- Ikon dekoratif `aria-hidden`; ikon aksi punya label teks atau `aria-label`.
- Tabel data memakai `<th scope="col">`.
- Form error diumumkan lewat `role="alert"` pada ringkasan error.
- Animasi menghormati `prefers-reduced-motion`.
