# Roles

Daftar role kanonik CMS. Dokumen ini menggantikan daftar role yang tersebar di PRD §4.2, SRS §2.2, SDD §8, dan Security Specification §5.2.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-26

## 1. Prinsip

1. Role adalah kumpulan permission, bukan sumber kebenaran akses. Pemeriksaan selalu memakai permission.
2. Satu akun boleh punya lebih dari satu role. Permission efektif = gabungan seluruh role.
3. Penambahan role tidak boleh memberi permission di luar daftar role tersebut.
4. Role tidak menentukan tampilan dashboard, tetapi dashboard membaca permission untuk memilih widget.
5. Tidak ada registrasi publik. Akun hanya dibuat `super_admin` atau `admin_gereja`.
6. Public User bukan role CMS dan tidak punya baris di tabel role.

## 2. Daftar role

Kode role dipakai di database dan permission check. Label dipakai di UI.

| Kode | Label | Tujuan | Data scope bawaan |
| :--- | :--- | :--- | :--- |
| `super_admin` | Super Admin | Pengelolaan teknis, konfigurasi sistem, audit, backup | `all` |
| `admin_gereja` | Admin Gereja | Pengelolaan operasional CMS dan akun pengguna | `all` |
| `pendeta` | Pendeta | Pelayanan, jadwal ibadah, persetujuan administrasi gerejawi | `all` (baca), tulis pada worship dan administration |
| `ketua_majelis` | Ketua Majelis | Pengawasan organisasi dan persetujuan kebijakan | `all` (baca), approve terbatas |
| `wakil_ketua_majelis` | Wakil Ketua Majelis | Pendamping pengawasan | `all` (baca) |
| `anggota_majelis` | Anggota Majelis | Aktivitas organisasi dan pelayanan | `all` (baca) |
| `sekretaris` | Sekretaris | Data anggota, keluarga, administrasi, dokumen | `all` |
| `bendahara_umum` | Bendahara Umum | Konsolidasi keuangan, verifikasi, posting | `all` pada finance |
| `bendahara_komisi` | Bendahara Komisi | Kas dan transaksi satu komisi | `commission` |
| `diaken` | Diaken | Pelayanan diakonia | `all` (baca terbatas) |
| `pelayan_duka` | Pelayan Duka | Konfirmasi peristiwa kematian | `all` (baca terbatas) |
| `pengelola_konten` | Pengelola Konten | Konten website publik | `all` pada content |

Total: 12 role CMS.

## 3. Batasan per role

### `super_admin`

- Satu-satunya role yang boleh mengelola role dan permission.
- Satu-satunya role yang boleh menjalankan backup dan restore.
- Satu-satunya role yang boleh menutup ulang periode keuangan (lihat ADR-006).
- Boleh semua permission, tetapi setiap aksi tetap dicatat di audit log.
- Tidak boleh menonaktifkan akun `super_admin` terakhir yang aktif.

### `admin_gereja`

- Mengelola akun CMS, kecuali memberikan atau mencabut role `super_admin`.
- Tidak boleh mengubah konfigurasi teknis, backup, atau monitoring.
- Memverifikasi transaksi keuangan yang dibuat `bendahara_umum` (ADR-015).

### `pendeta`

- Mengelola jadwal ibadah, petugas, dan rekap kehadiran.
- Menyetujui administrasi gerejawi (baptis, sidi, pernikahan, surat).
- Melihat dan mengekspor laporan ibadah.
- Tidak boleh melihat NIK.

### `ketua_majelis` dan `wakil_ketua_majelis`

- Baca seluruh modul operasional.
- `ketua_majelis` menyetujui transaksi ≥ Rp 5.000.000 (ADR-015).
- Tidak boleh mengubah data anggota, keuangan, atau konten.

### `anggota_majelis`

- Baca data anggota dan keluarga tanpa NIK.
- Baca organisasi, pelayanan, jadwal ibadah, event.
- Tidak punya akses tulis ke modul mana pun pada MVP.

### `sekretaris`

- Pengelola utama data anggota, keluarga, dan dokumen.
- Boleh melihat NIK (`members.nik.read`).
- Boleh membuat administrasi gerejawi, tidak boleh mengesahkan.
- Tidak punya akses keuangan.

### `bendahara_umum`

- Mengelola Chart of Accounts, verifikasi, posting, transfer, dan laporan konsolidasi.
- Tidak boleh memverifikasi transaksi yang ia buat sendiri.
- Tidak boleh menutup ulang periode tanpa `super_admin`.

### `bendahara_komisi`

- Hanya melihat dan membuat transaksi untuk komisi yang ditugaskan (`data_scope = commission`).
- Tidak boleh memverifikasi, menyetujui, atau posting.
- Bila punya lebih dari satu komisi, scope berlaku untuk komisi yang tercatat di `user_scopes`.

### `diaken`

- Baca data anggota dan keluarga tanpa NIK.
- Baca event, jadwal ibadah, laporan pelayanan.
- Tidak punya akses tulis pada MVP.

### `pelayan_duka`

- Baca data anggota dan keluarga tanpa NIK.
- Satu-satunya role selain `super_admin`, `admin_gereja`, dan `sekretaris` yang boleh mengonfirmasi status `DECEASED`.
- Boleh membuat catatan administrasi kematian.

### `pengelola_konten`

- Kelola konten, galeri, FAQ, dan konfigurasi website publik.
- Tidak boleh mengubah data anggota, keuangan, atau pengguna.

## 4. Multiple role

Contoh kombinasi yang sah:

| Kombinasi | Efek |
| :--- | :--- |
| `sekretaris` + `bendahara_komisi` | Boleh kelola anggota dan transaksi komisinya |
| `pendeta` + `ketua_majelis` | Boleh kelola ibadah dan menyetujui administrasi serta transaksi besar |
| `admin_gereja` + `pengelola_konten` | Operasional penuh plus konten |

Kombinasi yang dilarang:

| Kombinasi | Alasan |
| :--- | :--- |
| Satu akun memegang `bendahara_umum` dan `admin_gereja`, lalu memverifikasi transaksi yang ia buat sendiri | Melanggar separation of duties (ADR-008, ADR-015); sistem menolak saat verifikasi |
| `super_admin` pada akun yang dipakai bersama | Akun tidak boleh dipakai bersama (Administrator Manual §3.1) |

Sistem tidak memblokir kombinasi role secara teknis, kecuali pelanggaran separation of duties pada saat verifikasi transaksi. Peringatan ditampilkan di halaman detail pengguna.

## 5. Proteksi `super_admin`

- Hanya `super_admin` yang boleh memberikan atau mencabut role `super_admin`.
- Pencabutan role `super_admin` ditolak bila akun tersebut satu-satunya `super_admin` aktif.
- Penonaktifan akun ditolak bila akun tersebut satu-satunya `super_admin` aktif.
- Setiap perubahan role `super_admin` dicatat di audit log dengan nilai sebelum dan sesudah.

## 6. Penugasan role

- Role diberikan saat pembuatan akun atau setelah aktivasi.
- Perubahan role berlaku pada request berikutnya, bukan memaksa logout.
- Perubahan role wajib menyertakan alasan (maksimal 200 karakter).
- Riwayat perubahan role disimpan di `user_role_histories`, bukan hanya di audit log.

## 7. Traceability

| Sumber | Perbedaan yang diselesaikan |
| :--- | :--- |
| PRD §4.2 | "Jemaat" bukan role CMS, melainkan Public User |
| SRS §2.2 | Daftar 13 user class termasuk Public User; sekarang dipisah |
| SDD §8 | Permission tetap `module.action`, daftar role dipindah ke sini |
| Security §5.2 | Daftar role disamakan dengan dokumen ini |
