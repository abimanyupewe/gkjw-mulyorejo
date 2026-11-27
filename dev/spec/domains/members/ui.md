# Members — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`, `upload-security.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar anggota | `/cms/members` | `members.read` | FR-MBR-003 |
| Tambah anggota | `/cms/members/new` | `members.create` | FR-MBR-001 |
| Detail anggota | `/cms/members/:id` | `members.read` | FR-MBR-002..012 |
| Ubah anggota | `/cms/members/:id/edit` | `members.update` | FR-MBR-002 |
| Kategori anggota | `/cms/members/categories` | `members.read` | FR-MBR-006 |

## 2. Daftar anggota

Susunan:

1. Judul "Anggota" + deskripsi "Data anggota jemaat GKJW Mulyorejo."
2. Tombol "Tambah Anggota" (hanya dengan `members.create`), di kanan.
3. Baris filter: pencarian, status, kategori, jenis kelamin, tombol "Filter lain" (usia, keberadaan keluarga), "Reset".
4. Info hasil: "Menampilkan 1–20 dari 137 anggota".
5. Tabel: Anggota, Kategori, Status, Keluarga, Kontak, Aksi.
6. Pagination.

Kolom tabel:

| Kolom | Isi |
| :--- | :--- |
| Anggota | Avatar inisial atau foto 32 px, nama lengkap, `member_number` di bawah dengan `text-muted` |
| Kategori | Badge netral |
| Status | Badge: `Aktif` hijau, `Nonaktif` abu, `Pindah` biru, `Meninggal` netral gelap |
| Keluarga | Nama keluarga + peran (`Kepala`, `Istri/Suami`, `Anak`, `Lainnya`); `—` bila tidak ada |
| Kontak | Telepon utama; `—` bila kosong |
| Aksi | "Lihat" + menu `⋯` (Ubah, Ubah status, Transfer, Export data ini) sesuai permission |

Mobile (< `md`): berubah menjadi daftar kartu. Setiap kartu: nama, member number, badge status, kategori, tombol `⋯`.

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 6 baris |
| Empty | "Belum ada anggota." + tombol Tambah (bila berhak) |
| Empty filter | "Tidak ada anggota yang cocok dengan filter." + "Reset filter" |
| Error | "Gagal memuat daftar anggota. Coba lagi." |
| Forbidden | Halaman 403 |

Aturan: NIK tidak pernah tampil di daftar. Pencarian NIK menghasilkan baris tanpa menampilkan NIK.

## 3. Form anggota

Form dua kolom di desktop (kiri data, kanan foto dan ringkasan), satu kolom di mobile. Section bernomor.

### Section 1 — Data wajib

| Urutan | Field | Label | Bantuan | Wajib |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `fullName` | Nama lengkap | "Sesuai akta atau dokumen gereja." | ya |
| 2 | `gender` | Jenis kelamin | — | ya |
| 3 | `categoryId` | Kategori anggota | "Menentukan status baptis/sidi." | ya |

### Section 2 — Data pribadi

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 4 | `birthPlace` | Tempat lahir | — |
| 5 | `birthDate` | Tanggal lahir | Format `DD/MM/YYYY` pada input tampilan |
| 6 | `nik` | NIK | "Opsional. 16 digit. Hanya dapat dilihat pengguna berwenang." |

Field NIK memakai `type="password"`-like masking? Tidak. Gunakan input teks dengan tombol mata yang memanggil reveal; saat edit, nilai awal tersamar dan pengguna mengetik untuk mengganti.

Aturan NIK di form:

- Bila NIK belum ada: input kosong, dapat diisi.
- Bila NIK ada dan pelaku punya `members.nik.read`: tampil tersamar + tombol "Tampilkan" (memanggil reveal, tercatat audit).
- Bila NIK ada dan pelaku tidak punya permission: read-only tersamar, tidak dapat diubah. Bantuan: "Hubungi Sekretaris untuk mengubah NIK."

### Section 3 — Kontak

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 7 | `phone` | Nomor telepon | "Boleh diawali 08 atau +62." |
| 8 | `email` | Email | — |

### Section 4 — Alamat

| Urutan | Field | Label |
| :--- | :--- | :--- |
| 9 | `addressStreet` | Alamat |
| 10 | `addressRt` / `addressRw` | RT / RW |
| 11 | `addressVillage` | Kelurahan/Desa |
| 12 | `addressDistrict` | Kecamatan |
| 13 | `addressCity` | Kota/Kabupaten |
| 14 | `addressProvince` | Provinsi |
| 15 | `addressPostalCode` | Kode pos |

Bantuan di atas section: "Kosongkan seluruh alamat bila anggota menggunakan alamat keluarga." Bila keluarga sudah punya alamat, tampilkan alamat keluarga sebagai teks abu di bawah section.

### Section 5 — Foto

1. Area unggah 1:1, 160×160 px.
2. Tombol "Pilih foto", "Hapus foto".
3. Setelah memilih: crop 1:1 dengan zoom, tombol "Gunakan".
4. Bantuan: "JPG, PNG, atau WebP. Maksimal 5 MB. Minimal 300×300 piksel."

### Section 6 — Catatan

`notes`, textarea 4 baris, penghitung karakter `0/500`.

### Aksi

- "Batal" (kembali, konfirmasi bila ada perubahan).
- "Simpan" (utama).
- Saat edit: "Simpan perubahan".

### Pesan error per field

| Field | Kondisi | Pesan |
| :--- | :--- | :--- |
| Nama | kosong | `Nama lengkap wajib diisi.` |
| Nama | mengandung angka / < 2 huruf | `Nama lengkap 2–100 karakter dan tidak boleh memuat angka.` |
| Jenis kelamin | kosong | `Jenis kelamin wajib dipilih.` |
| Kategori | kosong | `Kategori anggota wajib dipilih.` |
| Tempat lahir | mengandung angka | `Tempat lahir maksimal 100 karakter dan tidak boleh memuat angka.` |
| Tanggal lahir | masa depan | `Tanggal lahir tidak boleh melebihi hari ini.` |
| Tanggal lahir | < 1900 | `Tanggal lahir tidak valid.` |
| NIK | bukan 16 digit | `NIK harus 16 digit angka.` |
| NIK | duplikat | `NIK sudah terdaftar pada anggota lain.` |
| Telepon | format salah | `Nomor telepon harus 9–15 digit, boleh diawali +62.` |
| Email | format salah | `Format email tidak valid.` |
| Alamat | kota diisi, jalan kosong | `Alamat wajib diisi bila mengisi kota atau kode pos.` |
| Alamat | kota kosong, jalan diisi | `Kota/kabupaten wajib diisi.` |
| Provinsi | kosong saat alamat diisi | `Provinsi wajib diisi.` |
| Kode pos | bukan 5 digit | `Kode pos harus 5 digit angka.` |
| Foto | > 5 MB | `Foto maksimal 5 MB.` |
| Foto | rasio bukan 1:1 | `Foto harus berbentuk persegi (1:1).` |
| Foto | < 300 px | `Foto minimal 300×300 piksel.` |
| Catatan | > 500 | `Catatan maksimal 500 karakter.` |

## 4. Dialog duplikat

Muncul setelah simpan bila API mengembalikan `MBR_POSSIBLE_DUPLICATE`.

Isi:

1. Judul "Kemungkinan data ganda".
2. Deskripsi: "Ditemukan anggota dengan nama dan tanggal lahir yang sama. Periksa sebelum melanjutkan."
3. Daftar kandidat: nama, member number, tanggal lahir, kategori, status, tombol "Buka" (membuka tab baru).
4. Field "Alasan tetap menyimpan" (wajib, 20–200 karakter).
5. Tombol "Batal" dan "Tetap simpan".

Aturan: tombol "Tetap simpan" disabled sampai alasan diisi 20 karakter.

## 5. Detail anggota

Header:

- Avatar/foto, nama, `member_number`, badge status, kategori.
- Tombol aksi: "Ubah", "Ubah Status", "Transfer", menu `⋯` (Export data ini, Tampilkan NIK, Hapus foto).

Tab:

| Tab | Isi |
| :--- | :--- |
| Profil | Data pribadi, kontak, alamat efektif (anggota atau keluarga), catatan |
| Keluarga | Nama keluarga, peran, tanggal bergabung, tautan ke detail keluarga |
| Riwayat status | Timeline perubahan status |
| Transfer | Daftar perpindahan masuk/keluar |
| Administrasi | Catatan administrasi terkait (domain administration) |

Aturan tampilan:

- NIK tampil `••••••••••••1234` + tombol "Tampilkan" bila berhak.
- Alamat: bila alamat anggota kosong, tampilkan alamat keluarga dengan label "Alamat keluarga".
- Anggota `DECEASED`: banner netral "Anggota telah meninggal pada 25 November 2026." Aksi ubah status disembunyikan.
- Anggota `TRANSFERRED`: banner "Anggota pindah ke GKJW Jemaat Malang pada 20 November 2026." Aksi "Transfer Masuk" tersedia.

## 6. Dialog ubah status

Field:

1. Status tujuan (radio, hanya transisi yang diizinkan).
2. Tanggal efektif (default hari ini, maks hari ini).
3. Alasan (textarea, 10–200 karakter).

Bila status tujuan `DECEASED`, form berubah menjadi:

1. Tanggal meninggal (wajib).
2. Tempat meninggal.
3. Penyebab.
4. Nomor dokumen.
5. Catatan (maks 500).
6. Checkbox konfirmasi: "Saya telah memverifikasi peristiwa ini."
7. Peringatan: "Status meninggal tidak dapat dibatalkan. Data anggota, keluarga, dan riwayat tetap tersimpan."

Tombol: "Batal", "Simpan status" atau "Catat meninggal" (varian `danger` untuk `DECEASED`).

Pesan error:

| Kondisi | Pesan |
| :--- | :--- |
| Tanggal efektif masa depan | `Tanggal efektif tidak boleh melebihi hari ini.` |
| Alasan < 10 | `Alasan wajib diisi, 10–200 karakter.` |
| Tanggal meninggal kosong | `Tanggal meninggal wajib diisi.` |
| Tanggal meninggal masa depan | `Tanggal meninggal tidak boleh melebihi hari ini.` |
| Konfirmasi belum dicentang | `Centang konfirmasi sebelum menyimpan.` |
| Transisi tidak sah | `Perubahan status ini tidak diizinkan.` |

## 7. Dialog transfer

Field: arah (terisi otomatis sesuai status), nama gereja, tanggal transfer, nomor surat, catatan.

Bantuan: "Transfer tidak menghapus data anggota. Riwayat tetap tersimpan."

Pesan error:

| Kondisi | Pesan |
| :--- | :--- |
| Nama gereja kosong | `Nama gereja wajib diisi.` |
| Tanggal masa depan | `Tanggal transfer tidak boleh melebihi hari ini.` |
| Anggota masih punya keluarga aktif | `Tutup keanggotaan keluarga terlebih dahulu.` |

## 8. Dialog export

1. Ringkasan filter aktif dan jumlah baris.
2. Format: PDF, XLSX, CSV (radio).
3. Checkbox "Sertakan NIK" hanya bila `members.nik.read`, dengan peringatan "Data NIK termasuk data sensitif. Export akan dicatat dalam audit log."
4. Tombol "Export".

Setelah sukses: kartu unduhan dengan nama file, jumlah baris, dan sisa waktu tautan.

Nama file: `anggota-gkjw-mulyorejo-2026-11-26.xlsx`. Tidak memuat data pribadi.

## 9. Kategori anggota

1. Judul "Kategori Anggota" + deskripsi.
2. Tombol "Tambah Kategori".
3. Tabel: Kode, Nama, Deskripsi, Jumlah anggota, Status, Aksi.
4. Aksi: "Ubah", "Nonaktifkan" / "Aktifkan".
5. Kategori bawaan diberi label "Bawaan" dan kode read-only.

Dialog tambah/ubah:

| Field | Aturan |
| :--- | :--- |
| Kode | Wajib saat tambah; read-only saat ubah; bantuan "Huruf kapital, angka, garis bawah. Contoh: PELAYAN." |
| Nama | Wajib |
| Deskripsi | Opsional, maks 255 |
| Status | Aktif / Nonaktif |

Dialog nonaktifkan: "Kategori nonaktif tidak dapat dipilih saat menambah anggota baru. Anggota lama tetap memakai kategori ini."

## 10. Empty dan error state

| Layar | Empty | Error |
| :--- | :--- | :--- |
| Daftar | "Belum ada anggota." | "Gagal memuat daftar anggota. Coba lagi." |
| Detail | — | "Anggota tidak ditemukan." + tombol kembali |
| Riwayat status | "Belum ada perubahan status." | "Gagal memuat riwayat. Coba lagi." |
| Transfer | "Belum ada riwayat transfer." | idem |
| Kategori | "Belum ada kategori." | idem |

## 11. Teks terlarang

- "Data member" — gunakan "anggota".
- "Submit", "Save", "Cancel" — gunakan "Simpan", "Batal".
- Menampilkan NIK lengkap di tempat selain aksi "Tampilkan NIK".
- Menampilkan pesan "Duplicate entry" dari database.
