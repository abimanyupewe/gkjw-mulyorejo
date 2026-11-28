# Contact — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Kontak publik | `/kontak` | publik | FR-CON-001, FR-CON-005 |
| Daftar pesan | `/cms/contact` | `contact.read` | FR-CON-002..003 |
| Detail pesan | `/cms/contact/:id` | `contact.read` | FR-CON-002..004 |
| Balas pesan | panel di detail | `contact.reply` | FR-CON-004 |
| Hapus permanen | dialog di detail | `contact.delete` | FR-CON-006 |

## 2. Halaman kontak publik

### Susunan

1. Hero singkat: \"Hubungi Kami\" + deskripsi.
2. Dua kolom: form (60%) dan informasi kontak (40%).
3. Pada mobile: form dulu, informasi di bawah.

### Informasi kontak

Dari `website_settings`:

- Alamat.
- Telepon (tautan `tel:`).
- WhatsApp (tautan `https://wa.me/...`).
- Email (tautan `mailto:`).
- Peta tertanam atau tautan eksternal.
- Sosial media.
- Jam layanan sekretariat (teks statis bila tersedia).

Bila field kosong, baris disembunyikan.

### Form

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Nama | Input | 2–100, autocomplete `name` |
| Email | Input `type=email` | 2–120, autocomplete `email` |
| Subjek | Input | 5–150 |
| Pesan | Textarea 6 baris | 20–2.000, penghitung |
| Persetujuan | Checkbox | wajib; tautan kebijakan privasi |
| Honeypot | Input tersembunyi | `tabindex=-1`, `autocomplete=off`, `aria-hidden=true` |

Tombol \"Kirim Pesan\" primary; saat mengirim berubah \"Mengirim...\" dan nonaktif. Form mengirim `Idempotency-Key` yang dibuat saat halaman dimuat.

### State

| State | Tampilan |
| :--- | :--- |
| Idle | Form kosong |
| Mengirim | Tombol loading, field nonaktif |
| Sukses | Panel pengganti: \"Pesan Anda sudah kami terima. Kami akan membalas melalui email.\" + tombol \"Kirim pesan lain\" |
| Validasi | Error per field, fokus ke field pertama yang salah |
| Rate limit | Banner \"Terlalu banyak pengiriman. Coba lagi beberapa menit lagi.\" |
| Server error | Banner \"Pesan gagal dikirim. Coba lagi.\" Form tetap terisi |
| Redis down | Banner layanan tidak tersedia |

### Pesan validasi

| Kondisi | Pesan |
| :--- | :--- |
| Nama < 2 | `Nama wajib diisi (2–100 karakter).` |
| Email invalid | `Email tidak valid.` |
| Subjek < 5 | `Subjek wajib diisi (5–150 karakter).` |
| Pesan < 20 | `Pesan wajib diisi (20–2.000 karakter).` |
| Pesan > 2.000 | `Pesan maksimal 2.000 karakter.` |
| Consent kosong | `Persetujuan pemrosesan data wajib dicentang.` |

Jangan tampilkan apakah email/IP terkena rate limit; cukup pesan generik.

## 3. Daftar pesan CMS

### Header

- Judul \"Pesan Kontak\".
- Ringkasan kartu status: Baru, Dalam Proses, Selesai, Spam.
- Tombol \"Muat Ulang\".

### Filter

- Pencarian nama/email/subjek/isi.
- Status multi-select chip.
- Rentang tanggal.
- Urutan terbaru/terlama.

### Tabel

| Kolom | Isi |
| :--- | :--- |
| Pengirim | Nama + email kecil |
| Subjek | Maks 1 baris + cuplikan pesan |
| Status | Badge berteks |
| Diterima | `dd MMM yyyy HH:mm` |
| Dibaca | \"Belum dibaca\" atau waktu |
| Aksi | Buka |

Baris belum dibaca memakai teks tebal dan titik biru. Spam memakai latar merah muda tipis.

State: skeleton 6 baris; empty \"Belum ada pesan.\"; empty filter + Reset; error; 403.

Mobile: kartu pengirim, subjek, status, waktu.

## 4. Detail pesan

Layout dua kolom: pesan (65%) dan panel aksi (35%); mobile satu kolom.

### Pesan

- Header: subjek, badge status, waktu masuk.
- Pengirim: nama, email (tautan mailto), tombol \"Salin email\".
- Isi pesan dengan `white-space: pre-wrap`; HTML di-escape.
- Tidak ada IP, user agent, atau hash yang ditampilkan.
- Persetujuan: \"Pengirim menyetujui pemrosesan data pada ...\".

### Panel aksi

- Status select + tombol \"Simpan Status\".
- Tombol cepat: \"Tandai Dalam Proses\", \"Tandai Selesai\", \"Tandai Spam\".
- Spam membuka dialog alasan 5–300.
- Tombol \"Balas\" membuka composer.
- Tombol \"Hapus Permanen\" hanya AG, di bagian bawah dengan gaya danger.

### Riwayat

Timeline kronologis:

- Pesan diterima.
- Dibaca pertama kali oleh ...
- Perubahan status (dari audit log) dengan aktor dan waktu.
- Balasan dibuat, dikirim, gagal, atau diulang.

Tidak menampilkan hash IP. Bila audit log tidak tersedia, tampilkan timestamp status dan balasan.

## 5. Balas pesan

Composer di bawah pesan atau drawer di mobile:

- Textarea teks polos 6 baris, 20–2.000, penghitung.
- Info penerima: email asli (read-only).
- Peringatan bila pesan `SPAM`: composer disembunyikan.
- Peringatan bila pesan `RESOLVED`: \"Mengirim balasan akan membuka kembali pesan menjadi Dalam Proses.\"
- Tombol \"Kirim Balasan\".

Setelah kirim:

- Balasan muncul di timeline dengan status `Menunggu`.
- UI melakukan polling maksimal 5 kali (interval 3 detik) atau refresh manual.
- `SENT` menampilkan centang hijau dan waktu.
- `FAILED` menampilkan error dan tombol \"Kirim Ulang\" (maks 3).
- `QUEUED` lebih dari 2 menit menampilkan catatan \"Masih dalam antrean.\"

Pesan validasi: `Balasan wajib diisi (20–2.000 karakter).`, `Pesan spam tidak dapat dibalas.`, `Email penerima tidak valid.`

## 6. Hapus permanen

Dialog:

- Judul \"Hapus pesan permanen?\".
- Penjelasan: pesan dan seluruh balasan dihapus, tidak dapat dipulihkan, dan audit tidak menyimpan isi.
- Input konfirmasi: ketik `HAPUS`.
- Tombol kanan `danger` \"Hapus Permanen\", nonaktif sampai teks benar.
- Fokus awal pada input konfirmasi.

Setelah sukses: redirect ke daftar dengan toast \"Pesan dihapus permanen.\" Error: 403, 404, 422.

## 7. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading detail | Skeleton header + paragraf |
| Pesan tidak ada | 404 + kembali |
| Konflik status | Banner \"Data sudah diubah pengguna lain. Muat ulang.\" |
| Balasan gagal | Baris gagal + tombol kirim ulang |
| Rate limit balasan | Banner \"Terlalu banyak balasan. Coba lagi nanti.\" |
| Email provider down | Banner + status gagal, bukan crash |

Mobile: aksi status menjadi sticky bottom bar; composer full-screen drawer; timeline satu kolom; tabel menjadi kartu.

## 8. Aksesibilitas

- Semua field memiliki label dan `autocomplete` yang tepat.
- Error diumumkan `role=\"alert\"`; fokus ke field pertama yang salah.
- Checkbox persetujuan memiliki tautan kebijakan yang dapat dibaca pembaca layar.
- Status memakai teks, bukan warna saja.
- Dialog hapus memerangkap fokus dan mendukung `Esc` untuk batal.
- Composer mendukung `Ctrl/Cmd+Enter` untuk mengirim dengan konfirmasi.
- Timeline memakai daftar semantik dan waktu `datetime`.
- Kontras badge memenuhi 4,5:1.
- Tidak ada informasi sensitif (IP/hash) di DOM.

## 9. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `contact.read` | Menu Pesan Kontak, daftar, detail, riwayat |
| `contact.reply` | Tombol Balas dan composer |
| `contact.spam` | Kontrol status dan spam |
| `contact.delete` | Tombol Hapus Permanen |

Tanpa `contact.spam`, status read-only. Tanpa `contact.reply`, composer disembunyikan. Tanpa `contact.delete`, aksi hapus tidak dirender.
