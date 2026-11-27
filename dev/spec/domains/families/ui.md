# Families — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar keluarga | `/cms/families` | `families.read` | FR-FAM-005 |
| Tambah keluarga | `/cms/families/new` | `families.create` | FR-FAM-001 |
| Detail keluarga | `/cms/families/:id` | `families.read` | FR-FAM-002..007 |
| Ubah keluarga | `/cms/families/:id/edit` | `families.update` | FR-FAM-004 |

## 2. Daftar keluarga

Susunan:

1. Judul "Keluarga" + deskripsi "Data keluarga jemaat dan anggotanya."
2. Tombol "Tambah Keluarga" (bila `families.create`).
3. Filter: pencarian (nama keluarga, nomor keluarga, nama kepala), status, kota, jumlah anggota minimum.
4. Info hasil: "Menampilkan 1–20 dari 45 keluarga".
5. Tabel: Keluarga, Kepala Keluarga, Anggota, Kota, Status, Aksi.
6. Pagination.

Kolom tabel:

| Kolom | Isi |
| :--- | :--- |
| Keluarga | Nama keluarga, `family_number` di bawah dengan `text-muted` |
| Kepala Keluarga | Nama + `member_number`; tautan ke detail anggota |
| Anggota | Jumlah anggota aktif, misalnya "4 orang" |
| Kota | `address.city`; `—` bila kosong |
| Status | Badge `Aktif` hijau, `Nonaktif` abu |
| Aksi | "Lihat", menu `⋯` (Ubah, Ubah kepala keluarga, Nonaktifkan) sesuai permission |

State:

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton 5 baris |
| Empty | "Belum ada data keluarga." + tombol Tambah (bila berhak) |
| Empty filter | "Tidak ada keluarga yang cocok dengan filter." + Reset |
| Error | "Gagal memuat daftar keluarga. Coba lagi." |
| Forbidden | Halaman 403 |

Mobile (< `md`): kartu berisi nama keluarga, nomor, kepala keluarga, jumlah anggota, badge status, tombol `⋯`.

## 3. Tambah keluarga

Form satu kolom lebar 640 px, dua section.

### Section 1 — Kepala keluarga

1. Pencarian anggota: input "Cari nama atau nomor anggota".
2. Hasil pencarian berupa daftar pilihan (maks 8): nama, member number, kategori, usia. Hanya anggota `ACTIVE` tanpa keluarga aktif.
3. Setelah dipilih: kartu anggota terpilih dengan foto/inisial, nama, member number, tombol "Ganti".
4. Bantuan: "Kepala keluarga harus anggota aktif yang belum terdaftar pada keluarga lain."

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Belum memilih | `Kepala keluarga wajib dipilih.` |
| Anggota sudah berkeluarga | `Anggota ini sudah terdaftar pada keluarga lain.` |
| Pencarian < 2 karakter | Tidak ada hasil, tidak ada error |

### Section 2 — Data keluarga

| Urutan | Field | Label | Bantuan |
| :--- | :--- | :--- | :--- |
| 5 | `name` | Nama keluarga | "Kosongkan untuk memakai nama kepala keluarga." Placeholder mengikuti nama terpilih |
| 6 | `phone` | Telepon keluarga | Opsional |
| 7 | `addressStreet` | Alamat | — |
| 8 | `addressRt` / `addressRw` | RT / RW | — |
| 9 | `addressVillage` | Kelurahan/Desa | — |
| 10 | `addressDistrict` | Kecamatan | — |
| 11 | `addressCity` | Kota/Kabupaten | — |
| 12 | `addressProvince` | Provinsi | — |
| 13 | `addressPostalCode` | Kode pos | — |

Bantuan section alamat: "Alamat ini menjadi alamat default anggota yang belum memiliki alamat sendiri."

Aksi: "Batal", "Simpan Keluarga".

Pesan error field mengikuti tabel di `domains/members/ui.md` §3 untuk alamat dan telepon, ditambah:

| Kondisi | Pesan |
| :--- | :--- |
| Nama > 100 | `Nama keluarga maksimal 100 karakter.` |
| Alamat parsial | `Alamat wajib diisi bila mengisi kota atau kode pos.` |

## 4. Detail keluarga

Header:

- Nama keluarga, `family_number`, badge status, jumlah anggota aktif.
- Kepala keluarga: nama + tautan ke detail anggota.
- Tombol: "Ubah", "Ubah Kepala Keluarga", menu `⋯` (Nonaktifkan, Export keluarga ini).

Tab:

| Tab | Isi |
| :--- | :--- |
| Anggota | Tabel anggota aktif: Nama, Member ID, Peran, Tanggal bergabung, Usia, Aksi |
| Alamat | Alamat lengkap + telepon keluarga |
| Riwayat | Anggota yang sudah keluar: nama, peran, bergabung, keluar, alasan |

Peran ditampilkan sebagai label: `Kepala Keluarga`, `Istri/Suami`, `Anak`, `Lainnya`.

Aksi per baris anggota aktif:

- "Keluarkan" (bila bukan kepala dan pelaku punya `families.member.remove`).
- "Jadikan Kepala" (membuka dialog ubah kepala dengan anggota tersebut terpilih).

Tombol "Tambah Anggota" di atas tabel (bila `families.member.assign`).

State:

| State | Tampilan |
| :--- | :--- |
| Anggota kosong | "Belum ada anggota aktif di keluarga ini." + tombol Tambah Anggota |
| Riwayat kosong | "Belum ada anggota yang keluar." |
| Error | "Gagal memuat data keluarga. Coba lagi." |
| Not found | "Data keluarga tidak ditemukan." + tombol kembali |
| Keluarga nonaktif | Banner abu "Keluarga nonaktif." + tombol "Aktifkan" |

## 5. Dialog tambah anggota

1. Input pencarian anggota, hanya menampilkan anggota `ACTIVE` tanpa keluarga aktif.
2. Daftar hasil: nama, member number, usia, kategori. Anggota yang sudah berkeluarga tidak muncul, dengan catatan di bawah: "Anggota yang sudah terdaftar pada keluarga lain tidak ditampilkan."
3. Field peran: `Istri/Suami`, `Anak`, `Lainnya`. Tidak ada opsi kepala.
4. Field tanggal bergabung (default hari ini, maks hari ini).
5. Tombol "Batal", "Tambahkan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Tanpa anggota dipilih | `Pilih anggota terlebih dahulu.` |
| Tanggal masa depan | `Tanggal bergabung tidak boleh melebihi hari ini.` |
| Anggota sudah berkeluarga (balapan data) | `Anggota ini sudah terdaftar pada keluarga lain.` |

## 6. Dialog keluarkan anggota

1. Judul "Keluarkan <nama> dari keluarga?"
2. Body: "Riwayat keanggotaan tetap tersimpan. Anggota dapat ditambahkan ke keluarga lain setelah keluar."
3. Field tanggal keluar (default hari ini, min tanggal bergabung, maks hari ini).
4. Field alasan (wajib, 10–200 karakter).
5. Tombol "Batal", "Keluarkan" (varian `danger`).

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Alasan < 10 | `Alasan wajib diisi, 10–200 karakter.` |
| Tanggal sebelum bergabung | `Tanggal keluar tidak boleh sebelum tanggal bergabung.` |
| Tanggal masa depan | `Tanggal keluar tidak boleh melebihi hari ini.` |
| Anggota adalah kepala | Dialog tidak menampilkan tombol Keluarkan; teks "Tetapkan kepala keluarga baru terlebih dahulu." |

## 7. Dialog ubah kepala keluarga

1. Judul "Ubah kepala keluarga".
2. Info kepala saat ini.
3. Pilihan kepala baru: daftar anggota aktif selain kepala saat ini (radio dengan nama, peran, usia).
4. Field peran kepala lama setelah perubahan: `Istri/Suami`, `Anak`, `Lainnya`.
5. Field alasan (wajib, 10–200 karakter).
6. Peringatan: "Seluruh data dan riwayat tetap tersimpan. Perubahan dicatat di audit log."
7. Tombol "Batal", "Simpan perubahan".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Belum pilih anggota | `Pilih kepala keluarga baru.` |
| Alasan kosong | `Alasan wajib diisi, 10–200 karakter.` |
| Anggota tidak aktif (balapan data) | `Anggota tidak aktif dan tidak dapat menjadi kepala keluarga.` |

## 8. Dialog nonaktifkan keluarga

1. Judul "Nonaktifkan keluarga?"
2. Body: "Keluarga nonaktif tidak muncul saat menambah anggota baru. Data anggota dan riwayat tetap tersimpan."
3. Bila masih ada anggota aktif: pesan `Keluarga masih memiliki anggota aktif.`, tombol simpan disabled, tautan ke tab Anggota.
4. Field alasan (wajib).
5. Tombol "Batal", "Nonaktifkan" (`danger`).

## 9. Export keluarga

1. Ringkasan filter dan jumlah baris.
2. Format: PDF, XLSX, CSV.
3. Catatan: "Export tidak memuat NIK."
4. Tombol "Export".
5. Hasil: kartu unduhan dengan nama file `keluarga-gkjw-mulyorejo-2026-11-26.xlsx` dan masa berlaku tautan.

## 10. Empty dan error state

| Layar | Empty | Error |
| :--- | :--- | :--- |
| Daftar | "Belum ada data keluarga." | "Gagal memuat daftar keluarga. Coba lagi." |
| Detail — anggota | "Belum ada anggota aktif." | "Gagal memuat anggota keluarga." |
| Detail — riwayat | "Belum ada anggota yang keluar." | "Gagal memuat riwayat." |
| Pencarian anggota | "Tidak ada anggota yang cocok." + saran periksa ejaan | idem |

## 11. Teks terlarang

- "Family" untuk label UI — gunakan "Keluarga".
- "Head of Family" — gunakan "Kepala Keluarga".
- Menampilkan NIK anggota di layar keluarga.
- Menghapus keluarga dari UI; hanya nonaktifkan.
