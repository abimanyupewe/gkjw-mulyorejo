# Documents — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar dokumen CMS | `/cms/documents` | `documents.read` | FR-DOC-001..006 |
| Unggah dokumen | `/cms/documents/new` | `documents.upload` | FR-DOC-001 |
| Detail dokumen | `/cms/documents/:id` | `documents.read` | FR-DOC-002..004, 006 |
| Format nomor | `/cms/documents/number-rules` | `documents.read` | FR-DOC-005 |
| Dokumen publik | `/dokumen` | publik | FR-DOC-003 |
| Detail publik | `/dokumen/[id]` | publik | FR-DOC-003 |

## 2. Daftar dokumen CMS

Header: \"Dokumen\" + deskripsi + tombol \"Unggah Dokumen\".

Filter: pencarian, kategori, visibilitas, status, tahun, tag, rentang tanggal.

Tabel:

| Kolom | Isi |
| :--- | :--- |
| Nomor | Nomor dokumen; `—` bila belum |
| Judul | Judul + deskripsi kecil (maks 1 baris) |
| Kategori | Badge netral |
| Visibilitas | Badge `Publik` hijau / `Privat` abu |
| Status | `Aktif` / `Diarsipkan` |
| Tanggal | Tanggal dokumen |
| Versi | `v2` |
| Aksi | Unduh, Detail, menu `⋯` (Unggah Versi, Arsipkan) |

State: skeleton 6 baris; empty \"Belum ada dokumen.\" + Unggah; empty filter + Reset; error; 403.

Mobile: kartu nomor/judul, badge, tanggal, aksi.

## 3. Unggah dokumen

Layout dua kolom: dropzone (45%) dan form (55%); mobile satu kolom.

### Berkas

- Dropzone menerima `.pdf`, `.docx`, `.xlsx`, maks 20 MB.
- Menampilkan nama, ukuran, tipe; tombol ganti/hapus.
- Setelah dipilih, tampilkan ikon tipe dan peringatan \"Berkas tidak dipindai malware. Hanya unggah berkas dari sumber tepercaya.\"
- Tidak ada pratinjau inline.

### Form metadata

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Judul | Input | 3–150 |
| Deskripsi | Textarea | maks 500 |
| Kategori | Select | mengubah field metadata tambahan |
| Tanggal dokumen | Date picker | tidak masa depan |
| Visibilitas | Radio Publik/Privat | default Privat |
| Tag | Tag input | maks 10 |
| Administrasi | Searchable select | opsional |

Metadata dinamis:

| Kategori | Field |
| :--- | :--- |
| `ADMINISTRASI` | Penerbit (opsional) |
| `KEUANGAN` | Periode `YYYY-MM` |
| `HUKUM` | Tanggal berlaku |
| `NOTULEN` | Tanggal rapat |
| `KEBIJAKAN` | Tanggal berlaku |
| `LAINNYA` | Tidak ada |

Nomor dokumen ditampilkan sebagai \"Dibuat otomatis setelah simpan\" dan preview format kategori.

Tombol \"Simpan Dokumen\" + \"Batal\". Setelah sukses, arahkan ke detail dengan toast \"Dokumen diunggah.\"

### Pesan validasi

| Kondisi | Pesan |
| :--- | :--- |
| Berkas > 20 MB | `Ukuran dokumen maksimal 20 MB.` |
| Tipe salah | `Tipe dokumen tidak didukung.` |
| Magic bytes salah | `Isi berkas tidak sesuai tipe.` |
| Judul < 3 | `Judul dokumen wajib diisi (3–150 karakter).` |
| Periode kosong | `Periode wajib diisi (YYYY-MM).` |
| Tanggal berlaku kosong | `Tanggal berlaku wajib diisi.` |
| Tanggal rapat kosong | `Tanggal rapat wajib diisi.` |
| Tag > 10 | `Maksimal 10 tag.` |
| Administrasi tidak ada | `Administrasi tidak ditemukan.` |

## 4. Detail dokumen

Header: nomor, judul, badge kategori/visibilitas/status, tanggal.

Layout dua kolom: metadata dan versi (65%) + panel aksi (35%); mobile satu kolom.

### Metadata

- Field dapat diedit bila `documents.update` dan status `ACTIVE`.
- Kategori dan nomor read-only dengan ikon kunci dan bantuan \"Tidak dapat diubah setelah nomor terbit.\"
- Visibilitas radio; perubahan menampilkan konfirmasi \"File akan dipindahkan dan URL publik lama tidak berlaku.\"
- Metadata kategori dinamis.
- Tag.
- Administrasi tertaut (tautan ke detail administrasi).

### Versi

Tabel versi: Versi, Berkas, Ukuran, Catatan, Diunggah oleh, Waktu, Aksi.

- Versi current diberi badge \"Aktif\".
- Tombol unduh per versi (izin privat).
- Tombol \"Unggah Versi Baru\" di atas; dialog file + catatan 5–300.
- Versi lama read-only.
- Tidak ada hapus versi.

### Panel aksi

- Unduh current (primary).
- Unggah Versi Baru.
- Arsipkan (dialog alasan 10–300).
- Pulihkan bila arsip.
- Tidak ada tombol hapus.

Arsip: dialog destruktif menjelaskan dokumen hilang dari publik tetapi file dan versi tetap disimpan.

## 5. Format nomor

Tabel per kategori: Kategori, Kode, Format, Nomor Berikutnya, Reset, Pratinjau, Aksi.

- Hanya AG (`documents.number.manage`) yang melihat tombol Ubah.
- Form: format (input dengan token yang dapat diklik), reset period, preview langsung.
- Token yang tersedia ditampilkan sebagai chip: `{seq}`, `{seq:3}`, `{code}`, `{year}`, `{month}`, `{roman_month}`.
- Pesan: `Format nomor wajib memuat token urutan.`, `Token nomor tidak dikenal.`, `Nomor dokumen sudah dipakai.`
- Peringatan: \"Perubahan hanya berlaku untuk nomor berikutnya. Nomor lama tidak berubah.\"

## 6. Dokumen publik `/dokumen`

- Header \"Dokumen\" + deskripsi.
- Pencarian, filter kategori, tahun, tag.
- Daftar kartu/baris: nomor, judul, kategori, tanggal, ukuran, tombol Unduh.
- Pagination 12.
- Hanya dokumen `PUBLIC` + `ACTIVE`.
- Badge kategori netral; tidak menampilkan status internal.
- Empty: \"Belum ada dokumen.\"; filter kosong: \"Tidak ada dokumen yang cocok.\" + Reset.
- Tombol unduh memicu download langsung dengan ikon; teks \"PDF · 512 KB\".
- Peringatan kecil: \"Dokumen diunduh apa adanya. Pastikan sumber tepercaya.\"
- Tidak ada preview inline.

### Detail publik

- Breadcrumb: Dokumen / Judul.
- Judul, nomor, kategori, tanggal, deskripsi, tag.
- Versi current dan ukuran.
- Tombol \"Unduh Dokumen\".
- Metadata dokumen tidak menampilkan informasi internal.
- Dokumen tidak ditemukan/arsip/privat → 404.
- SEO title/description dari judul/deskripsi.

## 7. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading CMS | Skeleton tabel |
| Loading publik | Skeleton 3 baris |
| Empty | Pesan + aksi |
| Error | \"Gagal memuat dokumen. Coba lagi.\" |
| Upload progress | Progress bar per file, dapat dibatalkan sebelum selesai |
| Upload gagal | Pesan per file; form tetap terisi |
| Signed URL expired | Toast \"Tautan unduhan kedaluwarsa. Minta ulang.\" |
| 403 privat | Halaman akses ditolak |
| 404 publik | Halaman tidak ditemukan |

Mobile: form upload satu kolom; tabel menjadi kartu; panel aksi menjadi sticky bottom bar; metadata panjang dapat dilipat.

## 8. Aksesibilitas

- Dropzone dapat dioperasikan keyboard dan memiliki label.
- Progress upload diumumkan `aria-live=\"polite\"`.
- Tabel memiliki caption/heading.
- Badge status selalu berteks.
- Dialog arsip/visibilitas memerangkap fokus; `Esc` membatalkan.
- Tombol unduh memiliki label yang menyebut judul.
- File input memiliki teks bantuan tipe dan ukuran.
- Kontras badge dan teks minimal 4,5:1.
- Tidak ada preview otomatis yang dapat mengeksekusi konten.
- Link unduhan publik memakai tombol, bukan ikon tanpa label.

## 9. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `documents.read` | Menu Dokumen, daftar, detail, versi |
| `documents.private.read` | Tombol unduh dokumen privat dan versi |
| `documents.upload` | Unggah dokumen dan versi baru |
| `documents.update` | Form metadata, visibilitas |
| `documents.archive` | Arsipkan/pulihkan |
| `documents.number.manage` | Ubah format nomor |

Tanpa `documents.private.read`, tombol unduh privat tampil nonaktif dengan bantuan \"Anda tidak memiliki akses ke dokumen privat.\" Tanpa `documents.update`, form read-only. Tanpa `documents.number.manage`, tab format nomor read-only.
