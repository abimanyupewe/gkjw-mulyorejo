# USER GUIDE

## GKJW Jemaat Mulyorejo Website & Church Management System

**Versi Dokumen:** Draft 0.1  
**Status:** Draft  
**Jenis Dokumen:** User Documentation

---

# 1\. Pendahuluan

## 1.1 Tujuan

User Guide merupakan panduan penggunaan GKJW Jemaat Mulyorejo Website & Church Management System.

Dokumen ini membantu pengguna memahami cara mengakses website, menggunakan fitur publik, mengakses CMS, mengelola informasi, serta menjalankan aktivitas sesuai role dan permission yang dimiliki.

## 1.2 Ruang Lingkup

Panduan ini mencakup:

* Penggunaan website publik.

* Login CMS.

* Dashboard.

* Pengelolaan akun.

* Pengelolaan anggota.

* Pengelolaan keluarga.

* Pengelolaan organisasi.

* Pengelolaan pelayanan.

* Pengelolaan ibadah.

* Pengelolaan acara.

* Administrasi gereja.

* Pengelolaan keuangan.

* Pengelolaan konten.

* Pengelolaan dokumen.

* Notifikasi.

* Reporting.

* Audit log.

* System monitoring.

## 1.3 Target Pengguna

Panduan ini ditujukan kepada:

* Pengunjung website.

* Super Admin.

* Admin Gereja.

* Pendeta.

* Majelis/Penatua.

* Diaken.

* Pelayan Duka.

* Sekretaris.

* Bendahara Umum.

* Bendahara Komisi.

* Pengelola Konten.

Fitur yang dapat digunakan setiap pengguna bergantung pada role dan permission yang diberikan.

---

# 2\. Website Publik

## 2.1 Mengakses Website

Pengunjung dapat mengakses website GKJW Jemaat Mulyorejo melalui domain resmi gereja.

Website publik dapat diakses tanpa login.

Website menyediakan informasi mengenai:

* Profil gereja.

* Sejarah gereja.

* Visi dan misi.

* Struktur organisasi.

* Pelayanan.

* Jadwal ibadah.

* Berita.

* Pengumuman.

* Renungan.

* Agenda.

* Galeri.

* FAQ.

* Kontak.

## 2.2 Homepage

Homepage merupakan halaman utama website.

Homepage menyediakan ringkasan informasi gereja, antara lain:

* Announcement Bar.

* Navbar.

* Hero Section.

* Welcome Section.

* About Us.

* Worship Schedule.

* Our Ministries.

* Latest News.

* Upcoming Events.

* Daily Reflection.

* Gallery.

* Location & Contact.

* FAQ.

* Call to Action.

* Footer.

Pengunjung dapat menggunakan homepage untuk memperoleh informasi utama tanpa harus membuka seluruh halaman.

## 2.3 Navigasi Website

Navbar menyediakan akses menuju halaman utama website.

Menu navigasi meliputi:

* Profil Gereja.

* Pelayanan.

* Informasi.

* Agenda.

* Galeri.

* Kontak.

Pengunjung dapat membuka menu sesuai informasi yang ingin diakses.

Pada perangkat mobile, navigasi menggunakan menu hamburger dengan mekanisme accordion sesuai implementasi website.

## 2.4 Profil Gereja

Halaman Profil Gereja menyediakan informasi mengenai:

* Sejarah gereja.

* Visi dan misi.

* Struktur organisasi.

* Pendeta.

* Informasi gereja.

Pengunjung dapat melihat informasi organisasi yang sedang berlaku.

Informasi struktur organisasi yang ditampilkan pada website publik merupakan struktur aktif.

## 2.5 Pelayanan

Halaman Pelayanan menyediakan informasi mengenai kategori pelayanan dan komisi yang terdapat di gereja.

Pengunjung dapat melihat:

* Nama pelayanan.

* Deskripsi.

* Informasi terkait pelayanan.

* Struktur pelayanan yang dipublikasikan.

Informasi ditampilkan berdasarkan konten yang telah dipublikasikan oleh pengelola.

## 2.6 Jadwal Ibadah

Halaman Jadwal Ibadah digunakan untuk melihat jadwal ibadah gereja.

Informasi dapat mencakup:

* Kategori ibadah.

* Tanggal.

* Waktu.

* Lokasi.

* Tema.

* Pelayan.

Pengunjung dapat melihat jadwal yang telah dipublikasikan.

## 2.7 Berita dan Pengumuman

Halaman Informasi menyediakan berita, pengumuman, dan konten gereja lainnya.

Pengunjung dapat:

* Membaca berita.

* Membaca pengumuman.

* Membuka detail artikel.

* Membagikan halaman melalui fitur share apabila tersedia.

## 2.8 Renungan

Pengunjung dapat membaca renungan yang telah dipublikasikan.

Renungan dapat menampilkan:

* Judul.

* Isi renungan.

* Penulis.

* Tanggal publikasi.

## 2.9 Agenda dan Event

Halaman Agenda menampilkan informasi acara gereja.

Informasi dapat mencakup:

* Nama acara.

* Tanggal.

* Waktu.

* Lokasi.

* Deskripsi.

* Status pendaftaran.

Apabila pendaftaran tersedia, pengunjung dapat mengikuti prosedur pendaftaran yang ditampilkan.

## 2.10 Galeri

Halaman Galeri menampilkan dokumentasi foto kegiatan gereja.

Pengunjung dapat:

* Melihat dokumentasi foto.

* Membuka foto.

* Melihat detail dokumentasi.

* Menggunakan filter tanggal apabila tersedia.

* Menggunakan pencarian dokumentasi.

* Membagikan dokumentasi apabila tersedia.

Galeri menampilkan dokumentasi yang telah dipublikasikan.

## 2.11 FAQ

FAQ digunakan untuk menemukan jawaban atas pertanyaan umum.

Pengunjung dapat:

1. Membuka halaman FAQ.

2. Memilih kategori.

3. Membuka pertanyaan.

4. Membaca jawaban.

FAQ menggunakan tampilan accordion.

## 2.12 Kontak

Halaman Kontak menyediakan informasi lokasi dan kontak gereja.

Pengunjung dapat menggunakan formulir kontak untuk menyampaikan pesan.

Formulir dapat mencakup:

* Nama.

* Email.

* Subject.

* Message.

### Langkah Mengirim Pesan

1. Buka halaman Kontak.

2. Isi nama.

3. Isi email.

4. Isi subject.

5. Isi pesan.

6. Periksa kembali informasi.

7. Kirim pesan.

Pengiriman pesan dibatasi oleh mekanisme rate limiting sistem.

Pengunjung harus memastikan informasi yang dikirim sesuai dan tidak mengirim pesan berulang secara berlebihan.

---

# 3\. Mengakses CMS

## 3.1 CMS Overview

CMS merupakan bagian internal sistem yang digunakan untuk mengelola data dan operasional gereja.

CMS hanya dapat diakses oleh pengguna yang memiliki akun.

Public registration tidak tersedia.

## 3.2 Login

Pengguna CMS harus login menggunakan username atau email dan password.

### Langkah Login

1. Buka halaman login CMS.

2. Masukkan username atau email.

3. Masukkan password.

4. Klik tombol Login.

5. Tunggu proses autentikasi.

6. Apabila berhasil, pengguna akan diarahkan ke dashboard.

## 3.3 Login Failure

Login dapat gagal apabila:

* Username atau email tidak ditemukan.

* Password salah.

* Akun tidak aktif.

* Akun belum diaktivasi.

* Akun terkena pembatasan login.

* Terjadi gangguan sistem.

Pengguna harus mengikuti pesan yang ditampilkan sistem.

## 3.4 Aktivasi Akun

Akun baru dibuat atau diundang oleh administrator.

### Langkah Aktivasi

1. Pengguna menerima email invitation.

2. Pengguna membuka link invitation.

3. Pengguna mengikuti proses aktivasi.

4. Pengguna menetapkan password.

5. Pengguna menyelesaikan aktivasi.

6. Pengguna dapat login.

## 3.5 Reset Password

Apabila pengguna lupa password:

1. Buka halaman login.

2. Pilih Forgot Password.

3. Masukkan email yang terdaftar.

4. Kirim permintaan reset.

5. Periksa email.

6. Buka link reset.

7. Tetapkan password baru.

8. Login menggunakan password baru.

## 3.6 Logout

Untuk mengakhiri sesi:

1. Buka menu akun.

2. Pilih Logout.

3. Sistem mengakhiri session.

4. Pengguna kembali ke halaman login.

Pengguna disarankan logout setelah menggunakan CMS, terutama ketika menggunakan perangkat bersama.

---

# 4\. Dashboard CMS

## 4.1 Dashboard Overview

Dashboard merupakan halaman utama CMS.

Dashboard menampilkan informasi yang relevan berdasarkan role pengguna.

## 4.2 Dashboard Widget

Dashboard dapat menampilkan:

* Ringkasan anggota.

* Ringkasan keluarga.

* Struktur organisasi.

* Jadwal ibadah.

* Event.

* Administrasi.

* Keuangan.

* Konten.

* Notifikasi.

* Informasi operasional.

Widget yang ditampilkan dapat berbeda berdasarkan role.

## 4.3 Multiple Roles

Pengguna yang memiliki beberapa role dapat memperoleh kombinasi informasi dashboard sesuai konfigurasi role yang dimiliki.

Dashboard tidak memberikan permission tambahan.

Permission tetap ditentukan oleh authorization system.

---

# 5\. User Management

## 5.1 Mengelola Akun

User Management digunakan untuk mengelola akun CMS.

Fitur ini hanya tersedia bagi pengguna yang memiliki permission.

## 5.2 Membuat Akun

### Langkah Membuat Akun

1. Buka User Management.

2. Pilih Create User atau Invite User.

3. Masukkan informasi pengguna.

4. Tentukan role.

5. Periksa informasi.

6. Simpan atau kirim invitation.

Akun dibuat melalui administrator dan tidak tersedia melalui public registration.

## 5.3 Mengelola Role

Administrator dapat mengelola role dan permission sesuai kewenangannya.

Pengelolaan dapat mencakup:

* Membuat role.

* Mengubah role.

* Mengatur permission.

* Mengelola assignment role.

* Menonaktifkan role sesuai aturan.

Role Super Admin memiliki perlindungan khusus.

## 5.4 Account Status

Administrator dapat melihat status akun sesuai fitur yang tersedia.

Status dapat digunakan untuk mengetahui kondisi akun, seperti:

* Aktif.

* Belum diaktivasi.

* Nonaktif.

---

# 6\. Member Management

## 6.1 Member Overview

Member Management digunakan untuk mengelola data anggota jemaat.

Data anggota mencakup informasi yang diperlukan untuk administrasi dan pelayanan gereja.

## 6.2 Melihat Data Anggota

### Langkah

1. Buka menu Member Management.

2. Buka daftar anggota.

3. Cari anggota menggunakan fitur pencarian.

4. Gunakan filter apabila tersedia.

5. Buka detail anggota.

Pengguna hanya dapat melihat informasi sesuai permission.

## 6.3 Menambahkan Anggota

### Langkah

1. Buka Member Management.

2. Pilih Add Member.

3. Isi data anggota.

4. Isi informasi keluarga apabila tersedia.

5. Isi kategori anggota.

6. Isi informasi kontak.

7. Upload foto sesuai ketentuan.

8. Periksa informasi.

9. Simpan data.

Data anggota baru harus diperiksa untuk menghindari duplikasi.

## 6.4 Duplicate Warning

Sistem dapat menampilkan peringatan apabila terdapat data yang berpotensi duplikat.

Administrator harus memeriksa informasi yang ditampilkan sebelum melanjutkan.

Peringatan duplikasi tidak selalu berarti data benar-benar merupakan anggota yang sama.

## 6.5 Mengubah Data Anggota

### Langkah

1. Buka daftar anggota.

2. Cari anggota.

3. Buka detail anggota.

4. Pilih Edit.

5. Perbarui informasi.

6. Periksa perubahan.

7. Simpan.

Pengubahan data harus dilakukan sesuai kewenangan.

## 6.6 Member Status

Status anggota dapat mencakup:

* Active.

* Transferred.

* Deceased.

* Inactive.

Perubahan status harus mengikuti prosedur administrasi gereja.

## 6.7 Member Transfer

Transfer anggota dilakukan melalui proses yang telah ditentukan.

Transfer tidak menghapus identitas anggota dari sistem.

Data historis tetap dipertahankan sesuai kebijakan pengelolaan data.

## 6.8 Member Data Export

Pengguna yang memiliki permission dapat melakukan export data anggota.

Data yang diekspor harus mengikuti batasan permission.

NIK tidak disertakan secara default pada export umum.

---

# 7\. Family Management

## 7.1 Family Overview

Family Management digunakan untuk mengelola data keluarga anggota.

Data keluarga dapat mencakup:

* Family ID.

* Family Head.

* Family Members.

* Family Address.

* Relationship.

## 7.2 Membuat Keluarga

### Langkah

1. Buka Family Management.

2. Pilih Add Family.

3. Masukkan informasi keluarga.

4. Tentukan kepala keluarga.

5. Tambahkan anggota keluarga.

6. Periksa informasi.

7. Simpan.

## 7.3 Mengelola Anggota Keluarga

Administrator dapat:

* Menambahkan anggota.

* Mengubah hubungan keluarga.

* Mengubah kepala keluarga sesuai aturan.

* Mengelola alamat.

* Memperbarui informasi keluarga.

Anggota dapat memiliki data keluarga atau tetap terdaftar tanpa hubungan keluarga.

---

# 8\. Organization Management

## 8.1 Organization Overview

Organization Management digunakan untuk mengelola struktur organisasi gereja.

Struktur dapat mencakup:

* Pendeta.

* Majelis.

* Ketua.

* Wakil.

* Sekretaris.

* Bendahara.

* Anggota Majelis.

* Diaken.

* Pelayan Duka.

* Komisi.

## 8.2 Mengelola Periode

Periode organisasi dapat dikelola secara dinamis.

### Langkah

1. Buka Organization Management.

2. Pilih periode.

3. Tambahkan periode apabila diperlukan.

4. Isi informasi periode.

5. Masukkan posisi.

6. Assign anggota.

7. Periksa struktur.

8. Simpan.

## 8.3 Assign Position

### Langkah

1. Pilih periode aktif.

2. Pilih posisi.

3. Pilih anggota.

4. Tentukan assignment.

5. Simpan.

Assignment harus mengikuti aturan organisasi yang telah ditetapkan.

## 8.4 Historical Organization

Struktur periode sebelumnya dapat dipertahankan sebagai data historis.

Struktur historis tidak ditampilkan pada website publik apabila tidak termasuk struktur aktif.

---

# 9\. Ministry Management

## 9.1 Ministry Overview

Ministry Management digunakan untuk mengelola komisi dan pelayanan gereja.

## 9.2 Membuat Ministry

### Langkah

1. Buka Ministry Management.

2. Pilih Add Ministry.

3. Tentukan kategori pelayanan.

4. Isi nama.

5. Isi deskripsi.

6. Tentukan periode apabila diperlukan.

7. Simpan.

## 9.3 Mengelola Anggota Pelayanan

### Langkah

1. Buka ministry.

2. Pilih periode.

3. Tambahkan anggota.

4. Assign posisi apabila diperlukan.

5. Simpan.

Anggota pelayanan dapat terdaftar tanpa memiliki posisi struktural.

## 9.4 Mengelola Periode Pelayanan

Periode pelayanan dapat dibuat sesuai kebutuhan organisasi.

Periode pelayanan tidak harus sama dengan periode organisasi utama.

---

# 10\. Worship Management

## 10.1 Worship Overview

Worship Management digunakan untuk mengelola jadwal ibadah.

## 10.2 Membuat Jadwal Ibadah

### Langkah

1. Buka Worship Management.

2. Pilih Add Schedule.

3. Pilih kategori ibadah.

4. Isi tanggal.

5. Isi waktu.

6. Isi lokasi.

7. Isi tema apabila tersedia.

8. Tentukan pelayan.

9. Periksa informasi.

10. Simpan.

## 10.3 Mengelola Pelayan

Pelayan ibadah dapat berupa anggota gereja atau pihak eksternal sesuai kebutuhan.

Data pelayan harus dimasukkan sesuai sumber identitas yang tersedia.

## 10.4 Mengubah Jadwal

### Langkah

1. Buka jadwal ibadah.

2. Pilih jadwal.

3. Pilih Edit.

4. Perbarui informasi.

5. Simpan.

Perubahan jadwal dapat menghasilkan revisi jadwal.

## 10.5 Attendance Summary

Attendance Summary digunakan untuk mencatat jumlah kehadiran ibadah.

### Langkah

1. Buka Worship Management.

2. Pilih jadwal ibadah.

3. Buka Attendance.

4. Isi jumlah kehadiran.

5. Isi kategori yang tersedia.

6. Periksa jumlah.

7. Simpan.

Attendance dicatat dalam bentuk agregat sesuai ketentuan sistem.

---

# 11\. Event Management

## 11.1 Event Overview

Event Management digunakan untuk mengelola kegiatan gereja di luar pengelolaan jadwal ibadah yang ditangani melalui modul Worship.

## 11.2 Membuat Event

### Langkah

1. Buka Event Management.

2. Pilih Create Event.

3. Isi nama event.

4. Isi deskripsi.

5. Isi tanggal.

6. Isi lokasi.

7. Tentukan status.

8. Tentukan registration period apabila diperlukan.

9. Tentukan quota apabila diperlukan.

10. Simpan.

## 11.3 Registration

Event dapat menyediakan pendaftaran peserta.

### Langkah Pendaftaran

1. Buka halaman event.

2. Periksa informasi.

3. Isi data peserta.

4. Kirim pendaftaran.

Peserta dapat berupa anggota atau peserta eksternal.

## 11.4 Participant Management

Administrator dapat melihat dan mengelola peserta sesuai permission.

Status peserta dapat mencakup:

* Registered.

* Confirmed.

* Cancelled.

* Attended.

* No Show.

## 11.5 Event Update

Event dapat diperbarui sesuai kebutuhan.

Perubahan informasi event dapat memicu notification kepada pengguna CMS sesuai konfigurasi sistem.

---

# 12\. Church Administration

## 12.1 Administration Overview

Modul Administrasi Gereja digunakan untuk mengelola administrasi resmi gereja.

Jenis administrasi dapat mencakup:

* Baptis.

* Sidi.

* Pernikahan.

* Kematian.

* Surat.

* Administrasi lainnya.

## 12.2 Membuat Record

### Langkah

1. Buka Church Administration.

2. Pilih jenis administrasi.

3. Pilih Create Record.

4. Isi informasi.

5. Tambahkan peserta apabila diperlukan.

6. Upload dokumen pendukung.

7. Periksa informasi.

8. Simpan.

## 12.3 Administration Workflow

Workflow administrasi dapat mencakup:

1. Input.

2. Pemeriksaan requirements.

3. Verification.

4. Approval.

5. Issue.

6. Archive.

Tahapan yang tersedia bergantung pada jenis administrasi.

## 12.4 Upload Document

Dokumen pendukung dapat diunggah sesuai requirement.

Pengguna harus memastikan file yang diunggah benar dan sesuai dengan administrasi yang sedang dikelola.

## 12.5 Historical Records

Record historis dapat dimasukkan ke sistem.

Record historis dapat ditandai sebagai data historis sesuai kebutuhan.

---

# 13\. Finance Management

## 13.1 Finance Overview

Finance Management digunakan untuk mengelola transaksi keuangan gereja dan komisi.

Pengelolaan keuangan menggunakan mekanisme verification dan approval sesuai permission.

## 13.2 Membuat Transaction

### Langkah

1. Buka Finance Management.

2. Pilih akun atau komisi.

3. Pilih Create Transaction.

4. Tentukan jenis transaksi.

5. Isi tanggal.

6. Isi kategori.

7. Isi deskripsi.

8. Isi nominal.

9. Upload bukti transaksi apabila diperlukan.

10. Periksa informasi.

11. Simpan atau submit.

## 13.3 Transaction Verification

Transaksi yang disubmit akan masuk ke proses verification.

### Langkah Verifikasi

1. Buka Finance Management.

2. Buka transaksi pending verification.

3. Periksa informasi.

4. Periksa bukti transaksi.

5. Verifikasi data.

6. Approve atau reject sesuai permission.

## 13.4 Revision Required

Transaksi dapat dikembalikan untuk revisi.

Pengguna harus:

1. Membuka transaksi.

2. Membaca catatan revisi.

3. Memperbaiki informasi.

4. Submit kembali.

## 13.5 Approved Transaction

Transaksi yang telah disetujui tidak dapat diubah secara langsung.

Koreksi dilakukan melalui mekanisme adjustment atau reversal sesuai aturan sistem.

## 13.6 Financial Reports

Pengguna dapat melihat laporan sesuai permission.

Laporan dapat mencakup:

* Laporan komisi.

* Laporan Bendahara Umum.

* Laporan konsolidasi.

* Laporan kategori.

* Laporan transaksi.

## 13.7 Financial Export

Pengguna yang memiliki permission dapat melakukan export laporan.

Laporan hanya mencakup transaksi yang memenuhi ketentuan status dan posting yang berlaku.

## 13.8 Import Transaction

Apabila import tersedia:

1. Download template.

2. Isi data.

3. Upload file.

4. Periksa preview.

5. Periksa validation result.

6. Perbaiki error.

7. Confirm import.

Import tidak boleh langsung dilakukan tanpa memeriksa hasil preview.

---

# 14\. Content Management

## 14.1 Content Overview

Content Management digunakan untuk mengelola informasi publik gereja.

Content dapat mencakup:

* News.

* Devotional.

* Announcement.

* Page.

* Banner.

## 14.2 Membuat Content

### Langkah

1. Buka Content Management.

2. Pilih Create Content.

3. Pilih content type.

4. Isi title.

5. Isi content.

6. Tambahkan category atau tag.

7. Upload featured image apabila diperlukan.

8. Isi SEO information apabila tersedia.

9. Tentukan status.

10. Simpan.

## 14.3 Content Status

Content dapat memiliki status:

* Draft.

* Published.

* Scheduled.

* Archived.

## 14.4 Publish Content

### Langkah

1. Buka content.

2. Periksa informasi.

3. Periksa media.

4. Periksa SEO.

5. Pilih Publish.

Content dapat dipublikasikan secara langsung sesuai permission.

## 14.5 Scheduled Content

Apabila scheduling tersedia:

1. Buka content.

2. Pilih Schedule.

3. Tentukan tanggal dan waktu.

4. Simpan.

Content akan dipublikasikan sesuai konfigurasi scheduling.

## 14.6 Content Revision

Revision digunakan untuk menyimpan riwayat perubahan content.

Pengguna dapat melihat revisi sesuai fitur yang tersedia.

---

# 15\. Gallery Management

## 15.1 Gallery Overview

Gallery Management digunakan untuk mengelola dokumentasi foto kegiatan gereja.

## 15.2 Upload Photo

### Langkah

1. Buka Gallery Management.

2. Pilih Add Documentation.

3. Upload foto.

4. Isi title.

5. Isi description.

6. Isi documentation date.

7. Periksa foto.

8. Simpan.

## 15.3 Photo Requirements

Foto harus memenuhi ketentuan upload yang ditetapkan sistem.

Ketentuan dasar:

* Format JPG, JPEG, PNG, atau WebP.

* Maksimal ukuran file 5 MB.

* Rasio landscape 16:9.

* Foto harus memiliki hak dan izin publikasi yang sesuai.

Foto dengan rasio yang tidak sesuai dapat ditolak oleh sistem.

## 15.4 Gallery Search

Pengguna dapat mencari dokumentasi berdasarkan title atau description.

## 15.5 Gallery Filter

Gallery dapat difilter berdasarkan tanggal dokumentasi.

## 15.6 Gallery Ordering

Gallery ditampilkan berdasarkan documentation date.

Pengguna dapat mengatur dokumentasi berdasarkan urutan yang tersedia.

---

# 16\. Website Management

## 16.1 Website Configuration

Website Management digunakan untuk mengelola konfigurasi website publik.

## 16.2 Navigation Management

Administrator dapat mengelola navigasi.

Pengelolaan dapat mencakup:

* Menu.

* Label.

* Link internal.

* Link eksternal.

* Urutan menu.

* Status menu.

## 16.3 Announcement Bar

Administrator dapat mengelola announcement bar.

Announcement bar dapat:

* Dibuat.

* Diperbarui.

* Diaktifkan.

* Dinonaktifkan.

* Diatur berdasarkan prioritas atau konfigurasi.

## 16.4 Seasonal Theme

Seasonal theme dapat digunakan untuk menyesuaikan tampilan website berdasarkan momen tertentu.

Pengaturan dapat dilakukan berdasarkan:

* Manual activation.

* Date configuration.

## 16.5 Footer Management

Administrator dapat mengelola informasi footer.

Informasi dapat mencakup:

* Kontak.

* Social media.

* Informasi gereja.

* Link.

---

# 17\. Document Management

## 17.1 Document Overview

Document Management digunakan untuk mengelola dokumen gereja.

Dokumen dapat berupa:

* Dokumen resmi.

* Surat.

* Dokumen administrasi.

* Dokumen organisasi.

* Dokumen lainnya.

## 17.2 Upload Document

### Langkah

1. Buka Document Management.

2. Pilih Add Document.

3. Isi informasi dokumen.

4. Upload file.

5. Tentukan visibility.

6. Tentukan download permission.

7. Periksa informasi.

8. Simpan.

## 17.3 Document Visibility

Dokumen dapat memiliki visibility:

* Public.

* Private.

Dokumen private hanya dapat diakses sesuai permission.

## 17.4 Document Revision

Dokumen yang diperbarui dapat memiliki revision.

Revision mempertahankan riwayat dokumen sesuai implementasi.

## 17.5 Document Number

Nomor dokumen mengikuti konfigurasi numbering system.

Nomor dokumen yang telah diterbitkan tidak boleh digunakan kembali.

---

# 18\. Notification Management

## 18.1 Notification Overview

Notification digunakan untuk menyampaikan informasi kepada pengguna CMS.

Notification dapat dikirim melalui:

* In-App.

* Email.

## 18.2 Notification Center

Pengguna dapat membuka Notification Center untuk melihat notification.

Notification dapat mencakup:

* Event update.

* System notification.

* Operational notification.

* Account notification.

## 18.3 Mark as Read

### Langkah

1. Buka Notification Center.

2. Pilih notification.

3. Baca informasi.

4. Tandai sebagai read apabila diperlukan.

## 18.4 Notification Preferences

Pengguna dapat mengatur notification preferences sesuai fitur yang tersedia.

Notification mandatory tidak dapat dinonaktifkan apabila diwajibkan oleh sistem.

## 18.5 Notification Template

Administrator yang memiliki permission dapat mengelola notification template.

Pengelolaan dapat mencakup:

* Template.

* Content.

* Preview.

* Test notification.

* Revision.

---

# 19\. Reporting

## 19.1 Reporting Overview

Reporting digunakan untuk menghasilkan laporan berdasarkan data sistem.

Laporan dapat mencakup:

* Member.

* Family.

* Ministry.

* Worship.

* Event.

* Administration.

* Finance.

* Content.

* CMS Users.

## 19.2 Generate Report

### Langkah

1. Buka Reporting.

2. Pilih jenis laporan.

3. Tentukan filter.

4. Periksa parameter.

5. Generate report.

6. Periksa hasil.

## 19.3 Export Report

Report dapat diekspor sesuai format yang tersedia.

Format dapat mencakup:

* PDF.

* XLSX.

* CSV.

Export harus mengikuti permission.

## 19.4 Scheduled Report

Scheduled report dapat dibuat berdasarkan konfigurasi sistem.

Report yang dijadwalkan disimpan dalam CMS sesuai implementasi.

---

# 20\. Audit Log

## 20.1 Audit Log Overview

Audit Log digunakan untuk menelusuri aktivitas sistem.

Audit Log dapat mencatat:

* Login.

* Logout.

* Authentication failure.

* Data changes.

* Administrative actions.

* Export.

* Sensitive operation.

## 20.2 Viewing Audit Log

### Langkah

1. Buka Audit Log.

2. Tentukan filter.

3. Cari aktivitas.

4. Buka detail apabila tersedia.

Informasi sensitif dapat dibatasi sesuai permission.

## 20.3 Audit Log Export

Pengguna yang memiliki permission dapat melakukan export Audit Log.

Export harus mengikuti aturan access control.

Aktivitas export dapat dicatat oleh sistem.

---

# 21\. System Monitoring

## 21.1 System Error Log

System Error Log digunakan untuk memantau error aplikasi Production.

Fitur dapat mencakup:

* Error list.

* Error detail.

* Filter.

* Statistics.

* Error grouping.

* Export.

## 21.2 Viewing Error Log

### Langkah

1. Buka System Monitoring.

2. Buka System Error Log.

3. Gunakan filter.

4. Periksa error.

5. Buka detail sesuai permission.

## 21.3 Error Log Access

Stack trace dan informasi teknis sensitif hanya dapat diakses oleh pengguna yang memiliki permission.

---

# 22\. Backup Management

## 22.1 Backup Overview

Backup Management digunakan untuk mengelola backup database Production.

Backup database dilakukan secara manual oleh Super Admin.

## 22.2 Create Backup

### Langkah

1. Buka Backup Management.

2. Periksa informasi backup.

3. Pilih Create Backup.

4. Konfirmasi tindakan.

5. Tunggu proses.

6. Periksa status backup.

## 22.3 Download Backup

Download backup hanya dapat dilakukan oleh pengguna yang memiliki permission.

Backup harus disimpan pada lokasi yang aman.

## 22.4 Restore Backup

Restore merupakan tindakan berisiko tinggi.

### Prosedur Umum

1. Tentukan backup yang akan digunakan.

2. Verifikasi backup.

3. Evaluasi dampak restore.

4. Pastikan approval.

5. Aktifkan maintenance procedure apabila diperlukan.

6. Jalankan restore.

7. Verifikasi integritas data.

8. Jalankan smoke testing.

9. Dokumentasikan tindakan.

Restore tidak boleh dilakukan tanpa prosedur dan verifikasi.

---

# 23\. Account & Session Security

Pengguna harus:

* Menggunakan password yang aman.

* Tidak membagikan password.

* Tidak menggunakan akun orang lain.

* Logout setelah penggunaan perangkat bersama.

* Melaporkan aktivitas mencurigakan.

* Tidak membagikan link reset password.

* Menggunakan akun sesuai role.

Session dapat berakhir secara otomatis setelah periode inactivity sesuai konfigurasi sistem.

---

# 24\. User Support & Troubleshooting

## 24.1 Tidak Dapat Login

Periksa:

* Username atau email.

* Password.

* Status akun.

* Status aktivasi.

* Email reset password.

Jika tetap gagal, hubungi administrator.

## 24.2 Tidak Dapat Mengakses Menu

Kemungkinan pengguna tidak memiliki permission.

Pengguna harus menghubungi administrator untuk pemeriksaan role dan permission.

## 24.3 Data Tidak Tersimpan

Periksa:

* Required fields.

* Validation message.

* File upload.

* Connection status.

* Informasi error.

Jika masalah berlanjut, laporkan kepada administrator.

## 24.4 Upload File Gagal

Periksa:

* Format file.

* Ukuran file.

* Rasio gambar apabila berlaku.

* Koneksi.

* Validation message.

## 24.5 Email Tidak Diterima

Periksa:

* Email address.

* Spam folder.

* Email delivery status apabila tersedia.

Jika email tetap tidak diterima, hubungi administrator.

## 24.6 Reporting Failure

Periksa:

* Filter.

* Parameter.

* Permission.

* Data availability.

Jika gagal, laporkan informasi error kepada administrator.

---

# 25\. User Responsibilities

Pengguna sistem bertanggung jawab untuk:

1. Menggunakan sistem sesuai role.

2. Menjaga credential.

3. Memastikan data yang dimasukkan benar.

4. Menghindari duplikasi data.

5. Tidak membagikan data sensitif.

6. Menggunakan fitur sesuai kebutuhan.

7. Melaporkan masalah.

8. Mengikuti prosedur operasional gereja.

9. Menggunakan dokumen dan export secara bertanggung jawab.

10. Menjaga keamanan perangkat yang digunakan.

---

# 26\. Penutup

User Guide ini menjadi panduan penggunaan GKJW Jemaat Mulyorejo Website & Church Management System bagi pengguna website publik dan CMS.

Panduan ini dapat diperbarui berdasarkan perubahan fitur, workflow, permission, dan kebutuhan operasional gereja.

Pengguna disarankan mengikuti panduan dan prosedur yang berlaku agar penggunaan sistem berjalan secara efektif, aman, dan konsisten.