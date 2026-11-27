# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## Website & Church Management System

### GKJW Jemaat Mulyorejo

**Document Version:** 0.1  
**Document Status:** Draft  
**Document Owner:** Project Team  
**Product:** Website & Church Management System  
**Organization:** GKJW Jemaat Mulyorejo

---

# 1\. Introduction

## 1.1 Purpose

Dokumen Product Requirements Document (PRD) ini disusun untuk mendefinisikan tujuan produk, kebutuhan pengguna, ruang lingkup, fitur, batasan, dan kriteria keberhasilan pengembangan Website & Church Management System GKJW Jemaat Mulyorejo.

Dokumen ini menjadi acuan utama dalam proses perencanaan, analisis, desain, pengembangan, pengujian, serta evaluasi sistem.

## 1.2 Product Background

Pengelolaan administrasi gereja, data jemaat, kegiatan pelayanan, keuangan, dokumentasi, serta penyampaian informasi membutuhkan koordinasi antarbidang dan pengelolaan data yang terstruktur.

Proses pengelolaan yang belum terintegrasi berpotensi menimbulkan kesulitan dalam pengarsipan, pencarian data, penyusunan laporan, koordinasi pelayanan, serta penyampaian informasi kepada jemaat.

Website & Church Management System dikembangkan sebagai platform digital terintegrasi yang mendukung pengelolaan operasional gereja sekaligus menyediakan media informasi publik bagi jemaat dan masyarakat.

## 1.3 Product Vision

Membangun platform digital terintegrasi yang mendukung tata kelola administrasi, pelayanan, keuangan, dokumentasi, dan penyampaian informasi GKJW Jemaat Mulyorejo secara terstruktur, transparan, aman, dan efisien.

---

# 2\. Product Objectives

Tujuan pengembangan sistem:

1. Mengintegrasikan pengelolaan administrasi gereja ke dalam satu platform.

2. Mempermudah pengelolaan data jemaat dan keluarga.

3. Mendukung pengelolaan struktur organisasi, majelis, diaken, pelayan duka, serta komisi.

4. Mempermudah pengelolaan jadwal ibadah dan kegiatan gereja.

5. Mendukung pencatatan, verifikasi, serta pelaporan keuangan gereja.

6. Mendukung pengelolaan administrasi gerejawi dan dokumentasi.

7. Menyediakan website publik sebagai media informasi gereja.

8. Meningkatkan keamanan, keterlacakan, serta integritas data.

9. Mendukung pengambilan keputusan melalui dashboard dan laporan.

---

# 3\. Stakeholders

## 3.1 Internal Stakeholders

| Stakeholder | Responsibility |
| :---- | :---- |
| Super Admin | Pengelolaan teknis dan sistem |
| Admin Gereja | Pengelolaan operasional sistem dan administrasi |
| Pendeta | Informasi pelayanan dan kebutuhan pastoral |
| Ketua Majelis | Pengawasan dan koordinasi organisasi |
| Wakil Ketua Majelis | Koordinasi organisasi |
| Sekretaris | Pengelolaan data dan administrasi |
| Bendahara Umum | Pengelolaan dan konsolidasi keuangan |
| Bendahara Komisi | Pengelolaan keuangan komisi |
| Diaken | Aktivitas pelayanan diakonia |
| Pelayan Duka | Pengelolaan koordinasi pelayanan duka |
| Pengelola Konten | Pengelolaan informasi publik |
| Anggota Majelis | Aktivitas organisasi dan pelayanan |
| Jemaat | Pengguna website publik |

## 3.2 External Stakeholders

* Masyarakat umum.

* Pengunjung website.

* Peserta kegiatan gereja yang bukan anggota jemaat.

* Pihak eksternal yang terlibat dalam kegiatan gereja.

---

# 4\. Target Users

Sistem memiliki dua kelompok pengguna utama.

## 4.1 Public Users

Pengguna publik dapat mengakses website tanpa harus memiliki akun.

Mereka dapat:

* Melihat profil gereja.

* Melihat struktur organisasi gereja.

* Melihat jadwal ibadah.

* Melihat informasi kegiatan.

* Membaca berita dan pengumuman.

* Melihat dokumentasi kegiatan.

* Membaca FAQ.

* Melihat informasi kontak dan lokasi.

* Mengirim pesan melalui formulir kontak.

* Mendaftar kegiatan tertentu apabila pendaftaran tersedia.

## 4.2 CMS Users

Pengguna CMS merupakan pengguna yang memiliki akun dan hak akses tertentu.

CMS Users terdiri atas:

* Super Admin.

* Admin Gereja.

* Pendeta.

* Majelis.

* Diaken.

* Pelayan Duka.

* Sekretaris.

* Bendahara Umum.

* Bendahara Komisi.

* Pengelola Konten.

Satu pengguna dapat memiliki lebih dari satu role.

---

# 5\. Product Scope

## 5.1 In Scope

Sistem mencakup:

1. Public Website.

2. CMS Dashboard.

3. Authentication & Authorization.

4. User Management.

5. Role & Permission Management.

6. Member Management.

7. Family Management.

8. Church Organization Management.

9. Ministry Management.

10. Worship Schedule Management.

11. Event Management.

12. Church Administration Management.

13. Finance Management.

14. Content Management.

15. Gallery Management.

16. Website Configuration.

17. Notification Management.

18. Document Management.

19. FAQ Management.

20. Contact Management.

21. Reporting.

22. Audit Log.

23. System Error Monitoring.

24. Backup & Restore Management.

## 5.2 Out of Scope

Pada tahap MVP, sistem tidak mencakup:

1. Mobile application native Android/iOS.

2. Integrasi WhatsApp otomatis.

3. Online payment gateway.

4. Automatic document generation dengan tanda tangan digital.

5. Automatic member registration dari website publik.

6. Automatic approval seluruh administrasi.

7. Video management pada gallery.

8. Album-based gallery.

9. Advanced AI analytics.

10. Automatic financial integration dengan bank.

11. Automatic synchronization dengan sistem eksternal gereja.

12. Automated disaster recovery tanpa intervensi administrator.

Fitur di luar cakupan dapat dipertimbangkan melalui Change Request.

---

# 6\. Product Modules

## 6.1 Public Website

Website publik menjadi media informasi GKJW Jemaat Mulyorejo.

### Pages

* Home.

* Profil Gereja.

* Sejarah Gereja.

* Visi dan Misi.

* Struktur Organisasi.

* Pelayanan.

* Jadwal Ibadah.

* Berita.

* Pengumuman.

* Renungan.

* Agenda.

* Gallery.

* FAQ.

* Kontak.

* Lokasi Gereja.

### Homepage Sections

1. Announcement Bar.

2. Navbar.

3. Hero Section.

4. Welcome Section.

5. About Us.

6. Worship Schedule.

7. Our Ministries.

8. Latest News.

9. Upcoming Events.

10. Daily Reflection.

11. Gallery.

12. Location & Contact.

13. FAQ.

14. CTA.

15. Footer.

---

## 6.2 Authentication & Authorization

Sistem menyediakan autentikasi untuk CMS users.

### Requirements

* Tidak tersedia registrasi akun publik.

* Akun dibuat melalui Super Admin atau Admin Gereja.

* Username dibuat berdasarkan dua kata pertama nama pengguna.

* Username dapat menggunakan suffix apabila terjadi duplikasi.

* Pengguna menerima email aktivasi.

* Pengguna menetapkan password sendiri.

* Login dapat menggunakan username atau email.

* Password reset menggunakan email.

* Sistem membatasi percobaan login.

* Sistem memiliki session management.

* Session idle timeout default 30 menit.

* Pengguna dapat melihat riwayat login dan perangkat.

* Pengguna dapat memiliki multiple roles.

* Hak akses bersifat action-based.

---

## 6.3 User Management

Super Admin dan Admin Gereja dapat:

* Membuat akun.

* Mengirim invitation.

* Mengubah data pengguna.

* Mengaktifkan dan menonaktifkan akun.

* Mengelola role.

* Melihat status akun.

* Melihat riwayat login.

* Mengatur akses pengguna.

Sistem tidak menyediakan penghapusan permanen terhadap akun yang memiliki keterkaitan dengan data historis.

---

## 6.4 Member Management

Modul member digunakan untuk mengelola data anggota jemaat resmi.

### Member Data

* Member ID.

* Nama lengkap.

* Jenis kelamin.

* Tempat lahir.

* Tanggal lahir.

* Foto.

* Kategori keanggotaan.

* Status keanggotaan.

* Alamat.

* Kontak.

* Informasi keluarga.

* Informasi perpindahan jemaat.

* Informasi historis.

### Member Categories

Kategori anggota dapat mencakup:

* Baptis.

* Sidi.

* Belum Sidi.

* Kategori lainnya yang dikonfigurasi.

### Member Status

* Active.

* Transferred.

* Deceased.

* Inactive.

### Requirements

* Sekretaris mengelola data anggota.

* Sistem mendukung duplicate detection.

* Sistem tidak menghapus data anggota secara permanen.

* Data anggota memiliki histori perubahan status.

* NIK bersifat opsional dan dibatasi aksesnya.

* Data anggota dapat diekspor sesuai hak akses.

* Data anggota dapat memiliki hubungan keluarga.

---

## 6.5 Family Management

Modul keluarga digunakan untuk mengelompokkan anggota jemaat berdasarkan hubungan keluarga.

### Requirements

* Keluarga memiliki Family ID.

* Anggota memiliki Member ID.

* Keluarga memiliki kepala keluarga.

* Satu anggota dapat berada dalam satu keluarga aktif.

* Anggota dapat tidak memiliki keluarga.

* Alamat keluarga dapat digunakan bersama.

* Anggota dapat memiliki alamat khusus.

* Perubahan hubungan keluarga dapat memiliki histori.

* Pengelolaan keluarga dilakukan oleh Sekretaris.

---

## 6.6 Organization Management

Modul ini mengelola struktur organisasi gereja.

### Organizational Structure

* Pendeta.

* Majelis.

* Ketua Majelis.

* Wakil Ketua Majelis.

* Sekretaris.

* Bendahara.

* Anggota Majelis.

* Diaken.

* Pelayan Duka.

* Komisi.

### Requirements

* Struktur organisasi memiliki periode.

* Periode ditentukan berdasarkan dokumen resmi.

* Struktur organisasi dapat berubah sesuai periode.

* Struktur organisasi saat ini dapat ditampilkan pada website publik.

* Struktur organisasi historis tetap tersedia dalam CMS.

* Seseorang maksimal memiliki satu posisi struktural aktif secara global.

* Anggota dapat bergabung dengan beberapa komisi.

* Anggota komisi tidak wajib memiliki posisi struktural.

* Pendeta memiliki pengelolaan penugasan tersendiri.

---

## 6.7 Ministry Management

Modul pelayanan digunakan untuk mengelola komisi dan kelompok pelayanan.

### Requirements

* Kategori pelayanan dapat dikonfigurasi.

* Pelayanan dapat dibuat dan diubah.

* Posisi pelayanan bersifat dinamis.

* Periode pelayanan dapat ditentukan.

* Anggota dapat bergabung dalam beberapa pelayanan.

* Anggota dapat tidak memiliki posisi.

* Posisi struktural tidak boleh bertentangan dengan aturan organisasi.

* Histori pelayanan dipertahankan.

---

## 6.8 Worship Schedule Management

Modul ini digunakan untuk mengelola jadwal ibadah.

### Requirements

* Jadwal ibadah dapat dibuat.

* Jadwal dapat memiliki kategori.

* Jadwal dapat memiliki lokasi.

* Jadwal dapat memiliki tema.

* Jadwal dapat memiliki pembicara.

* Jadwal dapat memiliki petugas.

* Jadwal dapat direvisi.

* Petugas dapat berasal dari anggota jemaat atau pihak eksternal.

* Satu anggota maksimal memiliki satu tugas pada satu jadwal.

* Kehadiran dicatat dalam bentuk rekap.

* Kehadiran tamu tidak memerlukan pendataan identitas.

### Attendance Summary

Rekap kehadiran dapat mencakup:

* Total anggota.

* Total tamu.

* Kategori usia.

* Jenis kelamin.

* Kategori ibadah.

---

## 6.9 Event Management

Modul event digunakan untuk mengelola kegiatan gereja.

### Requirements

* Event dapat dibuat.

* Event memiliki kategori.

* Event memiliki deskripsi.

* Event memiliki tanggal.

* Event dapat memiliki jadwal.

* Event dapat memiliki lokasi.

* Event dapat memiliki kuota.

* Event dapat memiliki registration period.

* Event dapat memiliki participants.

* Peserta dapat berupa anggota atau eksternal.

* Event dapat memiliki status.

* Event dapat dibatalkan.

* Perubahan event dapat tercatat.

* Event dapat memiliki beberapa jadwal.

### Participant Status

* REGISTERED.

* CONFIRMED.

* CANCELLED.

* ATTENDED.

* NO\_SHOW.

---

## 6.10 Church Administration Management

Modul administrasi gereja digunakan untuk mengelola administrasi dan dokumentasi kegiatan gerejawi.

### Administration Types

* Baptis.

* Sidi.

* Pernikahan.

* Kematian.

* Surat.

* Jenis administrasi lainnya.

### Requirements

* Jenis administrasi bersifat dinamis.

* Persyaratan dapat dikonfigurasi.

* Administrasi dapat memiliki beberapa peserta.

* Dokumen dapat diunggah.

* Administrasi memiliki histori status.

* Administrasi historis dapat dicatat.

* Administrasi dapat memiliki tanggal kejadian dan tanggal pencatatan.

* Dokumen resmi dapat diunggah.

* Nomor dokumen memiliki aturan.

* Nomor dokumen tidak boleh digunakan ulang.

* Data kematian anggota memiliki mekanisme konfirmasi Pelayan Duka.

---

## 6.11 Finance Management

Modul keuangan mendukung pengelolaan keuangan komisi dan gereja secara terintegrasi.

### Requirements

* Setiap komisi memiliki akun kas.

* Bendahara Komisi mengelola transaksi komisi.

* Bendahara Umum mengelola konsolidasi.

* Transaksi membutuhkan verifikasi.

* Transaksi memiliki status.

* Transaksi yang telah disetujui tidak dapat diubah langsung.

* Koreksi dilakukan melalui reversal atau adjustment.

* Transfer antarkas tidak dihitung sebagai pendapatan atau pengeluaran konsolidasi.

* Sistem mendukung Chart of Accounts.

* Sistem mendukung jurnal.

* Sistem mendukung jurnal berpasangan.

* Sistem mendukung laporan.

* Sistem mendukung import spreadsheet.

* Opening balance dapat dicatat.

* Laporan konsolidasi menggunakan transaksi yang telah disetujui dan diposting.

---

## 6.12 Content Management

Modul Content Management digunakan untuk mengelola informasi website.

### Content Types

* News.

* Announcement.

* Devotional.

* Page.

* Banner.

### Requirements

* Content dapat dibuat.

* Content dapat diedit.

* Content dapat dipublikasikan.

* Content dapat dijadwalkan.

* Content dapat diarsipkan.

* Content memiliki revision history.

* Content dapat memiliki kategori.

* Content dapat memiliki tags.

* Content dapat memiliki SEO metadata.

* Content dapat memiliki featured image.

* Content dapat memiliki media tambahan.

* Content dapat dihubungkan dengan event.

---

## 6.13 Gallery Management

Modul gallery digunakan untuk dokumentasi kegiatan gereja.

### Requirements

* Gallery menggunakan struktur flat.

* Gallery tidak menggunakan album.

* Gallery hanya mendukung foto.

* Foto memiliki judul.

* Foto memiliki deskripsi.

* Foto memiliki tanggal dokumentasi.

* Foto memiliki metadata.

* Gallery dapat dicari.

* Gallery dapat difilter berdasarkan tanggal.

* Gallery dapat diurutkan.

* Gallery mendukung pagination.

* Gallery mendukung lightbox.

* Gallery mendukung sharing.

* Gallery mendukung SEO.

### Image Requirements

* Format JPG.

* Format JPEG.

* Format PNG.

* Format WebP.

* Maksimum 5 MB.

* Landscape 16:9.

* Upload dengan rasio yang tidak sesuai akan ditolak dengan pemberitahuan.

---

## 6.14 Website Configuration

Modul konfigurasi website digunakan untuk mengelola tampilan dan konfigurasi website publik.

### Requirements

* Navbar management.

* Footer management.

* Social media management.

* Announcement bar management.

* Seasonal theme management.

* Church profile configuration.

* Website settings.

* Internal navigation.

* External navigation.

* Navigation behavior.

* Tab configuration.

---

## 6.15 Notification Management

Sistem menyediakan notifikasi In-App dan Email.

### Requirements

* Notifikasi dapat dikirim otomatis.

* Notifikasi dapat dikirim manual.

* Notifikasi dapat dikirim berdasarkan role.

* Notifikasi dapat dikirim kepada pengguna tertentu.

* Notifikasi dapat dikirim kepada seluruh CMS users.

* Notifikasi memiliki template.

* Template dapat diedit.

* Template memiliki revision history.

* Notifikasi memiliki recipient snapshot.

* Notifikasi tersimpan dalam sistem.

* Notifikasi dapat ditandai sebagai read.

* Notifikasi tidak dapat dihapus oleh penerima.

* Notifikasi wajib tidak dapat dimatikan.

* Email menggunakan layanan Resend.

* WhatsApp tidak termasuk MVP.

---

## 6.16 Document Management

Modul dokumen digunakan untuk mengelola dokumen gereja.

### Requirements

* Dokumen dapat diunggah.

* Dokumen dapat memiliki kategori.

* Dokumen dapat memiliki nomor.

* Dokumen memiliki visibility.

* Dokumen memiliki download permission.

* Dokumen dapat memiliki versi.

* Dokumen memiliki histori.

* Dokumen dapat bersifat public atau private.

* Dokumen private hanya dapat diakses sesuai permission.

* Dokumen dapat diarsipkan.

* Dokumen resmi yang telah diterbitkan tidak dapat diubah secara langsung.

---

## 6.17 FAQ Management

### Requirements

* FAQ dapat dibuat.

* FAQ dapat memiliki kategori.

* FAQ dapat dipublikasikan.

* FAQ dapat diarsipkan.

* FAQ dapat memiliki revision history.

* FAQ dapat ditampilkan pada website publik.

* FAQ tidak menyediakan pencarian pada MVP.

* FAQ dapat dikelompokkan berdasarkan kategori.

* FAQ dapat memiliki curated homepage display.

---

## 6.18 Contact Management

### Requirements

Website publik menyediakan contact form dengan:

* Nama.

* Email.

* Subject.

* Message.

CMS menyediakan:

* Status contact message.

* Reply melalui email.

* Reply history.

* Delivery log.

* Spam management.

* Notification kepada pengguna yang memiliki permission.

### Contact Status

* Baru.

* Dalam Proses.

* Selesai.

* Spam.

### Protection

* Rate limit 3 submission per email per 10 menit.

* Rate limit berdasarkan IP.

* IP tidak ditampilkan pada halaman pesan.

* CAPTCHA tidak termasuk MVP.

---

## 6.19 Reporting

Sistem menyediakan laporan:

* Anggota.

* Keluarga.

* Organisasi.

* Pelayanan.

* Jadwal ibadah.

* Kehadiran.

* Kegiatan.

* Administrasi gereja.

* Keuangan.

* Konten.

* CMS users.

### Requirements

* Laporan dapat diekspor.

* Format PDF.

* Format XLSX.

* Format CSV.

* Laporan dapat memiliki filter.

* Laporan dapat dijadwalkan.

* Laporan terjadwal tersimpan dalam CMS.

* Data sensitif tidak disertakan apabila pengguna tidak memiliki permission.

---

## 6.20 Audit Log

Audit Log digunakan untuk mencatat aktivitas sistem.

### Requirements

* Login berhasil.

* Login gagal.

* Logout.

* Perubahan data.

* Perubahan permission.

* Perubahan role.

* Aktivitas keuangan.

* Aktivitas backup.

* Aktivitas restore.

* Aktivitas export.

* Aktivitas deployment.

* Aktivitas konfigurasi.

### Characteristics

* Append-only.

* Tidak dapat dimodifikasi melalui interface biasa.

* Tidak dapat dihapus oleh pengguna biasa.

* Memiliki detail akses terbatas.

* Mendukung export.

* Export dicatat dalam Audit Log.

---

## 6.21 System Error Monitoring

Sistem menyediakan monitoring error Production.

### Requirements

* Error log hanya berasal dari Production.

* Error log bersifat immutable.

* Error dapat dikelompokkan.

* Error dapat difilter.

* Error dapat dianalisis.

* Error dapat diekspor.

* Stack trace memiliki permission terbatas.

* Password, token, dan secret tidak boleh tercatat.

* Critical error notification belum menjadi bagian MVP.

---

## 6.22 Backup & Restore

### Requirements

* Backup database Production dilakukan secara manual oleh Super Admin.

* Backup harus terenkripsi.

* Backup memiliki histori.

* Backup dapat diunduh sesuai permission.

* Restore membutuhkan konfirmasi.

* Restore dilakukan dengan maintenance mode.

* Restore memiliki logging.

* Restore memiliki integrity validation.

* Backup media dan dokumen dilakukan otomatis secara mingguan.

* Kegagalan backup dapat menghasilkan notifikasi.

* Sistem memiliki retention safeguards.

---

# 7\. Product-Level Non-Functional Expectations

## 7.1 Security

Sistem harus:

* Menggunakan HTTPS.

* Mengimplementasikan authentication.

* Mengimplementasikan authorization.

* Menggunakan password hashing.

* Menggunakan session management.

* Melakukan rate limiting.

* Mengimplementasikan input validation.

* Membatasi akses data sensitif.

* Mengimplementasikan audit logging.

* Mengamankan file upload.

* Mengamankan API.

## 7.2 Privacy

Sistem harus:

* Membatasi akses data anggota.

* Membatasi akses NIK.

* Mengelola visibility data.

* Menjaga data anggota.

* Memperhatikan consent dokumentasi foto.

* Memperhatikan consent dokumentasi anak.

* Membatasi data yang disediakan kepada website publik.

## 7.3 Reliability

Sistem harus:

* Memiliki backup.

* Memiliki mekanisme restore.

* Memiliki validation.

* Memiliki logging.

* Memiliki monitoring.

* Memiliki mekanisme penanganan error.

## 7.4 Usability

Sistem harus:

* Responsif.

* Mudah dipahami.

* Memiliki navigasi konsisten.

* Memiliki feedback terhadap tindakan pengguna.

* Memiliki error message yang jelas.

* Memiliki role-based dashboard.

## 7.5 Maintainability

Sistem harus:

* Menggunakan modular architecture.

* Memiliki dokumentasi.

* Memiliki test suite.

* Menggunakan version control.

* Memiliki CI.

* Memiliki development dan staging environment.

---

# 8\. Product Constraints

## 8.1 Technology Constraints

Teknologi yang direncanakan:

* Next.js.

* React.

* TypeScript.

* Tailwind CSS.

* shadcn/ui.

* PostgreSQL.

* Neon.

* Prisma.

* Zod.

* Auth.js.

* Vercel.

* Cloudinary.

* Resend.

* Vitest.

* Playwright.

* GitHub.

Pemilihan teknologi dapat dievaluasi melalui technical validation sebelum implementation baseline.

## 8.2 Infrastructure Constraints

* Development, Staging, dan Production harus terpisah.

* Production menggunakan data asli.

* Development dan Staging menggunakan data dummy.

* Data Production tidak boleh disalin otomatis ke Development atau Staging.

* Secrets harus dikelola melalui environment variables.

* .env tidak boleh masuk repository.

---

# 9\. Project Governance

## 9.1 Change Management

Perubahan requirement harus melalui Change Request.

### Change Responsibility

| Change Type | Approval |
| :---- | :---- |
| Technical Change | Super Admin |
| Operational Change | Admin Gereja |
| Cross-functional Change | Super Admin dan Admin Gereja |

### Change Request Status

* Submitted.

* Under Review.

* Approved.

* Rejected.

* Deferred.

* Implemented.

## 9.2 Versioning

* Draft: 0.x.

* Initial baseline: 1.0.

* Minor changes: 1.x.

* Major changes: 2.x.

## 9.3 Documentation Management

Dokumentasi menggunakan pendekatan hybrid:

* Dokumentasi teknis: GitHub.

* Dokumentasi formal: Google Drive.

---

# 10\. Pilot & Release

## 10.1 Pilot

Pilot dilakukan dengan:

* 5–10 pengguna terpilih.

* Durasi 2–4 minggu.

* Staging environment.

* Dummy data.

Feedback dikumpulkan melalui Google Forms.

Feedback Categories:

* Bug/Error.

* Usability.

* Feature Request.

* Improvement.

## 10.2 Pilot Evaluation

Evaluasi pilot mencakup:

* Functional correctness.

* Usability.

* Security.

* Data integrity.

* Performance.

* Feedback.

* Defect status.

## 10.3 MVP Release Criteria

MVP dapat dipertimbangkan untuk dirilis apabila:

* Tidak terdapat Critical atau Blocker defect.

* Fitur utama telah diuji.

* Permission telah divalidasi.

* Data integrity telah divalidasi.

* Security findings kritis telah diselesaikan.

* Pilot telah dievaluasi.

* Dokumentasi telah tersedia.

* Deployment telah disetujui.

## 10.4 Production Release Approval

Production release membutuhkan persetujuan:

* Super Admin.

* Admin Gereja.

---

# 11\. Risks

| ID | Risk | Impact |
| :---- | :---- | :---- |
| R-001 | Requirement berubah selama development | Scope creep |
| R-002 | Data anggota sensitif terekspos | Privacy breach |
| R-003 | Permission salah konfigurasi | Unauthorized access |
| R-004 | Kesalahan transaksi keuangan | Financial integrity |
| R-005 | Backup tidak valid | Data loss |
| R-006 | Keterbatasan kapasitas development | Schedule delay |
| R-007 | Perubahan struktur organisasi | Data inconsistency |
| R-008 | Pengguna kesulitan menggunakan sistem | Adoption issue |
| R-009 | Infrastruktur mengalami gangguan | Availability issue |
| R-010 | Data historis tidak lengkap | Reporting limitation |

---

# 12\. Success Criteria

Keberhasilan produk dinilai berdasarkan:

1. Seluruh modul MVP berhasil diimplementasikan.

2. Pengguna dapat mengelola data sesuai permission.

3. Data anggota dapat dikelola secara terstruktur.

4. Data organisasi dan pelayanan dapat dikelola.

5. Jadwal ibadah dan kegiatan dapat dikelola.

6. Administrasi gereja dapat dikelola.

7. Transaksi keuangan dapat dicatat, diverifikasi, dan dilaporkan.

8. Website publik dapat menyediakan informasi.

9. Audit Log dapat melacak aktivitas penting.

10. Backup dan restore dapat diuji.

11. Pilot berhasil dievaluasi.

12. Production release mendapatkan approval.

---

# 13\. Acceptance Criteria

PRD dianggap siap menjadi baseline apabila:

* Product objectives telah disepakati.

* Scope telah disepakati.

* Modul utama telah didefinisikan.

* Stakeholder telah diidentifikasi.

* Target users telah diidentifikasi.

* Out-of-scope telah didefinisikan.

* Product-level requirements telah dikaji.

* Risiko telah dikaji.

* Success criteria telah disepakati.

* Tidak terdapat requirement kritis yang ambigu tanpa decision record.

* PRD telah mendapatkan persetujuan stakeholder.

---

# 14\. Document Approval

| Role | Approval Status | Date |
| :---- | :---- | :---- |
| Super Admin | Pending | \- |
| Admin Gereja | Pending | \- |

**Document Status: Draft 0.1**