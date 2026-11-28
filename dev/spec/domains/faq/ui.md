# FAQ — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar FAQ | `/cms/faq` | `faq.read` | FR-FAQ-001..004 |
| Tambah/ubah FAQ | `/cms/faq/new`, `/cms/faq/:id/edit` | `faq.manage` | FR-FAQ-001..002 |
| Detail FAQ | `/cms/faq/:id` | `faq.read` | FR-FAQ-001..004 |
| Riwayat revisi | panel di detail | `faq.read` | FR-FAQ-004 |
| Kategori FAQ | `/cms/faq/categories` | `faq.read` | FR-FAQ-001 |
| FAQ publik | `/faq` | publik | FR-FAQ-003 |
| FAQ unggulan homepage | `/` | publik | FR-FAQ-003 |

## 2. Daftar FAQ CMS

Susunan:

1. Judul \"FAQ\" + deskripsi.
2. Tombol \"Tambah FAQ\".
3. Filter: pencarian, kategori, status, unggulan.
4. Tabel: Pertanyaan, Kategori, Status, Unggulan, Terbit, Diperbarui, Aksi.
5. Pagination 20.

Kolom:

| Kolom | Isi |
| :--- | :--- |
| Pertanyaan | Maks 2 baris + cuplikan jawaban |
| Kategori | Teks |
| Status | Badge `Draf`, `Terbit`, `Diarsipkan` |
| Unggulan | Ikon bintang + urutan, atau `—` |
| Terbit | Tanggal atau `—` |
| Diperbarui | Tanggal |
| Aksi | Lihat, Ubah, menu `⋯` (Terbitkan, Arsipkan, Riwayat) |

State: skeleton 6 baris; empty \"Belum ada FAQ.\" + Tambah; empty filter + Reset; error \"Gagal memuat FAQ. Coba lagi.\"; 403.

Mobile: kartu pertanyaan, kategori, status, aksi `⋯`.

## 3. Editor FAQ

Layout dua kolom: editor (70%) dan panel pengaturan (30%); mobile satu kolom.

### Editor

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Pertanyaan | Input/textarea | 5–150, penghitung |
| Jawaban | Rich text editor | Toolbar bold, italic, bullet, link; paragraf otomatis |

Toolbar:

- **B** bold, *I* italic.
- Daftar bullet dan bernomor.
- Link: dialog URL; hanya http/https/mailto.
- Tidak ada tombol gambar, PDF, tabel, atau embed.
- Tombol \"Hapus format\" untuk membersihkan tempelan.

Penghitung jawaban memakai teks polos, bukan panjang HTML: `423/500 karakter`. Bila melebihi, angka merah dan tombol simpan nonaktif.

Pratinjau di bawah editor memakai renderer yang sama dengan publik.

### Panel pengaturan

1. Kategori (select; tautan \"Kelola kategori\").
2. Unggulan homepage (toggle + urutan 0–4).
3. Status dan aksi: Simpan Draf, Terbitkan, Arsipkan.
4. Info: dibuat, diperbarui, revisi.

Unggulan hanya aktif bila FAQ `PUBLISHED`; jika `DRAFT`, toggle menampilkan bantuan \"Terbitkan FAQ sebelum menjadikannya unggulan.\"

### Pesan validasi

| Kondisi | Pesan |
| :--- | :--- |
| Pertanyaan kosong | `Pertanyaan wajib diisi (5–150 karakter).` |
| Pertanyaan > 150 | `Pertanyaan maksimal 150 karakter.` |
| Jawaban kosong | `Jawaban wajib diisi (20–500 karakter).` |
| Jawaban > 500 | `Jawaban maksimal 500 karakter.` |
| Gambar ditempel | `Gambar tidak diizinkan pada FAQ.` |
| Embed ditempel | `Embed tidak diizinkan pada FAQ.` |
| Link `javascript:` | `Tautan pada jawaban tidak valid.` |
| Kategori nonaktif | `Kategori FAQ tidak aktif.` |
| Unggulan ke-6 | `Maksimal 5 FAQ unggulan.` |
| Arsip tanpa alasan | `Alasan arsip wajib diisi (10–300 karakter).` |
| Konflik | `Data sudah diubah pengguna lain. Muat ulang halaman.` |

### Aksi dan modal

| Aksi | Perilaku |
| :--- | :--- |
| Simpan Draf | Simpan; toast \"Draf disimpan.\" |
| Terbitkan | Checklist: kategori aktif, pertanyaan, jawaban; konfirmasi |
| Arsipkan | Textarea alasan 10–300 + konfirmasi destruktif |
| Pulihkan revisi | Dialog snapshot + konfirmasi \"Buat revisi baru dari versi ini\" |
| Meninggalkan editor | Peringatan perubahan belum disimpan |

## 4. Detail dan riwayat

Header: pertanyaan, badge status, kategori, unggulan, waktu terbit.

Panel kanan: metadata, jawaban render, revisi terakhir.

Riwayat revisi berupa drawer:

- Daftar nomor, aksi, aktor, waktu.
- Klik menampilkan snapshot read-only.
- Revisi aktif diberi badge \"Aktif\".
- Tombol \"Pulihkan\" dengan konfirmasi.
- Tidak ada hapus revisi.

## 5. Kategori

Tabel: Nama, Slug, Deskripsi, Urutan, Jumlah FAQ, Terbit, Status, Aksi.

Form dialog: nama, slug otomatis, deskripsi, urutan, aktif. Drag-and-drop urutan atau tombol naik/turun.

Hapus hanya untuk kategori tanpa FAQ; jika dipakai, tombol hapus nonaktif dengan bantuan \"Nonaktifkan kategori agar tidak tampil di publik.\"

Pesan: `Nama kategori wajib diisi (2–80 karakter).`, `Slug sudah dipakai.`, `Kategori masih dipakai FAQ.`

## 6. FAQ publik `/faq`

### Header

- Judul \"Pertanyaan Umum\".
- Deskripsi singkat.
- Input pencarian dengan placeholder \"Cari pertanyaan...\" dan tombol hapus.
- Tidak ada filter kategori terpisah; kategori menjadi heading.

### Kelompok

- Setiap kategori adalah section dengan heading dan jumlah item.
- Accordion: satu item terbuka per kategori, item lain tertutup.
- Item pertama tidak otomatis terbuka.
- Jawaban mendukung bold, italic, paragraf, list, dan link.
- Link eksternal membuka tab baru dengan ikon kecil.
- Anchor `#faq-{id}` membuka item dan scroll ke posisi.
- `FAQPage` JSON-LD disisipkan untuk semua FAQ terbit.
- Empty: \"Belum ada FAQ.\"
- Pencarian kosong: \"Tidak ada FAQ yang cocok.\" + Reset.

### Perilaku accordion

- Klik judul membuka/menutup; membuka satu menutup yang lain dalam kategori yang sama.
- Kategori berbeda dapat terbuka bersamaan.
- Animasi tinggi halus; `prefers-reduced-motion` tanpa animasi.
- Tombol memiliki `aria-expanded` dan `aria-controls`.

## 7. Homepage

Section \"Pertanyaan Umum\":

- Maksimal 5 FAQ unggulan.
- Accordion ringkas, satu item terbuka.
- Tombol \"Lihat semua FAQ\" menuju `/faq`.
- Section disembunyikan bila tidak ada unggulan.
- Tidak ada pencarian di homepage.

## 8. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading CMS | Skeleton tabel |
| Loading publik | Skeleton heading + 3 baris accordion |
| Empty | Pesan + aksi |
| Error | \"Gagal memuat FAQ. Coba lagi.\" |
| 404 | Halaman tidak ditemukan |
| Forbidden | 403 + kembali |

Mobile: editor satu kolom; toolbar dapat digulir horizontal; tabel CMS menjadi kartu; accordion full width; target sentuh minimal 44 px.

## 9. Aksesibilitas

- Toolbar memiliki `aria-label` dan state aktif.
- Penghitung karakter diumumkan `aria-live=\"polite\"` saat mendekati batas.
- Accordion memakai tombol, bukan `div` klik.
- Fokus terlihat pada judul accordion dan link jawaban.
- `aria-expanded`, `aria-controls`, dan `hidden` konsisten.
- Link eksternal memiliki teks tambahan untuk pembaca layar.
- Kontras teks jawaban minimal 4,5:1.
- Error form `role=\"alert\"`.
- Tidak ada perangkap fokus di halaman publik.

## 10. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `faq.read` | Menu FAQ, daftar, detail, riwayat |
| `faq.manage` | Tambah/ubah FAQ, kategori |
| `faq.publish` | Terbitkan, Arsipkan, Pulihkan revisi |

Tanpa `faq.manage`, tombol tambah/ubah dan kategori disembunyikan. Tanpa `faq.publish`, aksi status disembunyikan; editor FAQ `PUBLISHED` menjadi read-only dengan banner \"FAQ terbit hanya dapat diubah oleh pengguna dengan izin publikasi.\"
