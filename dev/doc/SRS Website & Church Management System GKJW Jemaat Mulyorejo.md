# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

## Website & Church Management System

### GKJW Jemaat Mulyorejo

**Document Version:** 0.1  
**Document Status:** Draft  
**Reference Document:** PRD 0.1  
**System:** Website & Church Management System  
**Organization:** GKJW Jemaat Mulyorejo

---

# 1\. Introduction

## 1.1 Purpose

Dokumen Software Requirements Specification (SRS) mendefinisikan kebutuhan fungsional, kebutuhan nonfungsional, business rules, batasan sistem, serta perilaku sistem yang harus dipenuhi oleh Website & Church Management System GKJW Jemaat Mulyorejo.

SRS menjadi acuan bagi:

* Software Developer.

* UI/UX Designer.

* Quality Assurance.

* System Administrator.

* Stakeholder.

* Project Manager.

Dokumen ini digunakan sebagai dasar pengembangan, pengujian, validasi, dan pemeliharaan sistem.

## 1.2 Scope

Sistem terdiri atas dua bagian utama:

1. Public Website.

2. Church Management System (CMS).

Public Website digunakan untuk menyediakan informasi kepada jemaat dan masyarakat.

CMS digunakan untuk mengelola data, administrasi, pelayanan, keuangan, konten, konfigurasi website, serta aktivitas operasional gereja.

## 1.3 Definitions

| Term | Definition |
| :---- | :---- |
| CMS | Church Management System |
| PRD | Product Requirements Document |
| SRS | Software Requirements Specification |
| SDD | Software Design Document |
| RBAC | Role-Based Access Control |
| CRUD | Create, Read, Update, Delete |
| RTM | Requirements Traceability Matrix |
| UAT | User Acceptance Testing |
| MVP | Minimum Viable Product |
| CMS User | Pengguna dengan akses CMS |
| Public User | Pengguna website publik |
| BU | Bendahara Umum |
| BM | Bendahara Komisi |

---

# 2\. System Overview

## 2.1 System Components

Sistem memiliki komponen:

| Component | Description |
| :---- | :---- |
| Public Website | Informasi publik gereja |
| CMS | Pengelolaan operasional gereja |
| Authentication | Autentikasi pengguna |
| Authorization | Pengaturan hak akses |
| Database | Penyimpanan data |
| File Storage | Penyimpanan media dan dokumen |
| Notification Service | In-App dan Email |
| Reporting Service | Laporan dan export |
| Audit System | Pencatatan aktivitas |
| Monitoring System | Monitoring error Production |

## 2.2 User Classes

| User | Description |
| :---- | :---- |
| Public User | Pengunjung website |
| Super Admin | Pengelola teknis sistem |
| Admin Gereja | Pengelola operasional CMS |
| Pendeta | Pengguna dengan akses sesuai permission |
| Ketua Majelis | Pengguna dengan akses sesuai permission |
| Wakil Ketua Majelis | Pengguna dengan akses sesuai permission |
| Anggota Majelis | Pengguna dengan akses sesuai permission |
| Sekretaris | Pengelola data dan administrasi |
| Bendahara Umum | Pengelola keuangan konsolidasi |
| Bendahara Komisi | Pengelola keuangan komisi |
| Diaken | Pengguna terkait pelayanan diakonia |
| Pelayan Duka | Pengguna terkait pelayanan duka |
| Pengelola Konten | Pengelola konten publik |

Satu akun dapat memiliki beberapa role.

Hak akses ditentukan berdasarkan permission, bukan semata-mata nama role.

---

# 3\. Functional Requirements

## 3.1 Authentication & Account Management

### FR-AUTH-001 — CMS Login

Sistem harus menyediakan login CMS bagi pengguna terdaftar.

**Acceptance Criteria:**

* Pengguna dapat login menggunakan username atau email.

* Pengguna harus memiliki password valid.

* Sistem menolak credential yang tidak valid.

* Sistem memberikan feedback yang tidak mengungkap credential mana yang salah.

* Sistem mencatat login berhasil dan gagal.

### FR-AUTH-002 — Account Invitation

Sistem harus menyediakan mekanisme pembuatan dan invitation akun.

**Acceptance Criteria:**

* Super Admin atau Admin Gereja dapat membuat akun.

* Sistem menghasilkan username berdasarkan aturan yang ditentukan.

* Username harus unik.

* Sistem mendukung suffix apabila terjadi duplikasi.

* Invitation dikirim melalui email.

* Akun tidak dapat digunakan sebelum proses aktivasi sesuai mekanisme yang ditetapkan.

### FR-AUTH-003 — Account Activation

Sistem harus menyediakan aktivasi akun melalui email.

**Acceptance Criteria:**

* Pengguna menerima email aktivasi.

* Pengguna dapat menetapkan password.

* Token aktivasi memiliki masa berlaku.

* Token aktivasi tidak dapat digunakan ulang setelah berhasil digunakan.

### FR-AUTH-004 — Password Reset

Sistem harus menyediakan mekanisme reset password.

**Acceptance Criteria:**

* Pengguna dapat meminta reset password.

* Reset menggunakan email terdaftar.

* Reset token memiliki expiry.

* Reset token tidak dapat digunakan ulang.

* Sistem tidak mengungkap keberadaan akun melalui respons yang berbeda.

### FR-AUTH-005 — Login Rate Limiting

Sistem harus membatasi percobaan login.

**Acceptance Criteria:**

* Sistem mencatat percobaan login.

* Sistem membatasi percobaan login berulang.

* Sistem memiliki mekanisme pemulihan.

* Pembatasan dapat dikonfigurasi.

### FR-AUTH-006 — Session Management

Sistem harus mengelola session pengguna.

**Acceptance Criteria:**

* Session dibuat setelah autentikasi berhasil.

* Session dapat berakhir.

* Session dapat dihentikan.

* Session idle timeout default 30 menit.

* Session management dapat dikonfigurasi.

* Sistem mendukung logout.

### FR-AUTH-007 — Login History

Sistem harus menyediakan histori login.

**Acceptance Criteria:**

* Login berhasil tercatat.

* Login gagal tercatat.

* Logout tercatat.

* Pengguna dapat melihat histori sesuai permission.

* Data histori dapat digunakan untuk monitoring keamanan.

### FR-AUTH-008 — Account Management

Super Admin dan Admin Gereja harus dapat mengelola akun CMS.

**Acceptance Criteria:**

* Membuat akun.

* Mengubah akun.

* Mengaktifkan akun.

* Menonaktifkan akun.

* Mengelola role.

* Melihat status akun.

* Melihat histori login.

### FR-AUTH-009 — Multiple Roles

Sistem harus mendukung multiple roles pada satu akun.

**Acceptance Criteria:**

* Akun dapat memiliki lebih dari satu role.

* Permission dihitung berdasarkan role yang dimiliki.

* Permission tidak boleh diberikan hanya melalui tampilan dashboard.

* Perubahan role harus tercatat dalam Audit Log.

### FR-AUTH-010 — Permission Management

Sistem harus menyediakan pengelolaan permission.

**Acceptance Criteria:**

* Permission dapat ditentukan berdasarkan action.

* Permission dapat dikelompokkan berdasarkan modul.

* Role dapat memiliki permission.

* Super Admin dan Admin Gereja dapat mengelola permission sesuai batas kewenangan.

* Permission harus divalidasi pada sisi server.

---

## 3.2 Dashboard

### FR-DASH-001 — Role-Based Dashboard

Sistem harus menyediakan dashboard CMS.

**Acceptance Criteria:**

* Dashboard menampilkan informasi sesuai role.

* Dashboard tidak memberikan permission tambahan.

* Dashboard mendukung beberapa role.

* Widget dashboard dapat dikonfigurasi pada tingkat role.

* Dashboard dapat menampilkan ringkasan data.

### FR-DASH-002 — Dashboard Information

Dashboard dapat menampilkan informasi:

* Statistik anggota.

* Statistik keluarga.

* Jadwal ibadah.

* Event.

* Informasi administrasi.

* Ringkasan keuangan sesuai permission.

* Notifikasi.

* Aktivitas terbaru.

Informasi yang ditampilkan harus mengikuti permission pengguna.

---

## 3.3 Member Management

### FR-MBR-001 — Create Member

Sekretaris harus dapat membuat data anggota.

**Acceptance Criteria:**

* Data anggota dapat dibuat.

* Member ID dibuat secara sistematis.

* Member ID bersifat unik.

* Foto anggota dapat diunggah.

* Data wajib divalidasi.

* Sistem memeriksa kemungkinan duplikasi.

### FR-MBR-002 — Update Member

Sekretaris harus dapat mengubah data anggota.

**Acceptance Criteria:**

* Data anggota dapat diperbarui.

* Perubahan dapat dicatat.

* Data sensitif dibatasi.

* Data historis yang relevan tetap dipertahankan.

### FR-MBR-003 — Member Search

Sistem harus menyediakan pencarian anggota.

**Acceptance Criteria:**

* Pencarian berdasarkan nama.

* Pencarian berdasarkan Member ID.

* Pencarian menggunakan filter yang tersedia.

* Data hasil pencarian mengikuti permission.

### FR-MBR-004 — Member Duplicate Detection

Sistem harus mendeteksi kemungkinan duplikasi.

**Acceptance Criteria:**

* Sistem membandingkan data relevan.

* Sistem memberikan peringatan.

* Sistem tidak menghapus data secara otomatis.

* Pengguna yang berwenang dapat melakukan review.

### FR-MBR-005 — Member Status

Sistem harus mengelola status anggota.

Status:

* Active.

* Transferred.

* Deceased.

* Inactive.

**Acceptance Criteria:**

* Status dapat berubah.

* Perubahan status memiliki histori.

* Status deceased membutuhkan mekanisme konfirmasi Pelayan Duka.

* Status transferred mempertahankan identitas anggota.

### FR-MBR-006 — Member Categories

Sistem harus mendukung kategori keanggotaan.

**Acceptance Criteria:**

* Kategori dapat dikelola.

* Kategori dapat ditetapkan kepada anggota.

* Kategori dapat digunakan dalam filter dan laporan.

### FR-MBR-007 — Member Export

Sistem harus menyediakan export data anggota sesuai permission.

**Acceptance Criteria:**

* Data dapat diekspor.

* Export mengikuti filter.

* NIK tidak disertakan secara default.

* Export dicatat dalam Audit Log.

### FR-MBR-008 — Member Data Access

Sistem harus membatasi akses terhadap data anggota.

**Acceptance Criteria:**

* Data anggota dapat diakses sesuai permission.

* NIK memiliki permission khusus.

* Data tidak dapat diakses melalui API tanpa authorization.

---

## 3.4 Family Management

### FR-FAM-001 — Create Family

Sekretaris harus dapat membuat keluarga.

**Acceptance Criteria:**

* Family ID dibuat.

* Family ID unik.

* Keluarga dapat memiliki anggota.

* Keluarga dapat memiliki kepala keluarga.

### FR-FAM-002 — Family Member Assignment

Sistem harus menyediakan assignment anggota ke keluarga.

**Acceptance Criteria:**

* Anggota dapat ditambahkan.

* Anggota dapat dikeluarkan.

* Satu anggota hanya memiliki satu keluarga aktif.

* Histori assignment dipertahankan.

### FR-FAM-003 — Family Address

Sistem harus menyediakan alamat keluarga.

**Acceptance Criteria:**

* Keluarga dapat memiliki alamat.

* Anggota dapat menggunakan alamat keluarga.

* Anggota dapat memiliki alamat khusus.

* Perubahan alamat dapat dicatat sesuai kebutuhan.

### FR-FAM-004 — Family Management

Sistem harus menyediakan pencarian, perubahan, dan laporan keluarga sesuai permission.

---

## 3.5 Organization Management

### FR-ORG-001 — Organization Structure

Sistem harus menyediakan pengelolaan struktur organisasi gereja.

**Acceptance Criteria:**

* Struktur dapat dibuat.

* Struktur dapat diubah.

* Struktur dapat memiliki periode.

* Struktur dapat memiliki posisi.

* Struktur dapat memiliki anggota.

* Struktur historis dipertahankan.

### FR-ORG-002 — Organization Period

Sistem harus mengelola periode organisasi.

**Acceptance Criteria:**

* Periode dapat dibuat.

* Periode memiliki tanggal mulai dan akhir.

* Periode dapat ditandai aktif.

* Struktur dapat ditampilkan berdasarkan periode.

### FR-ORG-003 — Structural Position

Sistem harus mengelola posisi struktural.

**Acceptance Criteria:**

* Posisi dapat dikonfigurasi.

* Posisi dapat ditetapkan kepada anggota.

* Seseorang maksimal memiliki satu posisi struktural aktif secara global.

* Konflik assignment harus divalidasi.

### FR-ORG-004 — Public Organization Display

Sistem harus menampilkan struktur organisasi aktif kepada publik.

**Acceptance Criteria:**

* Hanya struktur aktif yang ditampilkan.

* Data historis tidak ditampilkan secara default.

* Foto, nama, posisi, komisi, dan periode dapat ditampilkan sesuai konfigurasi.

### FR-ORG-005 — Pastor Assignment

Sistem harus menyediakan pengelolaan penugasan pendeta secara terpisah.

**Acceptance Criteria:**

* Penugasan pendeta dapat dibuat.

* Penugasan memiliki periode.

* Penugasan historis dipertahankan.

* Penugasan tidak mengharuskan pendeta menjadi anggota jemaat.

---

## 3.6 Ministry Management

### FR-MIN-001 — Ministry Category

Sistem harus menyediakan kategori pelayanan.

**Acceptance Criteria:**

* Kategori dapat dibuat.

* Kategori dapat diubah.

* Kategori dapat dinonaktifkan.

### FR-MIN-002 — Ministry Management

Sistem harus menyediakan pengelolaan pelayanan.

**Acceptance Criteria:**

* Pelayanan dapat dibuat.

* Pelayanan dapat diubah.

* Pelayanan dapat memiliki kategori.

* Pelayanan dapat memiliki periode.

* Pelayanan dapat memiliki anggota.

### FR-MIN-003 — Ministry Membership

Sistem harus menyediakan pengelolaan keanggotaan pelayanan.

**Acceptance Criteria:**

* Anggota dapat ditambahkan.

* Anggota dapat dikeluarkan.

* Anggota dapat memiliki beberapa pelayanan.

* Keanggotaan dapat memiliki periode.

* Histori keanggotaan dipertahankan.

### FR-MIN-004 — Ministry Assignment

Sistem harus menyediakan assignment posisi pelayanan.

**Acceptance Criteria:**

* Posisi dapat ditentukan.

* Posisi dapat diberikan kepada anggota.

* Posisi memiliki periode.

* Validasi konflik posisi struktural diterapkan.

---

## 3.7 Worship Schedule Management

### FR-WOR-001 — Worship Category

Sistem harus menyediakan kategori ibadah.

**Acceptance Criteria:**

* Kategori dapat dibuat.

* Kategori dapat diubah.

* Kategori dapat dinonaktifkan.

### FR-WOR-002 — Worship Schedule

Sistem harus menyediakan pengelolaan jadwal ibadah.

**Acceptance Criteria:**

* Jadwal dapat dibuat.

* Jadwal memiliki tanggal.

* Jadwal memiliki waktu.

* Jadwal memiliki lokasi.

* Jadwal memiliki tema.

* Jadwal memiliki kategori.

* Jadwal memiliki status.

### FR-WOR-003 — Worship Officers

Sistem harus menyediakan pengelolaan petugas ibadah.

**Acceptance Criteria:**

* Petugas dapat ditambahkan.

* Petugas dapat berasal dari anggota atau eksternal.

* Petugas memiliki tugas.

* Satu anggota maksimal memiliki satu tugas pada satu jadwal.

* Identitas petugas tidak boleh memiliki sumber identitas ganda.

### FR-WOR-004 — Worship Schedule Revision

Sistem harus mencatat revisi jadwal.

**Acceptance Criteria:**

* Perubahan jadwal dapat tercatat.

* Histori revisi dapat dilihat.

* Perubahan penting dapat memicu notification.

### FR-WOR-005 — Worship Attendance Summary

Sistem harus menyediakan rekap kehadiran ibadah.

**Acceptance Criteria:**

* Kehadiran dapat dicatat.

* Rekap anggota dapat dicatat.

* Rekap tamu dapat dicatat.

* Rekap dapat dikelompokkan.

* Data dapat dilaporkan.

### FR-WOR-006 — Worship Reports

Sistem harus menyediakan laporan ibadah.

**Acceptance Criteria:**

* Laporan dapat difilter.

* Laporan dapat diekspor.

* Laporan mengikuti permission.

---

## 3.8 Event Management

### FR-EVT-001 — Event Management

Sistem harus menyediakan pengelolaan event.

**Acceptance Criteria:**

* Event dapat dibuat.

* Event dapat diubah.

* Event dapat dibatalkan.

* Event memiliki tanggal.

* Event memiliki kategori.

* Event memiliki deskripsi.

* Event memiliki status.

### FR-EVT-002 — Event Schedule

Sistem harus menyediakan jadwal event.

**Acceptance Criteria:**

* Event dapat memiliki beberapa jadwal.

* Jadwal dapat memiliki lokasi.

* Jadwal dapat memiliki waktu.

* Jadwal dapat diubah.

### FR-EVT-003 — Event Registration

Sistem harus menyediakan pendaftaran event.

**Acceptance Criteria:**

* Registration dapat dibuka.

* Registration dapat ditutup.

* Registration memiliki periode.

* Registration dapat memiliki kuota.

* Sistem memvalidasi kuota.

### FR-EVT-004 — Event Participant

Sistem harus menyediakan pengelolaan peserta.

**Acceptance Criteria:**

* Peserta dapat berasal dari anggota.

* Peserta dapat berasal dari eksternal.

* Peserta dapat didaftarkan.

* Peserta dapat dibatalkan.

* Peserta memiliki status.

### FR-EVT-005 — Event Participant Status

Sistem harus mendukung status:

* REGISTERED.

* CONFIRMED.

* CANCELLED.

* ATTENDED.

* NO\_SHOW.

### FR-EVT-006 — Event Notifications

Sistem harus mengirim notification berdasarkan event schedule changes.

---

## 3.9 Church Administration

### FR-ADM-001 — Administration Types

Sistem harus menyediakan pengelolaan jenis administrasi.

**Acceptance Criteria:**

* Jenis administrasi dapat dibuat.

* Jenis administrasi dapat diubah.

* Jenis administrasi dapat dinonaktifkan.

* Persyaratan dapat dikonfigurasi.

### FR-ADM-002 — Administration Records

Sistem harus menyediakan pengelolaan administrasi.

**Acceptance Criteria:**

* Administrasi dapat dibuat.

* Administrasi memiliki tanggal kejadian.

* Administrasi memiliki tanggal pencatatan.

* Administrasi dapat memiliki peserta.

* Administrasi dapat memiliki dokumen.

* Administrasi memiliki status.

### FR-ADM-003 — Administration Requirements

Sistem harus menyediakan persyaratan administrasi.

**Acceptance Criteria:**

* Persyaratan dapat dikonfigurasi.

* Persyaratan dapat ditampilkan.

* Persyaratan dapat ditandai selesai.

* Persyaratan dapat memiliki dokumen pendukung.

### FR-ADM-004 — Administration Workflow

Sistem harus menyediakan workflow administrasi.

Workflow yang direncanakan:

1. Input.

2. Requirement completion.

3. Verification.

4. Approval.

5. Issuance.

6. Archive.

Status dan aktor pada setiap tahapan harus ditentukan dalam permission matrix dan workflow specification.

### FR-ADM-005 — Administration Document

Sistem harus menyediakan pengelolaan dokumen administrasi.

**Acceptance Criteria:**

* Dokumen dapat diunggah.

* Dokumen dapat diarsipkan.

* Dokumen memiliki metadata.

* Dokumen dapat memiliki nomor.

* Nomor tidak dapat digunakan ulang.

### FR-ADM-006 — Historical Administration

Sistem harus mendukung data administrasi historis.

**Acceptance Criteria:**

* Data historis dapat dimasukkan.

* Data historis dapat dibedakan dari data baru.

* Tanggal kejadian dan tanggal pencatatan dapat dibedakan.

### FR-ADM-007 — Death Confirmation

Sistem harus menyediakan mekanisme konfirmasi kematian anggota.

**Acceptance Criteria:**

* Konfirmasi dapat dicatat.

* Konfirmasi memiliki pelaksana.

* Konfirmasi memiliki waktu.

* Status anggota deceased tidak dapat diberikan tanpa mekanisme konfirmasi yang ditetapkan.

---

## 3.10 Finance Management

### FR-FIN-001 — Financial Account

Sistem harus menyediakan pengelolaan akun kas komisi.

**Acceptance Criteria:**

* Akun kas dapat dibuat.

* Akun kas dapat dikaitkan dengan komisi.

* Akun kas dapat memiliki saldo.

* Saldo dapat dilaporkan.

### FR-FIN-002 — Financial Transaction

Sistem harus menyediakan pencatatan transaksi keuangan.

**Acceptance Criteria:**

* Transaksi dapat dibuat.

* Transaksi memiliki tanggal.

* Transaksi memiliki nominal.

* Transaksi memiliki kategori.

* Transaksi memiliki deskripsi.

* Transaksi memiliki akun.

* Transaksi memiliki status.

### FR-FIN-003 — Financial Verification

Sistem harus menyediakan verifikasi transaksi.

**Acceptance Criteria:**

* Transaksi dapat diajukan untuk verifikasi.

* Verifier dapat memverifikasi.

* Transaksi dapat dikembalikan untuk revisi.

* Transaksi dapat ditolak.

* Transaksi yang dibuat verifier sendiri harus memiliki mekanisme verifikasi terpisah.

### FR-FIN-004 — Financial Transaction Status

Sistem harus mendukung status:

* DRAFT.

* PENDING\_VERIFICATION.

* REVISION\_REQUIRED.

* APPROVED.

* REJECTED.

### FR-FIN-005 — Approved Transaction Integrity

Sistem harus mencegah perubahan langsung transaksi yang telah disetujui.

**Acceptance Criteria:**

* Transaksi approved tidak dapat diedit secara langsung.

* Koreksi dilakukan melalui reversal atau adjustment.

* Koreksi memiliki referensi transaksi asli.

* Koreksi tercatat dalam Audit Log.

### FR-FIN-006 — Chart of Accounts

Sistem harus menyediakan Chart of Accounts.

**Acceptance Criteria:**

* Account dapat dibuat.

* Account dapat dikategorikan.

* Account dapat dinonaktifkan.

* Account dapat digunakan dalam posting.

* Struktur account dapat dikonfigurasi.

Detail Chart of Accounts akan ditetapkan dalam Finance Specification.

### FR-FIN-007 — Financial Journals

Sistem harus menyediakan jurnal keuangan.

**Acceptance Criteria:**

* Jurnal dapat dibuat.

* Jurnal memiliki journal lines.

* Jurnal memiliki debit.

* Jurnal memiliki credit.

* Total debit dan credit harus seimbang.

* Jurnal posted tidak dapat diubah langsung.

### FR-FIN-008 — Financial Posting

Sistem harus menyediakan mekanisme posting.

**Acceptance Criteria:**

* Transaksi yang memenuhi persyaratan dapat diposting.

* Posting memiliki histori.

* Posting tidak dapat diubah langsung.

* Koreksi dilakukan melalui transaksi koreksi.

### FR-FIN-009 — Inter-Account Transfer

Sistem harus menyediakan transfer antarkas.

**Acceptance Criteria:**

* Transfer memiliki sumber.

* Transfer memiliki tujuan.

* Transfer memiliki nominal.

* Transfer harus disetujui sesuai workflow.

* Transfer tidak dihitung sebagai pendapatan atau pengeluaran konsolidasi.

* Transfer menghasilkan pencatatan yang konsisten.

### FR-FIN-010 — Financial Import

Sistem harus menyediakan import transaksi.

**Acceptance Criteria:**

* Import menggunakan template.

* Sistem mendukung XLSX, XLS, atau CSV sesuai implementasi.

* File divalidasi.

* Sistem menyediakan preview.

* Sistem menampilkan validation errors.

* Import membutuhkan konfirmasi.

* Import tidak langsung mengubah data approved.

### FR-FIN-011 — Financial Reports

Sistem harus menyediakan laporan keuangan.

**Acceptance Criteria:**

* Laporan per komisi.

* Laporan gereja.

* Laporan konsolidasi.

* Laporan kategori.

* Laporan dapat difilter.

* Laporan dapat diekspor.

* Laporan hanya menghitung transaksi approved dan posted.

### FR-FIN-012 — Opening Balance

Sistem harus menyediakan pencatatan opening balance.

**Acceptance Criteria:**

* Opening balance dapat dicatat.

* Opening balance dapat diverifikasi.

* Opening balance memiliki histori.

* Opening balance dapat digunakan dalam laporan.

---

## 3.11 Content Management

### FR-CNT-001 — Content Creation

Sistem harus menyediakan pembuatan konten.

**Acceptance Criteria:**

* Content dapat dibuat.

* Content memiliki title.

* Content memiliki body.

* Content memiliki category.

* Content dapat memiliki tag.

* Content dapat memiliki media.

### FR-CNT-002 — Content Status

Sistem harus mendukung:

* Draft.

* Published.

* Scheduled.

* Archived.

### FR-CNT-003 — Content Publishing

Sistem harus menyediakan publishing content.

**Acceptance Criteria:**

* Content dapat dipublikasikan.

* Content dapat dijadwalkan.

* Content dapat diarsipkan.

* Content dapat memiliki revision history.

### FR-CNT-004 — Content SEO

Sistem harus menyediakan metadata SEO.

**Acceptance Criteria:**

* SEO title.

* SEO description.

* Slug.

* Open Graph metadata.

* Sitemap support.

### FR-CNT-005 — Content Event Integration

Sistem harus dapat menghubungkan content dengan event.

---

## 3.12 Gallery Management

### FR-GAL-001 — Gallery Upload

Sistem harus menyediakan upload foto.

**Acceptance Criteria:**

* Upload foto didukung.

* Foto memiliki title.

* Foto memiliki description.

* Foto memiliki documentation date.

* Format file divalidasi.

* Ukuran file divalidasi.

* Rasio gambar divalidasi.

### FR-GAL-002 — Gallery Validation

Sistem harus memvalidasi:

* JPG.

* JPEG.

* PNG.

* WebP.

* Maksimum 5 MB.

* Rasio landscape 16:9.

### FR-GAL-003 — Gallery Display

Sistem harus menyediakan gallery publik.

**Acceptance Criteria:**

* Gallery menggunakan flat structure.

* Gallery tidak memiliki album.

* Gallery dapat diurutkan.

* Gallery dapat dicari.

* Gallery dapat difilter berdasarkan tanggal.

* Gallery menggunakan pagination.

* Gallery mendukung lightbox.

### FR-GAL-004 — Gallery Pagination

Sistem harus menyediakan pagination.

**Acceptance Criteria:**

* Default 12 foto per page.

* Desktop menampilkan 4 kolom.

* Tablet menampilkan 3 kolom.

* Mobile menampilkan 2 kolom.

### FR-GAL-005 — Gallery Sharing

Sistem harus menyediakan sharing dan SEO metadata.

---

## 3.13 Website Configuration

### FR-WEB-001 — Navbar Management

Sistem harus menyediakan pengelolaan navbar.

**Acceptance Criteria:**

* Menu dapat dibuat.

* Menu dapat diubah.

* Menu dapat diurutkan.

* Menu dapat menggunakan internal URL.

* Menu dapat menggunakan external URL.

* Menu dapat dikonfigurasi untuk tab behavior.

### FR-WEB-002 — Footer Management

Sistem harus menyediakan pengelolaan footer.

### FR-WEB-003 — Announcement Bar

Sistem harus menyediakan announcement bar.

**Acceptance Criteria:**

* Announcement dapat dibuat.

* Announcement dapat diaktifkan.

* Announcement dapat dinonaktifkan.

* Announcement dapat memiliki periode.

* Announcement dapat memiliki beberapa item.

### FR-WEB-004 — Seasonal Theme

Sistem harus menyediakan seasonal theme.

**Acceptance Criteria:**

* Theme dapat dibuat.

* Theme dapat dijadwalkan.

* Theme dapat diaktifkan manual.

* Theme dapat memiliki periode.

* Sistem tidak mengaktifkan lebih dari satu seasonal theme yang bertentangan.

### FR-WEB-005 — Church Website Settings

Sistem harus menyediakan konfigurasi website.

Konfigurasi mencakup:

* Church profile.

* Logo.

* Social media.

* Footer.

* Contact information.

* Website metadata.

* Navigation.

---

## 3.14 Notification Management

### FR-NOT-001 — In-App Notification

Sistem harus menyediakan notifikasi In-App.

**Acceptance Criteria:**

* Notification tersimpan.

* Notification memiliki recipient.

* Recipient dapat membaca.

* Recipient dapat menandai read.

* Recipient tidak dapat menghapus notification.

### FR-NOT-002 — Email Notification

Sistem harus menyediakan Email Notification.

**Acceptance Criteria:**

* Email dikirim menggunakan layanan yang ditetapkan.

* Email memiliki template.

* Delivery status dapat dicatat.

* Error delivery dapat dicatat.

### FR-NOT-003 — Notification Recipient

Sistem harus mendukung:

* All CMS Users.

* Role.

* Specific Users.

### FR-NOT-004 — Notification Template

Sistem harus menyediakan pengelolaan template.

**Acceptance Criteria:**

* Template dapat dibuat.

* Template dapat diubah.

* Template dapat dipreview.

* Template dapat diuji.

* Template memiliki revision history.

### FR-NOT-005 — Notification Rules

Sistem harus menyediakan notification rules.

**Acceptance Criteria:**

* Rule dapat dikonfigurasi.

* Rule memiliki kondisi.

* Rule memiliki channel.

* Rule memiliki recipient.

* Rule memiliki validasi.

### FR-NOT-006 — Event Notification

Sistem harus mengirim notification kepada CMS users ketika jadwal ibadah mengalami perubahan penting.

### FR-NOT-007 — Manual Notification

Admin Gereja harus dapat mengirim notification secara manual.

---

## 3.15 Document Management

### FR-DOC-001 — Document Upload

Sistem harus menyediakan upload dokumen.

### FR-DOC-002 — Document Metadata

Dokumen harus memiliki metadata sesuai kategori.

### FR-DOC-003 — Document Visibility

Sistem harus mendukung:

* Public.

* Private.

### FR-DOC-004 — Document Access

Sistem harus membatasi akses dokumen berdasarkan permission.

### FR-DOC-005 — Document Versioning

Sistem harus menyediakan versioning.

**Acceptance Criteria:**

* Dokumen dapat memiliki versi.

* Versi sebelumnya dipertahankan.

* Dokumen versi baru dapat menggantikan versi aktif.

* Nomor dokumen tidak berubah apabila revisi dilakukan pada dokumen yang sama sesuai aturan.

### FR-DOC-006 — Document Numbering

Sistem harus menyediakan numbering format.

**Acceptance Criteria:**

* Format nomor dapat dikonfigurasi.

* Nomor unik.

* Nomor yang telah diterbitkan tidak digunakan ulang.

* Nomor tidak dapat diubah secara langsung setelah issuance.

### FR-DOC-007 — Document Archive

Sistem harus menyediakan pengarsipan dokumen.

---

## 3.16 FAQ Management

### FR-FAQ-001 — FAQ Management

Sistem harus menyediakan pengelolaan FAQ.

**Acceptance Criteria:**

* FAQ dapat dibuat.

* FAQ dapat diubah.

* FAQ dapat dipublikasikan.

* FAQ dapat diarsipkan.

* FAQ dapat memiliki kategori.

### FR-FAQ-002 — FAQ Validation

Sistem harus memvalidasi:

* Question maksimum 150 karakter.

* Answer maksimum 500 karakter.

### FR-FAQ-003 — FAQ Display

Sistem harus menyediakan FAQ publik.

**Acceptance Criteria:**

* FAQ dikelompokkan berdasarkan kategori.

* FAQ dapat ditampilkan dalam accordion.

* Satu FAQ dapat dibuka dalam kelompok sesuai aturan UI.

* FAQ ditampilkan berdasarkan publikasi terbaru.

* FAQ dapat dikurasi untuk homepage.

### FR-FAQ-004 — FAQ Rich Text

Sistem harus mendukung rich text sederhana.

* Bold.

* Italic.

* Paragraph.

* Bullets.

* Links.

Sistem tidak mendukung image dan PDF pada FAQ.

---

## 3.17 Contact Management

### FR-CON-001 — Public Contact Form

Sistem harus menyediakan contact form.

**Acceptance Criteria:**

* Nama.

* Email.

* Subject.

* Message.

* Validation.

* Submission.

### FR-CON-002 — Contact Message Management

CMS harus menyediakan pengelolaan contact message.

**Acceptance Criteria:**

* Pesan dapat dilihat sesuai permission.

* Pesan memiliki status.

* Pesan dapat ditandai Spam.

* Pesan dapat ditandai selesai.

* Pesan memiliki histori.

### FR-CON-003 — Contact Status

Sistem harus mendukung:

* Baru.

* Dalam Proses.

* Selesai.

* Spam.

### FR-CON-004 — Email Reply

CMS harus menyediakan email reply.

**Acceptance Criteria:**

* Reply dapat dikirim.

* Reply history disimpan.

* Delivery status dicatat.

### FR-CON-005 — Contact Rate Limiting

Sistem harus membatasi submission.

**Acceptance Criteria:**

* Maksimum 3 submission per email per 10 menit.

* Rate limit berdasarkan IP.

* IP tidak ditampilkan pada halaman message.

### FR-CON-006 — Contact Message Deletion

Sistem harus menyediakan permanent deletion dengan permission khusus.

**Acceptance Criteria:**

* Penghapusan membutuhkan confirmation.

* Penghapusan bersifat irreversibel.

* Aktivitas penghapusan dicatat.

* Audit Log tidak menyimpan isi pesan yang dihapus.

---

## 3.18 Reporting

### FR-REP-001 — Report Generation

Sistem harus menyediakan laporan.

### FR-REP-002 — Report Filtering

Laporan harus mendukung filter yang relevan.

### FR-REP-003 — Report Export

Sistem harus mendukung export:

* PDF.

* XLSX.

* CSV.

### FR-REP-004 — Report Access

Laporan harus mengikuti permission.

### FR-REP-005 — Scheduled Report

Sistem harus menyediakan scheduled reports.

**Acceptance Criteria:**

* Report dapat dijadwalkan.

* Report tersimpan dalam CMS.

* Report tidak dikirim melalui email pada MVP.

* Report memiliki histori.

### FR-REP-006 — Financial Report

Financial report hanya menggunakan data approved dan posted.

### FR-REP-007 — Member Report

Member report tidak menyertakan NIK secara default.

---

## 3.19 Audit Log

### FR-AUD-001 — Audit Event Logging

Sistem harus mencatat aktivitas penting.

### FR-AUD-002 — Authentication Logging

Sistem harus mencatat:

* Login success.

* Login failure.

* Logout.

### FR-AUD-003 — Data Change Logging

Sistem harus mencatat perubahan data penting.

### FR-AUD-004 — Audit Log Integrity

Sistem harus mencegah modifikasi Audit Log melalui aplikasi biasa.

### FR-AUD-005 — Audit Log Access

Sistem harus menyediakan Audit Log sesuai permission.

### FR-AUD-006 — Audit Log Export

Super Admin dan Admin Gereja dapat melakukan export.

### FR-AUD-007 — Export Audit

Aktivitas export Audit Log harus dicatat.

---

## 3.20 System Error Monitoring

### FR-ERR-001 — Production Error Monitoring

Sistem harus mengumpulkan error dari Production.

### FR-ERR-002 — Error Classification

Sistem harus mendukung pengelompokan error.

### FR-ERR-003 — Error Filtering

Sistem harus mendukung filter error.

### FR-ERR-004 — Error Detail Access

Sistem harus membatasi akses detail error.

### FR-ERR-005 — Error Export

Sistem harus menyediakan export CSV dan XLSX.

### FR-ERR-006 — Error Log Integrity

Error log tidak boleh dimodifikasi melalui aplikasi biasa.

### FR-ERR-007 — Sensitive Data Protection

Error log tidak boleh menyimpan:

* Password.

* Token.

* Secrets.

* Credential sensitif.

### FR-ERR-008 — Environment Restriction

Sistem hanya mengumpulkan monitoring error untuk Production sesuai kebijakan proyek.

---

## 3.21 Backup & Restore

### FR-BCK-001 — Manual Database Backup

Sistem harus mendukung manual Production database backup oleh Super Admin.

### FR-BCK-002 — Backup Encryption

Backup harus terenkripsi.

### FR-BCK-003 — Backup History

Sistem harus menyediakan histori backup.

### FR-BCK-004 — Backup Download

Sistem harus menyediakan download backup sesuai permission.

### FR-BCK-005 — Restore

Sistem harus menyediakan mekanisme restore.

**Acceptance Criteria:**

* Restore membutuhkan confirmation.

* Restore menggunakan maintenance mode.

* Restore memiliki histori.

* Restore memiliki integrity validation.

### FR-BCK-006 — Media & Document Backup

Sistem harus menyediakan automatic weekly backup untuk media dan dokumen.

### FR-BCK-007 — Backup Failure Notification

Sistem harus menyediakan notification apabila backup mengalami kegagalan sesuai konfigurasi.

### FR-BCK-008 — Retention Safeguard

Sistem harus mencegah penghapusan backup apabila penghapusan tersebut berpotensi menghilangkan seluruh backup valid.

---

# 4\. Non-Functional Requirements

## 4.1 Security

### NFR-SEC-001

Sistem harus menggunakan HTTPS pada lingkungan yang dapat diakses pengguna.

### NFR-SEC-002

Sistem harus menggunakan mekanisme password hashing yang aman.

### NFR-SEC-003

Sistem harus mengimplementasikan authentication dan authorization.

### NFR-SEC-004

Sistem harus mengimplementasikan server-side permission validation.

### NFR-SEC-005

Sistem harus mengimplementasikan rate limiting pada endpoint yang relevan.

### NFR-SEC-006

Sistem harus menggunakan input validation.

### NFR-SEC-007

Sistem harus mencegah akses data tanpa authorization.

### NFR-SEC-008

Sistem harus membatasi akses data sensitif.

### NFR-SEC-009

Sistem harus mengimplementasikan Audit Log.

### NFR-SEC-010

Sistem harus mengamankan file upload.

### NFR-SEC-011

Sistem harus mengamankan file storage.

### NFR-SEC-012

Sistem harus mengamankan database credential.

### NFR-SEC-013

Secrets tidak boleh disimpan dalam repository.

### NFR-SEC-014

Sistem harus memiliki security testing sebelum Production release.

---

## 4.2 Performance

### NFR-PER-001

Sistem harus memiliki respons yang layak untuk penggunaan operasional sehari-hari.

### NFR-PER-002

Sistem harus menggunakan pagination untuk dataset besar.

### NFR-PER-003

Sistem harus mengoptimalkan gambar untuk website publik.

### NFR-PER-004

Sistem harus menghindari query database yang tidak efisien.

### NFR-PER-005

Performance target kuantitatif harus ditentukan sebelum baseline SRS.

---

## 4.3 Availability & Reliability

### NFR-REL-001

Sistem harus memiliki mekanisme backup.

### NFR-REL-002

Sistem harus memiliki mekanisme restore.

### NFR-REL-003

Sistem harus memiliki error monitoring.

### NFR-REL-004

Sistem harus memiliki validation pada proses penting.

### NFR-REL-005

Sistem harus memiliki mekanisme penanganan error.

### NFR-REL-006

Sistem harus mempertahankan integritas transaksi keuangan.

---

## 4.4 Usability

### NFR-USA-001

Sistem harus memiliki UI responsif.

### NFR-USA-002

Sistem harus memiliki navigasi yang konsisten.

### NFR-USA-003

Sistem harus menyediakan feedback terhadap operasi pengguna.

### NFR-USA-004

Sistem harus menampilkan error message yang jelas.

### NFR-USA-005

Sistem harus menyediakan dashboard berdasarkan role.

### NFR-USA-006

Sistem harus memiliki konfirmasi untuk operasi berisiko tinggi.

---

## 4.5 Maintainability

### NFR-MAI-001

Sistem harus menggunakan modular architecture.

### NFR-MAI-002

Sistem harus memiliki automated testing.

### NFR-MAI-003

Sistem harus memiliki documentation.

### NFR-MAI-004

Sistem harus menggunakan version control.

### NFR-MAI-005

Sistem harus memiliki CI process.

### NFR-MAI-006

Sistem harus memiliki database migration management.

---

## 4.6 Compatibility

### NFR-COM-001

Website harus mendukung browser modern.

### NFR-COM-002

Website harus responsif pada desktop, tablet, dan mobile.

### NFR-COM-003

Compatibility target browser dan perangkat harus ditentukan sebelum baseline.

---

# 5\. Business Rules

## BR-001 — Account Creation

Registrasi CMS tidak tersedia untuk publik.

## BR-002 — Account Management

Akun CMS dibuat oleh Super Admin atau Admin Gereja.

## BR-003 — Multiple Roles

Pengguna dapat memiliki beberapa role.

## BR-004 — Permission

Dashboard tidak memberikan permission.

## BR-005 — Member Data

Data anggota tidak dapat dihapus permanen melalui workflow biasa.

## BR-006 — Member Family

Anggota hanya memiliki satu keluarga aktif.

## BR-007 — Organization Position

Seseorang maksimal memiliki satu posisi struktural aktif secara global.

## BR-008 — Ministry Membership

Anggota dapat bergabung dalam beberapa komisi.

## BR-009 — Ministry Position

Keanggotaan komisi tidak mengharuskan posisi struktural.

## BR-010 — Pastor

Penugasan pendeta dikelola terpisah dari keanggotaan jemaat.

## BR-011 — Worship Officer

Anggota maksimal memiliki satu tugas dalam satu jadwal ibadah.

## BR-012 — Event Registration

Pendaftaran event mengikuti periode dan kuota.

## BR-013 — Administration

Persyaratan administrasi dapat dikonfigurasi.

## BR-014 — Document Number

Nomor dokumen resmi tidak boleh digunakan ulang.

## BR-015 — Deceased Member

Status deceased membutuhkan mekanisme konfirmasi Pelayan Duka.

## BR-016 — Financial Verification

Transaksi keuangan harus melalui verifikasi.

## BR-017 — Financial Integrity

Transaksi approved tidak dapat diedit langsung.

## BR-018 — Financial Correction

Koreksi transaksi dilakukan melalui reversal atau adjustment.

## BR-019 — Financial Consolidation

Transfer antarkas tidak dihitung sebagai pendapatan atau pengeluaran konsolidasi.

## BR-020 — Financial Reporting

Laporan konsolidasi hanya menggunakan transaksi approved dan posted.

## BR-021 — Public Website

Website publik hanya menampilkan data yang diizinkan.

## BR-022 — Gallery

Gallery tidak menggunakan album.

## BR-023 — Contact

Contact form memiliki rate limit.

## BR-024 — Audit Log

Audit Log bersifat append-only.

## BR-025 — Backup

Backup harus memiliki retention safeguards.

## BR-026 — Production Data

Data Production tidak boleh disalin otomatis ke Development atau Staging.

---

# 6\. Data Requirements

## 6.1 Data Classification

Data harus dikategorikan berdasarkan tingkat sensitivitas.

Kategori yang direncanakan:

| Classification | Description |
| :---- | :---- |
| Public | Data yang dapat ditampilkan publik |
| Internal | Data operasional internal |
| Confidential | Data terbatas |
| Restricted | Data sangat sensitif |

## 6.2 Data Integrity

Sistem harus:

* Memvalidasi data.

* Mempertahankan referential integrity.

* Menghindari duplicate data.

* Menggunakan unique identifier.

* Menggunakan histori pada data penting.

## 6.3 Data Retention

Data retention policy harus ditetapkan sebelum baseline SRS.

---

# 7\. System Interfaces

## 7.1 User Interface

Sistem menyediakan:

* Public Website.

* CMS Dashboard.

* Responsive Interface.

## 7.2 API Interface

Sistem direncanakan menggunakan REST API JSON.

API Specification akan disusun secara terpisah.

## 7.3 Email Interface

Sistem menggunakan email service untuk:

* Account activation.

* Password reset.

* Notifications.

* Contact replies.

## 7.4 File Storage Interface

Sistem menggunakan storage untuk:

* Photos.

* Gallery.

* Documents.

* Content media.

* Backup artifacts.

## 7.5 External Services

Integrasi yang direncanakan:

| Service | Purpose |
| :---- | :---- |
| Neon | PostgreSQL database hosting |
| Vercel | Application hosting |
| Cloudinary | Public media storage |
| Resend | Email delivery |
| GitHub | Source code and CI |

---

# 8\. System Environment Requirements

## 8.1 Environment

Sistem harus memiliki:

* Development.

* Staging.

* Production.

## 8.2 Environment Isolation

* Development menggunakan data dummy.

* Staging menggunakan data dummy.

* Production menggunakan data asli.

* Production data tidak disalin otomatis ke Development dan Staging.

## 8.3 Deployment

Deployment harus melalui proses yang ditentukan.

Production deployment membutuhkan approval dari Super Admin dan Admin Gereja.

---

# 9\. Testing Requirements

## 9.1 Testing Types

Sistem harus memiliki testing:

* Unit Testing.

* Integration Testing.

* API Testing.

* UI Testing.

* End-to-End Testing.

* Regression Testing.

* Security Testing.

* Performance Testing.

* UAT.

## 9.2 Testing Tools

Tools yang direncanakan:

* Vitest.

* Playwright.

## 9.3 Test Case

Test Case harus memiliki:

* Test Case ID.

* Scenario.

* Module.

* Requirement Reference.

* Preconditions.

* Steps.

* Test Data.

* Expected Result.

* Actual Result.

* Status.

* Priority.

* Notes.

## 9.4 Test Status

* Pass.

* Fail.

* Blocked.

* Not Run.

* Retest.

## 9.5 Defect Severity

* Critical.

* High.

* Medium.

* Low.

## 9.6 Defect Priority

* P1.

* P2.

* P3.

* P4.

## 9.7 Defect Lifecycle

* New.

* Triaged.

* Assigned.

* In Progress.

* Fixed.

* Ready for Retest.

* Retesting.

* Closed.

* Reopened.

---

# 10\. UAT Requirements

## 10.1 Pilot

Pilot harus dilakukan sebelum Production release.

## 10.2 Pilot Participants

5–10 pengguna terpilih.

## 10.3 Pilot Duration

2–4 minggu.

## 10.4 Pilot Environment

Staging dengan dummy data.

## 10.5 Pilot Feedback

Feedback dikategorikan:

* Bug/Error.

* Usability.

* Feature Request.

* Improvement.

## 10.6 UAT Acceptance

UAT harus memiliki:

* UAT Scenario.

* UAT Result.

* User Feedback.

* Defect Report.

* Approval.

---

# 11\. Deployment Requirements

## 11.1 Deployment Environment

Deployment harus menggunakan environment terpisah.

## 11.2 Deployment Approval

Production deployment membutuhkan approval.

## 11.3 Deployment Process

Deployment harus memiliki:

* Release preparation.

* Validation.

* Deployment.

* Smoke testing.

* Monitoring.

* Rollback consideration.

## 11.4 Rollback

Sistem harus memiliki prosedur rollback yang ditentukan sebelum Production release.

---

# 12\. Traceability

Setiap requirement harus memiliki ID unik.

Requirement harus dapat ditelusuri ke:

* PRD.

* SRS.

* SDD.

* Database Design.

* Development Backlog.

* Test Case.

* UAT.

Traceability Matrix akan dibuat sebagai dokumen terpisah.

---

# 13\. Open Decisions

Berikut keputusan yang belum ditetapkan secara kuantitatif atau membutuhkan specification lebih lanjut.

| ID | Decision | Status |
| :---- | :---- | :---- |
| DEC-001 | Performance targets | Open |
| DEC-002 | Data retention policy | Open |
| DEC-003 | RPO | Open |
| DEC-004 | RTO | Open |
| DEC-005 | Final Chart of Accounts | Open |
| DEC-006 | Financial closing workflow | Open |
| DEC-007 | Detailed document numbering | Open |
| DEC-008 | Detailed permission matrix | Open |
| DEC-009 | API contract | Open |
| DEC-010 | Browser compatibility targets | Open |
| DEC-011 | Security scanning approach | Open |
| DEC-012 | Malware scanning for uploads | Open |
| DEC-013 | Backup retention period | Open |
| DEC-014 | Critical notification policy | Open |
| DEC-015 | Exact financial approval matrix | Open |

---

# 14\. SRS Acceptance Criteria

SRS dapat dipertimbangkan untuk menjadi baseline apabila:

* Functional requirements memiliki ID.

* Functional requirements memiliki acceptance criteria.

* Non-functional requirements telah ditentukan.

* Business rules telah didefinisikan.

* User classes telah didefinisikan.

* Data requirements telah dikaji.

* Interface requirements telah dikaji.

* Testing requirements telah didefinisikan.

* Requirement traceability dapat dilakukan.

* Open decisions telah diidentifikasi.

* Requirement kritis tidak memiliki ambiguity yang belum diselesaikan.

---

# 15\. Document Approval

| Role | Approval Status | Date |
| :---- | :---- | :---- |
| Super Admin | Pending | \- |
| Admin Gereja | Pending | \- |

**Document Status: Draft 0.1**