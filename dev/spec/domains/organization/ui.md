# Organization — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Struktur organisasi | `/cms/organization` | `organization.read` | FR-ORG-001..004 |
| Posisi | `/cms/organization/positions` | `organization.read` | FR-ORG-001 |
| Periode | `/cms/organization/periods` | `organization.read` | FR-ORG-002 |
| Penugasan pendeta | `/cms/organization/pastors` | `organization.read` | FR-ORG-005 |
| Struktur publik | `/struktur-organisasi` | publik | FR-ORG-004 |

## 2. Struktur organisasi (CMS)

Susunan:

1. Header: judul "Struktur Organisasi", nama periode aktif, badge "Aktif" dan "Dipublikasikan".
2. Selector periode (default periode aktif) untuk melihat arsip.
3. Tombol "Kelola Periode", "Publikasikan" atau "Batalkan Publikasi" (bila `organization.publish`).
4. Daftar posisi dikelompokkan per tingkat: Majelis, Pengurus, Pelayanan, Lainnya.
5. Setiap posisi menampilkan nama posisi, jumlah pemegang (`1 dari 1`, `3 dari 10`), dan kartu pemegang: foto/inisial, nama, tanggal mulai, menu `⋯`.
6. Tombol "Tambah Penugasan" di setiap posisi yang belum penuh (bila `organization.manage`).

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 3 grup posisi |
| Empty (belum ada periode) | "Belum ada periode organisasi." + tombol "Buat Periode" |
| Empty (periode tanpa penugasan) | "Belum ada penugasan pada periode ini." + tombol "Tambah Penugasan" |
| Error | "Gagal memuat struktur organisasi. Coba lagi." |
| Periode arsip | Banner abu "Anda melihat periode arsip. Data tidak dapat diubah." Semua aksi tulis disembunyikan |
| Forbidden | Halaman 403 |

Peringatan yang wajib muncul:

- Penugasan aktif pada anggota yang sudah tidak `ACTIVE`: badge merah "Anggota tidak aktif" + tombol "Akhiri penugasan".
- Periode aktif tidak dipublikasikan: banner kuning "Struktur belum tampil di website publik." + tombol Publikasikan (bila berhak).
- Posisi publik tetapi pemegang tidak punya foto: tidak ada peringatan, placeholder inisial dipakai.

## 3. Halaman posisi

Tabel: Kode, Nama, Tingkat, Pemegang aktif, Kapasitas, Tampil publik, Status, Aksi.

Aksi baris: "Ubah", "Nonaktifkan"/"Aktifkan".

Tombol "Tambah Posisi" (bila `organization.manage`).

Dialog tambah/ubah:

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 1 | `code` | Kode posisi | "Huruf kapital, angka, garis bawah. Tidak dapat diubah setelah ada penugasan." |
| 2 | `name` | Nama posisi | Contoh "Ketua Majelis" |
| 3 | `level` | Tingkat | Select: Majelis, Pengurus, Pelayanan, Lainnya |
| 4 | `maxHolders` | Jumlah pemegang | "Anggota Majelis biasanya lebih dari satu." |
| 5 | `isPublic` | Tampilkan di website | Checkbox |
| 6 | `sortOrder` | Urutan tampilan | Angka 0–999 |
| 7 | `description` | Deskripsi | Opsional, maks 255 |

Pesan error:

| Kondisi | Pesan |
| :--- | :--- |
| Kode kosong/format salah | `Kode posisi 2–30 karakter huruf kapital, angka, atau garis bawah.` |
| Kode duplikat | `Kode posisi sudah dipakai.` |
| Kode diubah padahal dipakai | `Kode posisi tidak dapat diubah setelah ada penugasan.` |
| Nama kosong | `Nama posisi wajib diisi.` |
| Kapasitas < pemegang | `Kapasitas tidak boleh lebih kecil dari jumlah pemegang aktif.` |
| Nonaktifkan posisi terpakai | `Posisi masih dipakai pada penugasan aktif.` |

## 4. Halaman periode

Tabel: Nama, Mulai, Akhir, Penugasan, Aktif, Publikasi, Aksi.

Aksi: "Jadikan Aktif", "Publikasikan", "Batalkan Publikasi", "Ubah".

Dialog periode:

1. Nama periode (contoh placeholder "Periode 2025–2030").
2. Tanggal mulai, tanggal akhir.
3. Info: "Periode tidak boleh tumpang tindih dengan periode lain. Maksimal 10 tahun."

Dialog aktivasi:

- Bila ada periode aktif lain: "Periode 2020–2025 akan dinonaktifkan dan menjadi arsip. Lanjutkan?"
- Tombol "Batal", "Aktifkan Periode".

Dialog publikasi:

1. Ringkasan: jumlah posisi publik, jumlah pemegang, jumlah posisi tanpa pemegang.
2. Checkbox "Saya sudah memeriksa struktur dan data pribadi yang akan tampil."
3. Catatan: "Nama dan foto akan tampil di website publik. Pastikan sudah ada persetujuan."
4. Tombol "Batal", "Publikasikan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanggal akhir ≤ mulai | `Tanggal akhir harus setelah tanggal mulai.` |
| Tumpang tindih | `Periode tumpang tindih dengan periode lain.` |
| Rentang > 10 tahun | `Rentang periode maksimal 10 tahun.` |
| Periode kosong | `Periode belum memiliki penugasan.` |
| Belum centang | `Centang konfirmasi sebelum memublikasikan.` |
| Bukan periode aktif | `Hanya periode aktif yang dapat dipublikasikan.` |

## 5. Dialog penugasan

1. Posisi (read-only bila dibuka dari kartu posisi; select bila umum).
2. Anggota: pencarian nama/nomor anggota, hanya anggota `ACTIVE` tanpa posisi aktif.
3. Tanggal mulai (default awal periode aktif, min awal periode, maks akhir periode).
4. Nomor SK (opsional).
5. Catatan (opsional).
6. Ringkasan konflik: bila anggota sudah menjabat, tampilkan posisi saat ini sebagai peringatan sebelum simpan.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Anggota belum dipilih | `Anggota wajib dipilih.` |
| Anggota sudah menjabat | `Anggota sudah menjabat posisi lain.` + detail posisi |
| Posisi penuh | `Posisi ini sudah penuh.` |
| Tanggal di luar periode | `Tanggal mulai harus di dalam periode.` |
| Anggota nonaktif | `Anggota tidak aktif.` |

## 6. Dialog akhir penugasan

1. Judul "Akhiri penugasan <nama>?"
2. Info posisi dan periode.
3. Tanggal berakhir (default hari ini, ≥ tanggal mulai, ≤ akhir periode).
4. Alasan (wajib, 10–200 karakter).
5. Tombol "Batal", "Akhiri Penugasan" (`danger`).

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanggal sebelum mulai | `Tanggal berakhir tidak boleh sebelum tanggal mulai.` |
| Alasan < 10 | `Alasan wajib diisi, 10–200 karakter.` |

## 7. Penugasan pendeta

Daftar: kartu per pendeta aktif dengan nama, jenis, mulai, nomor SK (bila berhak), tombol "Akhiri".

Riwayat di bawah: tabel nama, jenis, mulai, berakhir, alasan berakhir.

Dialog tambah:

1. Nama pendeta (wajib).
2. Jenis: Pendeta Jemaat, Pendeta Pembantu, Pendeta Tamu.
3. Tautkan ke anggota (opsional): pencarian anggota; bantuan "Opsional. Pendeta tidak harus anggota jemaat."
4. Tanggal mulai, tanggal berakhir (opsional).
5. Nomor SK, catatan.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Nama kosong | `Nama pendeta wajib diisi.` |
| Pendeta jemaat sudah ada | `Sudah ada pendeta jemaat aktif.` |
| Anggota nonaktif | `Anggota tidak aktif.` |
| Tanggal berakhir < mulai | `Tanggal berakhir tidak boleh sebelum tanggal mulai.` |

## 8. Halaman publik struktur

Susunan:

1. Judul "Struktur Organisasi" + nama periode.
2. Grid kartu per tingkat, urut `sort_order`.
3. Kartu: foto bulat 96 px (atau inisial), nama, posisi. Posisi dengan beberapa pemegang menampilkan semua nama dalam satu kartu.
4. Bagian "Pendeta" dengan nama dan jenis penugasan.
5. Tanpa nomor SK, tanpa catatan, tanpa tautan ke profil anggota.

State:

| State | Tampilan |
| :--- | :--- |
| Belum dipublikasikan | "Struktur organisasi belum tersedia." |
| Loading | Skeleton grid |
| Error | "Gagal memuat struktur organisasi." + tombol coba lagi |
| Foto gagal | Inisial nama |

Mobile: satu kolom kartu, foto 72 px, teks rata kiri.

## 9. Teks terlarang

- "Position" — gunakan "Posisi".
- "Assignment" — gunakan "Penugasan".
- Menampilkan nomor SK atau catatan internal di halaman publik.
- Menyebut posisi sebagai "role" — role adalah hak akses CMS.
