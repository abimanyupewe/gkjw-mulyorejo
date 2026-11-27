# Administration — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar administrasi | `/cms/administration` | `administration.read` | FR-ADM-002 |
| Tambah administrasi | `/cms/administration/new` | `administration.create` | FR-ADM-002 |
| Tambah data historis | `/cms/administration/historical` | `administration.create` + `administration.issue` | FR-ADM-006 |
| Detail administrasi | `/cms/administration/:id` | `administration.read` | FR-ADM-002..005 |
| Jenis dan persyaratan | `/cms/administration/types` | `administration.read` | FR-ADM-001 |
| Konfirmasi kematian | modal dari detail anggota/administrasi | `administration.create` + `members.status.deceased.confirm` | FR-ADM-007 |

## 2. Daftar administrasi

Susunan:

1. Judul "Administrasi Gerejawi".
2. Tombol "Tambah Administrasi" dan menu `⋯` berisi "Tambah Data Historis" (bila berhak).
3. Filter: pencarian nomor/nama subjek, jenis, status, rentang tanggal kejadian, penanda historis.
4. Tabel: Nomor, Jenis, Subjek, Tanggal Kejadian, Tanggal Catat, Status, Kelengkapan, Aksi.

Kolom:

| Kolom | Isi |
| :--- | :--- |
| Nomor | Nomor resmi atau `—` bila belum terbit |
| Jenis | Badge netral |
| Subjek | Nama + badge "Historis" bila relevan |
| Tanggal kejadian | `dd MMM yyyy` |
| Tanggal catat | `dd MMM yyyy` |
| Status | Badge workflow |
| Kelengkapan | `2/3 persyaratan` dengan warna kuning bila kurang |
| Aksi | "Lihat", menu `⋯` |

Status badge:

| Status | Warna | Label |
| :--- | :--- | :--- |
| `DRAFT` | Abu | Draf |
| `SUBMITTED` | Biru | Diajukan |
| `VERIFIED` | Ungu | Terverifikasi |
| `APPROVED` | Hijau | Disetujui |
| `ISSUED` | Hijau tua | Terbit |
| `ARCHIVED` | Netral | Diarsipkan |
| `REJECTED` | Merah | Ditolak |

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 6 baris |
| Empty | "Belum ada administrasi." + tombol Tambah |
| Empty filter | "Tidak ada administrasi yang cocok." + Reset |
| Error | "Gagal memuat administrasi. Coba lagi." |
| Forbidden | 403 |

Mobile: kartu dengan nomor/jenis, subjek, tanggal, status.

## 3. Form tambah administrasi

Langkah 1 — Jenis dan subjek:

| Field | Label | Bantuan |
| :--- | :--- | :--- |
| `typeId` | Jenis administrasi | Hanya jenis aktif; tampilkan persyaratan setelah dipilih |
| `subjectMemberId` | Anggota jemaat | Pencarian anggota `ACTIVE`; wajib untuk jenis anggota |
| `subjectName` | Nama subjek | Terisi otomatis dari anggota; dapat diisi manual untuk jenis tanpa anggota |
| `eventDate` | Tanggal kejadian | Tidak boleh melebihi hari ini |
| `recordedDate` | Tanggal pencatatan | Default hari ini, read-only untuk pengguna biasa |
| `notes` | Catatan | Opsional |

Langkah 2 — Peserta (opsional): daftar peserta dengan peran pasangan/anak/orang tua/saksi/lainnya; tombol "Tambah Peserta".

Langkah 3 — Ringkasan: jenis, subjek, tanggal, daftar persyaratan yang akan dibuat, tombol "Simpan Administrasi".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Jenis kosong | `Jenis administrasi wajib dipilih.` |
| Anggota kosong untuk jenis anggota | `Jenis administrasi ini memerlukan anggota jemaat.` |
| Anggota nonaktif | `Anggota tidak aktif.` |
| Tanggal kejadian besok | `Tanggal kejadian tidak boleh melebihi hari ini.` |
| Tanggal catat sebelum kejadian | `Tanggal pencatatan tidak boleh sebelum tanggal kejadian.` |
| Nama subjek kosong | `Nama subjek wajib diisi.` |

## 4. Detail administrasi

Header:

- Nomor resmi (besar, monospace) atau "Nomor belum diterbitkan".
- Jenis, nama subjek, tanggal kejadian.
- Badge status dan badge "Historis" bila ada.
- Tombol aksi sesuai status dan permission:

| Status | Tombol |
| :--- | :--- |
| `DRAFT` | "Ajukan", "Ubah" |
| `SUBMITTED` | "Verifikasi", "Tolak" |
| `VERIFIED` | "Setujui", "Tolak" |
| `APPROVED` | "Terbitkan Nomor" |
| `ISSUED` | "Arsipkan" |
| `REJECTED` | "Perbaiki" |
| `ARCHIVED` | tidak ada aksi tulis |

Tab:

| Tab | Isi |
| :--- | :--- |
| Ringkasan | Data administrasi, subjek, tanggal, catatan, status |
| Persyaratan | Daftar submission dengan checkbox, dokumen, catatan |
| Peserta | Daftar peserta + tambah/hapus saat `DRAFT` |
| Dokumen | Daftar dokumen + unggah + unduh + arsip |
| Riwayat | Timeline workflow |

Banner:

- `REJECTED`: merah dengan alasan penolakan dan tombol "Perbaiki".
- `DRAFT` dengan persyaratan kurang: kuning "Masih ada persyaratan wajib yang belum lengkap."
- `ISSUED`: hijau "Administrasi sudah diterbitkan. Data tidak dapat diubah."
- `ARCHIVED` + historis: abu "Data historis. Hanya dapat dibaca."

## 5. Tab persyaratan

Daftar kartu per persyaratan:

- Nama, badge "Wajib"/"Opsional", badge "Butuh dokumen".
- Checkbox "Selesai" (disabled bila bukan `DRAFT`).
- Bila butuh dokumen: tautan dokumen aktif atau tombol "Unggah Dokumen".
- Catatan singkat.
- Waktu dan pelaku penyelesaian.

Aturan:

- Checkbox tidak aktif bila `requiresDocument` dan belum ada dokumen; tampilkan tooltip "Unggah dokumen terlebih dahulu."
- Menandai selesai langsung menyimpan; tidak perlu tombol simpan terpisah.
- Membuka kembali meminta konfirmasi.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Butuh dokumen | `Dokumen pendukung wajib diunggah.` |
| Terkunci | `Persyaratan tidak dapat diubah pada status ini.` |
| Dokumen milik administrasi lain | `Dokumen bukan milik administrasi ini.` |

## 6. Tab peserta

Tabel: Nama, Peran, Anggota/Eksternal, Catatan, Aksi.

Dialog tambah peserta:

1. Sumber: anggota / nama manual.
2. Anggota: pencarian; nama manual: field nama.
3. Peran: Pasangan, Anak, Orang Tua, Saksi, Lainnya.
4. Catatan.
5. Tombol "Tambahkan".

Pesan: peserta ganda, nama kosong, administrasi terkunci.

## 7. Tab dokumen

Grid/list dokumen: ikon tipe, nama asli, nomor dokumen, ukuran, waktu unggah, pengunggah, status arsip.

Aksi: "Unduh" (signed URL), "Arsipkan" (bila `ISSUED`), "Lampirkan ke persyaratan" (saat `DRAFT`).

Dialog unggah:

1. Dropzone dengan teks "PDF, JPG, atau PNG. Maksimal 10 MB."
2. Nomor dokumen (opsional).
3. Persyaratan terkait (opsional).
4. Catatan.
5. Progress bar.
6. Tombol "Unggah".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tipe salah | `Tipe berkas tidak diizinkan. Gunakan PDF, JPG, atau PNG.` |
| Terlalu besar | `Ukuran berkas maksimal 10 MB.` |
| Isi tidak cocok | `Isi berkas tidak sesuai tipe yang dinyatakan.` |
| Gagal unggah | `Unggah gagal. Coba lagi.` |
| Nomor duplikat | `Nomor dokumen sudah dipakai.` |
| Terkunci | `Dokumen hanya dapat diunggah saat administrasi berstatus Draf.` |

## 8. Dialog workflow

Ajukan:

1. Ringkasan kelengkapan: `3/3 persyaratan wajib selesai`.
2. Daftar kekurangan bila ada; tombol Ajukan disabled.
3. Catatan opsional.
4. Tombol "Batal", "Ajukan untuk Verifikasi".

Verifikasi:

1. Ringkasan persyaratan dan dokumen.
2. Catatan.
3. Tombol "Verifikasi". Bila pelaku adalah pembuat, tombol disabled dengan pesan "Pembuat tidak dapat memverifikasi sendiri."

Setujui:

1. Ringkasan.
2. Catatan.
3. Tombol "Setujui". Bila pelaku sama dengan pembuat/pemverifikasi, disabled.

Tolak:

1. Alasan (wajib, 10–300).
2. Tombol "Tolak Administrasi" (`danger`).

Terbitkan:

1. Info: nomor akan dibuat otomatis dengan format `001/BAPTIS/XI/2026`.
2. Tanggal terbit (default hari ini).
3. Catatan.
4. Tombol "Terbitkan Nomor".
5. Setelah sukses: tampilkan nomor besar + tombol "Salin Nomor".

Arsipkan: konfirmasi + catatan; tombol "Arsipkan".

Perbaiki (dari `REJECTED`): alasan perbaikan (wajib) + tombol "Buka Kembali sebagai Draf".

## 9. Jenis dan persyaratan

Daftar jenis: kode, nama, jumlah persyaratan, jumlah administrasi aktif, status.

Detail jenis: data jenis + tabel persyaratan (kode, nama, wajib, butuh dokumen, urutan, status).

Dialog jenis: kode (immutable setelah dipakai), nama, deskripsi, butuh nomor, urutan.

Dialog persyaratan: kode, nama, deskripsi, wajib, butuh dokumen, urutan.

Peringatan: "Perubahan persyaratan hanya berlaku untuk administrasi baru. Administrasi yang sudah dibuat tetap memakai salinan persyaratan sebelumnya."

## 10. Data historis

Form khusus:

1. Jenis.
2. Subjek: anggota (opsional) atau nama manual.
3. Tanggal kejadian (wajib lampau).
4. Tanggal pencatatan (default hari ini).
5. Nomor resmi lama (opsional).
6. Catatan.
7. Checkbox "Saya memastikan data ini berasal dari register resmi gereja."
8. Tombol "Simpan sebagai Arsip".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanggal kejadian hari ini | `Data historis harus bertanggal lampau.` |
| Nomor sudah dipakai | `Nomor administrasi sudah dipakai.` |
| Belum centang | `Centang pernyataan sebelum menyimpan.` |

## 11. Konfirmasi kematian

Modal dua langkah:

Langkah 1:

1. Nama anggota (read-only) + status.
2. Tanggal kematian.
3. Nama pengonfirmasi dan hubungan.
4. Tautkan administrasi kematian (opsional).
5. Catatan.

Langkah 2 — konfirmasi:

- Teks: "Status anggota akan menjadi Meninggal. Keluarga dan komisi aktif akan ditutup. Tindakan ini tidak dapat dibatalkan."
- Field teks: ketik nama anggota untuk mengonfirmasi.
- Tombol "Batal", "Konfirmasi Kematian" (`danger`).

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanggal besok | `Tanggal kematian tidak valid.` |
| Sudah meninggal | `Kematian anggota sudah dikonfirmasi.` |
| Administrasi tidak cocok | `Administrasi kematian tidak sesuai dengan anggota ini.` |
| Nama konfirmasi salah | `Ketik nama anggota dengan benar untuk melanjutkan.` |
| Gagal | `Konfirmasi gagal. Tidak ada data yang diubah.` |

## 12. Teks terlarang

- "Submission" — gunakan "Persyaratan".
- "Issue" — gunakan "Terbitkan".
- Menampilkan nomor dokumen atau isi dokumen di daftar umum tanpa permission.
- Menampilkan tautan unduhan permanen; selalu signed URL.
- Menyebut status `ARCHIVED` sebagai "dihapus".
