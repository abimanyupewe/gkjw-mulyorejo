# Worship — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Jadwal ibadah | `/cms/worship` | `worship.read` | FR-WOR-002 |
| Tambah jadwal | `/cms/worship/new` | `worship.manage` | FR-WOR-002 |
| Detail jadwal | `/cms/worship/:id` | `worship.read` | FR-WOR-002..005 |
| Kategori ibadah | `/cms/worship/categories` | `worship.read` | FR-WOR-001 |
| Laporan ibadah | `/cms/worship/reports` | `worship.read` | FR-WOR-006 |
| Jadwal publik | `/jadwal-ibadah` | publik | FR-WOR-002 |

## 2. Daftar jadwal

Susunan:

1. Judul "Jadwal Ibadah".
2. Filter: rentang tanggal (default bulan berjalan), kategori, status, "belum ada kehadiran".
3. Tombol "Tambah Jadwal" (bila `worship.manage`).
4. Tampilan kalender bulanan dan tabel. Default tabel; toggle "Kalender" tersimpan di preferensi pengguna.
5. Tabel: Tanggal, Waktu, Kategori, Tema, Lokasi, Petugas, Status, Kehadiran.

Status badge:

| Status | Warna | Label |
| :--- | :--- | :--- |
| `DRAFT` | Abu | Draf |
| `PUBLISHED` | Hijau | Terbit |
| `COMPLETED` | Biru | Selesai |
| `CANCELLED` | Merah | Dibatalkan |

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton tabel 6 baris |
| Empty | "Belum ada jadwal ibadah pada rentang ini." + tombol Tambah |
| Empty filter | "Tidak ada jadwal yang cocok." + Reset filter |
| Error | "Gagal memuat jadwal ibadah. Coba lagi." |
| Forbidden | Halaman 403 |

Mobile: kartu per jadwal dengan tanggal besar, tema, waktu, kategori, status. Aksi utama tetap terlihat.

## 3. Form jadwal

Section "Jadwal":

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 1 | `categoryId` | Kategori | Hanya kategori aktif |
| 2 | `serviceDate` | Tanggal | Date picker; min 2000-01-01, maks hari ini + 2 tahun |
| 3 | `startTime` | Jam mulai | Default dari kategori |
| 4 | `endTime` | Jam selesai | Default mulai + 90 menit |
| 5 | `location` | Lokasi | Contoh "Gedung Gereja" |
| 6 | `theme` | Tema | Wajib |
| 7 | `notes` | Catatan internal | Tidak tampil publik |

Interaksi:

- Mengubah kategori mengisi jam default bila jam belum disentuh pengguna.
- Durasi ditampilkan di bawah field jam: "1 jam 30 menit". Bila di luar 30 menit–6 jam, tampilkan peringatan merah sebelum simpan.
- Tombol "Simpan Draf" (default) dan "Simpan & Publikasikan" (bila `worship.publish`). Simpan & Publikasikan tetap memvalidasi pengkhotbah.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanggal kosong | `Tanggal ibadah wajib diisi.` |
| Jam selesai ≤ mulai | `Jam selesai harus setelah jam mulai.` |
| Durasi tidak wajar | `Durasi ibadah harus 30 menit–6 jam.` |
| Tema kosong | `Tema wajib diisi.` |
| Lokasi kosong | `Lokasi wajib diisi.` |
| Slot duplikat | `Jadwal dengan kategori dan waktu yang sama sudah ada.` |
| Kategori nonaktif | `Kategori ibadah tidak aktif.` |

Saat menyimpan jadwal `PUBLISHED`, tampilkan dialog alasan revisi sebelum request dikirim.

## 4. Detail jadwal

Header:

- Tanggal dan waktu besar, tema, kategori, lokasi.
- Badge status dan badge "Tampil di website" bila `PUBLISHED`.
- Tombol: "Ubah", "Publikasikan" (DRAFT), "Tandai Selesai" (PUBLISHED), "Batalkan" (DRAFT/PUBLISHED), menu `⋯`.

Ringkasan atas:

| Kartu | Isi |
| :--- | :--- |
| Petugas | `6 dari 6 peran terisi`; daftar peran yang kosong |
| Kehadiran | Total atau "Belum dicatat" |
| Revisi | Jumlah revisi terakhir + waktu perubahan terakhir |

Tab:

| Tab | Isi |
| :--- | :--- |
| Petugas | Daftar petugas per peran, tombol Tambah/Ubah/Hapus |
| Kehadiran | Form rekap atau ringkasan rekap |
| Riwayat Revisi | Daftar revisi |

## 5. Tab petugas

Susunan per peran:

- Judul peran + kapasitas (`Pengkhotbah · 1 orang`).
- Baris petugas: avatar/inisial, nama, badge "Anggota" atau "Eksternal" + asal, catatan, menu `⋯`.
- Tombol "Tambah" per peran bila belum penuh.
- Peran kosong menampilkan "Belum diisi" dengan warna kuning bila jadwal `PUBLISHED`.

Dialog tambah petugas:

1. Peran (read-only bila dari tombol peran).
2. Sumber identitas: segmented control "Anggota jemaat" / "Petugas eksternal".
3. Bila anggota: pencarian anggota `ACTIVE`; tampilkan badge "Sudah bertugas" dan nonaktifkan pilihan.
4. Bila eksternal: nama (wajib), asal (opsional), kontak (opsional, hanya internal).
5. Catatan (opsional).
6. Tombol "Batal", "Tambahkan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Identitas kosong | `Pilih anggota atau isi nama petugas eksternal.` |
| Anggota sudah bertugas | `Anggota sudah bertugas pada jadwal ini.` |
| Peran penuh | `Peran ini sudah penuh.` |
| Anggota nonaktif | `Anggota tidak aktif.` |
| Nama eksternal kosong | `Nama petugas wajib diisi.` |

Dialog hapus petugas: konfirmasi + alasan wajib bila jadwal `PUBLISHED`.

## 6. Tab kehadiran

Belum ada rekap:

1. Kartu "Catat kehadiran ibadah".
2. Field jumlah anggota hadir dan jumlah tamu, total dihitung otomatis.
3. Catatan opsional.
4. Tombol "Simpan Kehadiran".

Sudah ada rekap:

1. Angka besar: total, dengan rincian anggota dan tamu.
2. Waktu pencatatan dan pencatat.
3. Tombol "Ubah" (bila `worship.attendance.record`).
4. Bila lebih dari 7 hari sejak pencatatan, dialog ubah mewajibkan alasan.

State:

| State | Tampilan |
| :--- | :--- |
| Jadwal mendatang | "Kehadiran dapat dicatat setelah ibadah berlangsung." Form disabled |
| Jadwal dibatalkan | "Jadwal dibatalkan. Kehadiran tidak dicatat." |
| Tanpa izin | Angka tetap tampil, tombol ubah disembunyikan |

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Angka negatif | `Jumlah tidak boleh negatif.` |
| Bukan bilangan bulat | `Masukkan angka bulat.` |
| Lebih dari 10.000 | `Jumlah kehadiran melebihi batas.` |
| Rekap sudah ada | `Rekap kehadiran untuk jadwal ini sudah ada.` |
| Alasan kosong saat wajib | `Alasan wajib diisi untuk perubahan setelah 7 hari.` |

## 7. Tab riwayat revisi

Timeline menurun:

- Waktu, pelaku.
- Daftar field berubah dengan format `Nilai lama → Nilai baru`.
- Alasan lengkap.
- Tanpa kontak petugas eksternal.

State kosong: "Belum ada revisi. Revisi tercatat saat jadwal terbit diubah."

## 8. Kategori

Tabel: Kode, Nama, Hari default, Jam default, Jumlah jadwal, Status, Aksi.

Dialog: kode (immutable setelah dipakai), nama, hari default, jam default, deskripsi, urutan.

Pesan: kode duplikat, kode tidak dapat diubah, kategori masih dipakai jadwal mendatang.

## 9. Laporan

Susunan:

1. Filter: rentang tanggal, kategori, pengelompokan.
2. Kartu ringkasan: jumlah jadwal, dibatalkan, tanpa rekap, total kehadiran, rata-rata.
3. Tabel per kelompok.
4. Tombol "Export CSV" dan "Export XLSX" (bila `reporting.export`).

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton kartu + tabel |
| Empty | "Tidak ada data pada rentang ini." |
| Error | "Gagal memuat laporan. Coba lagi." |
| Export berjalan | Tombol spinner, lalu unduh otomatis |
| Export > 50.000 baris | "Data terlalu besar. Persempit rentang tanggal." |

## 10. Halaman publik jadwal

1. Judul "Jadwal Ibadah" + deskripsi singkat.
2. Filter kategori (chip) dan rentang 30 hari ke depan; navigasi bulan.
3. Daftar kartu per tanggal: tanggal besar, kategori, jam, tema, lokasi, petugas utama (pengkhotbah dan liturgi).
4. Detail dalam accordion: seluruh petugas dan peran.
5. Tanpa rekap kehadiran, tanpa catatan internal, tanpa kontak.

State:

| State | Tampilan |
| :--- | :--- |
| Empty | "Belum ada jadwal ibadah yang dipublikasikan." |
| Loading | Skeleton kartu |
| Error | "Gagal memuat jadwal ibadah." + coba lagi |

Mobile: satu kolom; tanggal dan jam tetap terlihat tanpa scroll horizontal.

## 11. Teks terlarang

- "Worship" untuk label UI — gunakan "Ibadah".
- "Service" — gunakan "Ibadah".
- "Officer" — gunakan "Petugas".
- Menampilkan jumlah kehadiran di halaman publik.
- Menampilkan kontak petugas eksternal di mana pun selain form internal.
