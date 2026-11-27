# Ministries — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar komisi | `/cms/ministries` | `ministries.read` | FR-MIN-005 |
| Tambah komisi | `/cms/ministries/new` | `ministries.manage` | FR-MIN-002 |
| Detail komisi | `/cms/ministries/:id` | `ministries.read` | FR-MIN-002..005 |
| Kategori komisi | `/cms/ministries/categories` | `ministries.read` | FR-MIN-001 |
| Komisi publik | `/komisi` | publik | FR-MIN-005 |

## 2. Daftar komisi

Susunan:

1. Judul "Komisi" + deskripsi "Komisi dan kelompok pelayanan jemaat."
2. Tombol "Tambah Komisi" (bila `ministries.manage`).
3. Filter: pencarian, kategori, status, tampil publik.
4. Tabel: Kode, Nama, Kategori, Anggota aktif, Periode aktif, Status, Aksi.
5. Pagination.

Kolom:

| Kolom | Isi |
| :--- | :--- |
| Kode | `MUSIK` dalam monospace |
| Nama | Nama komisi; deskripsi singkat di bawah, maksimal 1 baris |
| Kategori | Badge netral |
| Anggota aktif | Jumlah + tautan ke tab anggota |
| Periode aktif | Nama periode; `—` bila belum ada |
| Status | Badge `Aktif` / `Nonaktif` |
| Aksi | "Lihat", menu `⋯` (Ubah, Nonaktifkan) sesuai permission |

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 5 baris |
| Empty | "Belum ada komisi." + tombol Tambah |
| Empty filter | "Tidak ada komisi yang cocok dengan filter." + Reset |
| Error | "Gagal memuat daftar komisi. Coba lagi." |
| Forbidden | Halaman 403 |

Mobile: kartu dengan nama, kode, kategori, jumlah anggota, badge status.

## 3. Form komisi

Section "Data komisi":

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 1 | `code` | Kode komisi | "Huruf kapital. Tidak dapat diubah setelah ada anggota." |
| 2 | `name` | Nama komisi | Contoh "Komisi Musik" |
| 3 | `categoryId` | Kategori | Hanya kategori aktif |
| 4 | `establishedDate` | Tanggal berdiri | Opsional |
| 5 | `description` | Deskripsi | Maks 500 karakter |
| 6 | `isPublic` | Tampilkan di website | Checkbox, default aktif |
| 7 | `sortOrder` | Urutan tampilan | 0–999 |

Section "Periode pertama" (hanya saat membuat):

| Field | Bantuan |
| :--- | :--- |
| Nama periode | Contoh "Periode 2025–2028" |
| Tanggal mulai / akhir | Maks 10 tahun |

Checkbox "Aktifkan periode ini" default dicentang.

Aksi: "Batal", "Simpan Komisi".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Kode kosong/format | `Kode komisi 2–30 karakter huruf kapital, angka, atau garis bawah.` |
| Kode duplikat | `Kode komisi sudah dipakai.` |
| Nama kosong | `Nama komisi wajib diisi.` |
| Kategori nonaktif | `Kategori komisi tidak aktif.` |
| Tanggal berdiri masa depan | `Tanggal berdiri tidak boleh melebihi hari ini.` |
| Periode tumpang tindih | `Periode tumpang tindih dengan periode lain di komisi ini.` |
| Deskripsi > 500 | `Deskripsi maksimal 500 karakter.` |

## 4. Detail komisi

Header:

- Nama komisi, kode, badge status, kategori.
- Jumlah anggota aktif dan periode aktif.
- Tombol: "Ubah", "Tambah Anggota" (bila `ministries.member.manage`), menu `⋯` (Nonaktifkan, Kelola periode, Kelola jabatan).

Tab:

| Tab | Isi |
| :--- | :--- |
| Anggota | Tabel anggota aktif: Nama, Member ID, Jabatan, Bergabung, Aksi |
| Jabatan | Kartu jabatan: nama, kapasitas (`1 dari 1`), pemegang, tombol "Tetapkan" / "Akhiri" |
| Periode | Tabel periode: nama, mulai, akhir, status aktif, jumlah anggota, aksi |
| Riwayat | Anggota yang sudah keluar, dengan tanggal dan alasan |

Aturan tab Anggota:

- Anggota tanpa jabatan menampilkan `—` pada kolom Jabatan.
- Aksi baris: "Keluarkan" (bila bukan pemegang jabatan aktif dan pelaku berhak).
- Anggota dengan jabatan aktif: tombol "Keluarkan" disabled dengan tooltip "Akhiri jabatan terlebih dahulu."
- Toolbar: select periode untuk melihat anggota periode lain (read-only).

State:

| State | Tampilan |
| :--- | :--- |
| Anggota kosong | "Belum ada anggota pada periode ini." + tombol Tambah |
| Jabatan kosong | "Belum ada jabatan. Tambahkan jabatan komisi." |
| Riwayat kosong | "Belum ada anggota yang keluar." |
| Komisi nonaktif | Banner abu "Komisi nonaktif. Tidak dapat menerima anggota atau transaksi baru." |
| Error | "Gagal memuat data komisi. Coba lagi." |

## 5. Dialog tambah anggota

1. Pencarian anggota (nama/nomor), hanya anggota `ACTIVE`.
2. Hasil menampilkan nama, member number, usia, dan badge "Sudah di komisi ini" bila relevan (tidak dapat dipilih).
3. Periode (default periode aktif, read-only bila hanya satu).
4. Tanggal bergabung (default hari ini, min awal periode, maks hari ini).
5. Catatan (opsional).
6. Tombol "Batal", "Tambahkan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanpa anggota | `Pilih anggota terlebih dahulu.` |
| Sudah anggota | `Anggota ini sudah menjadi anggota komisi.` |
| Anggota nonaktif | `Anggota tidak aktif.` |
| Tanggal di luar periode | `Tanggal bergabung harus di dalam periode.` |
| Komisi nonaktif | `Komisi tidak aktif.` |

## 6. Dialog keluarkan anggota

1. Judul "Keluarkan <nama> dari komisi?"
2. Info periode dan jabatan saat ini (bila ada).
3. Bila punya jabatan aktif: pesan "Akhiri jabatan anggota ini terlebih dahulu." dan tombol simpan disabled.
4. Tanggal keluar (default hari ini, ≥ bergabung).
5. Alasan (10–200 karakter).
6. Tombol "Batal", "Keluarkan" (`danger`).

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Masih punya jabatan | `Anggota masih memegang jabatan aktif di komisi ini.` |
| Tanggal sebelum bergabung | `Tanggal keluar tidak boleh sebelum tanggal bergabung.` |
| Alasan < 10 | `Alasan wajib diisi, 10–200 karakter.` |

## 7. Jabatan dan penugasan

Dialog tambah jabatan:

1. Kode (contoh `KETUA`), nama, kapasitas pemegang, urutan.
2. Tombol simpan.

Dialog tetapkan jabatan:

1. Jabatan (read-only bila dari kartu jabatan).
2. Anggota: pilihan dari anggota aktif komisi pada periode aktif yang belum punya jabatan.
3. Tanggal mulai (di dalam periode).
4. Tombol "Batal", "Tetapkan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Jabatan penuh | `Jabatan ini sudah penuh.` |
| Anggota bukan anggota | `Anggota bukan anggota aktif komisi pada periode ini.` |
| Anggota sudah punya jabatan | `Anggota sudah memegang jabatan lain di komisi ini.` |
| Tanggal di luar periode | `Tanggal mulai harus di dalam periode.` |

Dialog akhir jabatan: tanggal berakhir + alasan (10–200), tombol "Akhiri Jabatan" (`danger`).

## 8. Halaman publik komisi

1. Judul "Komisi & Pelayanan" + deskripsi singkat.
2. Grid kartu 3 kolom desktop, 2 tablet, 1 mobile.
3. Kartu: nama komisi, kategori, deskripsi maksimal 3 baris, jumlah anggota, daftar pemegang jabatan (maksimal 3 nama), tautan "Selengkapnya" bila deskripsi terpotong.
4. Halaman detail komisi: deskripsi penuh, jumlah anggota, daftar jabatan.
5. Tidak ada data kontak pribadi, NIK, atau tautan ke profil anggota.

State:

| State | Tampilan |
| :--- | :--- |
| Empty | "Belum ada komisi yang dipublikasikan." |
| Loading | Skeleton kartu |
| Error | "Gagal memuat data komisi." |

## 9. Kategori komisi

Tabel: Kode, Nama, Jumlah komisi, Status, Aksi.

Dialog: kode, nama, deskripsi, urutan, status aktif.

Pesan: kode duplikat, kategori masih dipakai, kode tidak dapat diubah.

## 10. Teks terlarang

- "Ministry" untuk label UI — gunakan "Komisi" atau "Pelayanan".
- "Department" — tidak dipakai.
- Menyebut jabatan komisi sebagai "role".
- Menampilkan daftar seluruh anggota komisi di website publik.
