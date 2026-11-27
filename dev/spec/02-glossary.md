# Glossary

Istilah yang dipakai konsisten di seluruh `dev/spec/`. Bila istilah belum ada di sini, tambahkan sebelum dipakai.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-26

## 1. Istilah gereja

| Istilah | Definisi |
| :--- | :--- |
| GKJW | Gereja Kristen Jawi Wetan |
| Jemaat | Kesatuan umat di satu lokasi pelayanan; dalam sistem juga berarti anggota jemaat |
| Majelis | Badan kepemimpinan jemaat, terdiri atas pendeta dan anggota majelis |
| Ketua Majelis | Pimpinan majelis jemaat |
| Wakil Ketua Majelis | Pendamping ketua majelis |
| Anggota Majelis | Anggota badan majelis selain ketua dan wakil |
| Pendeta | Pelayan yang menahbiskan pelayanan sakramen dan pastoral; penugasan dikelola terpisah dari keanggotaan |
| Diaken | Pelayan diakonia, pelayanan sosial dan kasih |
| Pelayan Duka | Petugas yang mendampingi dan mengonfirmasi peristiwa kematian anggota |
| Sekretaris | Pengelola data anggota, keluarga, dan administrasi |
| Bendahara Umum | Pengelola konsolidasi keuangan jemaat |
| Bendahara Komisi | Pengelola kas dan transaksi satu komisi |
| Komisi | Kelompok pelayanan di dalam jemaat, misalnya komisi anak, pemuda, musik |
| Pelayanan / Ministry | Kegiatan dan kelompok pelayanan, termasuk komisi |
| Baptis | Sakramen baptis |
| Sidi | Pengakuan iman dewasa; anggota yang sudah sidi disebut "sudah sidi" |
| Belum Sidi | Anggota yang belum menerima sidi |
| Ibadah | Kegiatan peribadahan, punya jadwal, tema, pembicara, petugas |
| Renungan | Tulisan rohani harian untuk website publik |
| Administrasi gerejawi | Pencatatan peristiwa gerejawi: baptis, sidi, pernikahan, kematian, surat |
| Surat | Dokumen resmi gereja bernomor, misalnya surat keterangan |
| Kepala Keluarga | Anggota yang ditunjuk sebagai penanggung jawab satu keluarga |

## 2. Istilah produk dan teknis

| Istilah | Definisi |
| :--- | :--- |
| Public Website | Situs publik tanpa login |
| CMS | Church Management System, aplikasi internal |
| CMS User | Pemilik akun CMS; selalu punya minimal satu role |
| Public User | Pengunjung website publik, tanpa akun |
| Role | Kumpulan permission yang diberikan ke pengguna |
| Permission | Izin satu aksi, format `module.action` |
| Data scope | Batas data yang boleh diakses: `all`, `commission`, `own` |
| FR | Functional Requirement, satu perilaku yang bisa diuji |
| NFR | Non-Functional Requirement |
| BR | Business Rule |
| ADR | Architecture Decision Record |
| AC | Acceptance Criteria, format Given/When/Then |
| RTM | Requirements Traceability Matrix |
| Soft delete | Data ditandai nonaktif atau terarsip, tidak dihapus fisik |
| Audit log | Catatan aktivitas append-only |
| Reversal | Transaksi koreksi yang membalik transaksi asli |
| Adjustment | Transaksi koreksi nilai tanpa membalik penuh |
| Posting | Proses mengubah transaksi approved menjadi jurnal permanen |
| Opening balance | Saldo awal akun saat sistem mulai dipakai |
| Rekap kehadiran | Angka total kehadiran per ibadah, bukan presensi per orang |
| Quarantine | Status file yang belum lolos pemeriksaan (belum aktif di MVP, lihat ADR-012) |
| Signed URL | URL sementara berbatas waktu untuk mengakses file privat |

## 3. Konvensi penulisan

- Nama role memakai `snake_case` di kode (`super_admin`) dan label Indonesia di UI (`Super Admin`).
- Status data memakai `UPPER_SNAKE_CASE` di kode, label Indonesia di UI.
- Istilah teknis tidak diterjemahkan: `endpoint`, `payload`, `deploy`, `commit`, `pull request`, `cache`, `queue`, `migration`.
- Istilah gereja tidak diterjemahkan ke Inggris. Tulis "komisi", bukan "commission" di narasi; di kode tabel boleh `commission`.
