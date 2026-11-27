# Events — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar event | `/cms/events` | `events.read` | FR-EVT-001 |
| Tambah event | `/cms/events/new` | `events.manage` | FR-EVT-001 |
| Detail event | `/cms/events/:id` | `events.read` | FR-EVT-001..005 |
| Event publik | `/kegiatan` | publik | FR-EVT-001, FR-EVT-002 |
| Detail event publik | `/kegiatan/:slug` | publik | FR-EVT-001..004 |

## 2. Daftar event

Susunan:

1. Judul "Kegiatan" + deskripsi singkat.
2. Tombol "Tambah Event" (bila `events.manage`).
3. Filter: pencarian, kategori, status, bulan.
4. Tabel: Judul, Kategori, Jadwal, Peserta, Pendaftaran, Status, Aksi.
5. Pagination.

Status badge event: `DRAFT` abu "Draf", `PUBLISHED` hijau "Terbit", `COMPLETED` biru "Selesai", `CANCELLED` merah "Dibatalkan".

Status pendaftaran: `OPEN` hijau "Dibuka", `SCHEDULED` biru "Terjadwal", `FULL` kuning "Penuh", `CLOSED` abu "Ditutup".

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton tabel 5 baris |
| Empty | "Belum ada event." + tombol Tambah |
| Empty filter | "Tidak ada event yang cocok." + Reset |
| Error | "Gagal memuat daftar event. Coba lagi." |
| Forbidden | 403 |

Mobile: kartu dengan judul, tanggal rentang, kategori, badge status, jumlah peserta.

## 3. Form event

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 1 | `title` | Judul event | 3–150 karakter |
| 2 | `slug` | Slug URL | Terisi otomatis dari judul, dapat diubah |
| 3 | `category` | Kategori | Select lima kategori |
| 4 | `description` | Deskripsi | Rich text ringan, maks 5.000 karakter |
| 5 | `coverImageUrl` | Gambar sampul | Rasio 16:9, opsional |
| 6 | `isPublic` | Tampilkan di website | Checkbox default aktif |

Aksi: "Simpan Draf", "Simpan & Publikasikan" (bila `events.manage`). Publikasi memerlukan minimal satu jadwal dan deskripsi, sehingga tombol menampilkan tooltip bila belum lengkap.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Judul kosong | `Judul event wajib diisi.` |
| Slug format salah | `Slug hanya huruf kecil, angka, dan tanda hubung.` |
| Deskripsi kosong saat publikasi | `Deskripsi wajib diisi sebelum publikasi.` |
| Tanpa jadwal saat publikasi | `Tambahkan minimal satu jadwal event.` |
| Gambar bukan 16:9 | `Gunakan gambar dengan rasio 16:9.` |

## 4. Detail event

Header:

- Judul, kategori, badge status, rentang tanggal.
- Tombol "Ubah", "Publikasikan", "Tandai Selesai", "Batalkan", menu `⋯`.
- Ringkasan: jumlah jadwal, peserta aktif, status pendaftaran, sisa kuota.

Tab:

| Tab | Isi |
| :--- | :--- |
| Jadwal | Daftar jadwal + tambah/ubah/hapus |
| Pendaftaran | Konfigurasi periode, kuota, buka/tutup |
| Peserta | Daftar peserta + filter status + tambah peserta |

Event `CANCELLED`/`COMPLETED`: seluruh tombol tulis disembunyikan, banner status ditampilkan.

## 5. Tab jadwal

Daftar kronologis:

- Tanggal, jam, judul sesi (opsional), lokasi, catatan.
- Aksi "Ubah", "Hapus" bila event belum selesai dan bukan jadwal terakhir event terbit.
- Tombol "Tambah Jadwal".

Dialog jadwal:

1. Judul sesi (opsional).
2. Tanggal, jam mulai, jam selesai.
3. Lokasi.
4. Catatan.
5. Peringatan bila jadwal beririsan dengan jadwal lain dalam event yang sama.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Jam selesai ≤ mulai | `Jam selesai harus setelah jam mulai.` |
| Jadwal beririsan | `Jadwal beririsan dengan jadwal lain pada event ini.` |
| Hapus jadwal terakhir | `Event yang dipublikasikan harus memiliki minimal satu jadwal.` |

## 6. Tab pendaftaran

Konfigurasi:

| Field | Label | Bantuan |
| :--- | :--- | :--- |
| `opensAt` | Dibuka pada | Tanggal dan jam |
| `closesAt` | Ditutup pada | Harus sebelum jadwal terakhir |
| `quota` | Kuota | Kosongkan untuk tanpa batas |

Kartu status:

- Status efektif besar: Dibuka / Terjadwal / Penuh / Ditutup.
- `42 dari 60 peserta` dengan progress bar.
- Tombol "Buka Pendaftaran" atau "Tutup Pendaftaran".

Dialog buka: ringkasan periode dan kuota, tombol "Buka Pendaftaran".
Dialog tutup: alasan (wajib bila menutup sebelum `closesAt`).

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Periode terbalik | `Waktu tutup harus setelah waktu buka.` |
| Tutup melewati jadwal | `Pendaftaran harus ditutup sebelum jadwal terakhir.` |
| Kuota < peserta | `Kuota tidak boleh lebih kecil dari jumlah peserta aktif.` |
| Event draf | `Publikasikan event sebelum membuka pendaftaran.` |

## 7. Tab peserta

Toolbar: pencarian nama/email, filter status, tombol "Tambah Peserta", tombol "Export" (bila `reporting.export`).

Tabel: Nama, Kontak, Asal, Sumber (Anggota/Eksternal), Status, Terdaftar, Aksi.

Aksi baris:

- "Konfirmasi" untuk `REGISTERED`.
- "Hadir" dan "Tidak Hadir" setelah tanggal event tiba.
- "Batalkan" dengan alasan.
- Menu `⋯`: "Ubah status" (semua transisi valid), "Lihat detail".

Status badge: `REGISTERED` biru, `CONFIRMED` hijau, `ATTENDED` hijau tua, `NO_SHOW` kuning, `CANCELLED` abu.

Dialog tambah peserta:

1. Sumber: "Anggota jemaat" / "Peserta eksternal".
2. Anggota: pencarian anggota `ACTIVE`.
3. Eksternal: nama (wajib), email, telepon, asal.
4. Status awal: `REGISTERED` atau `CONFIRMED`.
5. Catatan.
6. Tombol "Batal", "Tambahkan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanpa identitas | `Pilih anggota atau isi nama peserta.` |
| Anggota sudah terdaftar | `Peserta sudah terdaftar pada event ini.` |
| Kuota penuh | `Kuota pendaftaran sudah penuh.` |
| Email salah | `Format email tidak valid.` |
| Anggota nonaktif | `Anggota tidak aktif.` |
| Alasan batal kosong | `Alasan pembatalan wajib diisi, 10–200 karakter.` |
| Transisi tidak valid | `Perubahan status tidak diizinkan.` |
| Event belum mulai | `Kehadiran dapat dicatat setelah event dimulai.` |

## 8. Halaman publik daftar event

1. Judul "Kegiatan Jemaat".
2. Filter kategori (chip) dan bulan.
3. Grid kartu 3/2/1 kolom: gambar 16:9, kategori, judul, rentang tanggal, ringkasan maksimal 3 baris, badge pendaftaran, tombol "Lihat Detail".
4. Hanya event `PUBLISHED` yang belum selesai.

State kosong: "Belum ada kegiatan yang dipublikasikan."

## 9. Halaman publik detail event

Susunan:

1. Gambar sampul 16:9 (opsional).
2. Judul, kategori, rentang tanggal.
3. Deskripsi lengkap.
4. Daftar jadwal: tanggal, jam, lokasi, judul sesi.
5. Kartu pendaftaran:
   - Status dan sisa kuota.
   - Tombol "Daftar Sekarang" bila `OPEN`; nonaktif dengan alasan bila `SCHEDULED`, `FULL`, atau `CLOSED`.
6. Form pendaftaran (dialog atau section):
   - Nama lengkap (wajib).
   - Email atau telepon (minimal satu).
   - Nomor anggota (opsional, membantu pencocokan).
   - Asal (opsional).
   - Checkbox persetujuan pemrosesan data.
   - Tombol "Kirim Pendaftaran".
7. Pesan sukses: "Pendaftaran berhasil. Cek email untuk konfirmasi."

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Nama kosong | `Nama lengkap wajib diisi.` |
| Tanpa kontak | `Isi email atau nomor telepon.` |
| Email salah | `Format email tidak valid.` |
| Belum setuju | `Setujui pemrosesan data untuk melanjutkan.` |
| Kuota penuh | `Kuota pendaftaran sudah penuh.` |
| Sudah terdaftar | `Nomor anggota ini sudah terdaftar pada kegiatan ini.` |
| Pendaftaran tutup | `Pendaftaran sudah ditutup.` |
| Rate limit | `Terlalu banyak percobaan. Coba lagi nanti.` |

## 10. Teks terlarang

- "Event" untuk label UI — gunakan "Kegiatan" (istilah teknis `event` tetap di kode).
- Menampilkan daftar peserta atau email peserta di halaman publik.
- Menampilkan sisa kuota sebagai angka pasti bila kuota tidak dibatasi; gunakan "Kuota tidak dibatasi".
- Menampilkan alasan pembatalan internal peserta.
