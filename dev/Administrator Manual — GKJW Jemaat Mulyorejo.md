# ADMINISTRATOR MANUAL

## GKJW Jemaat Mulyorejo Website & Church Management System

**Versi Dokumen:** Draft 0.1  
**Status:** Draft  
**Jenis Dokumen:** Administrative & Operational Documentation

---

# 1\. Pendahuluan

## 1.1 Tujuan

Administrator Manual merupakan panduan bagi administrator dalam mengelola, mengonfigurasi, mengawasi, dan memelihara GKJW Jemaat Mulyorejo Website & Church Management System.

Dokumen ini menjelaskan tanggung jawab administrator, pengelolaan akun dan permission, konfigurasi sistem, pengelolaan operasional, monitoring, backup, serta penanganan incident.

## 1.2 Ruang Lingkup

Dokumen mencakup:

* Administrator responsibilities.

* System access.

* User management.

* Role dan permission management.

* Dashboard configuration.

* Organization management.

* Operational configuration.

* Website management.

* Notification management.

* Data management.

* Reporting.

* Audit log.

* System error log.

* Backup dan restore.

* Incident management.

* Maintenance.

* Administrative governance.

## 1.3 Target Pengguna

Dokumen ditujukan kepada:

* Super Admin.

* Admin Gereja.

* Administrator teknis yang diberikan kewenangan.

---

# 2\. Administrator Roles & Responsibilities

## 2.1 Administrator Roles

Sistem memiliki dua administrator utama:

### Super Admin

Super Admin memiliki tanggung jawab utama terhadap pengelolaan teknis dan konfigurasi sistem.

Tanggung jawab meliputi:

* System configuration.

* User management.

* Role management.

* Permission management.

* Database backup.

* Infrastructure management.

* System monitoring.

* Technical incident handling.

* Deployment.

* Security management.

* Technical maintenance.

### Admin Gereja

Admin Gereja memiliki tanggung jawab utama terhadap pengelolaan operasional sistem gereja.

Tanggung jawab meliputi:

* Operational configuration.

* User management sesuai permission.

* Organizational management.

* Church administration management.

* Content oversight.

* Operational reporting.

* Operational approval.

* Release approval.

* Change request review.

## 2.2 Administrator Responsibility Matrix

| Activity | Super Admin | Admin Gereja |
| :---- | :---- | :---- |
| System Configuration | Primary | Limited |
| User Management | Yes | Yes |
| Role Management | Yes | Yes |
| Permission Management | Yes | Yes |
| Organization Management | Yes | Yes |
| Content Management | Yes | Yes |
| Finance Oversight | Based on permission | Based on permission |
| Database Backup | Yes | No |
| Infrastructure Management | Yes | No |
| Production Deployment | Technical responsibility | Approval |
| System Monitoring | Primary | Operational awareness |
| Operational Change Approval | Technical review if needed | Primary |
| Technical Change Approval | Primary | Required for operational impact |
| Security Incident Handling | Primary technical responsibility | Operational coordination |

Permission aktual tetap ditentukan oleh authorization system.

## 2.3 Administrator Principles

Administrator harus mengikuti prinsip:

* Least privilege.

* Accountability.

* Data confidentiality.

* Data integrity.

* Controlled access.

* Traceability.

* Responsible system management.

---

# 3\. Administrator Access

## 3.1 Administrator Login

Administrator mengakses CMS menggunakan akun yang telah diberikan.

Administrator tidak diperkenankan menggunakan akun bersama.

## 3.2 Account Security

Administrator harus:

* Menggunakan password yang aman.

* Menjaga credential.

* Tidak membagikan akun.

* Menggunakan perangkat yang aman.

* Logout setelah penggunaan perangkat bersama.

* Melaporkan aktivitas mencurigakan.

## 3.3 Administrator Session

Session administrator mengikuti konfigurasi session system.

Session dapat berakhir otomatis berdasarkan inactivity timeout.

Administrator harus memperhatikan keamanan perangkat dan sesi.

---

# 4\. User Management

## 4.1 User Management Overview

User Management digunakan untuk mengelola seluruh akun CMS.

Administrator dapat mengelola akun sesuai permission.

## 4.2 Create User

### Prosedur

1. Buka CMS.

2. Masuk ke User Management.

3. Pilih Create User atau Invite User.

4. Isi informasi pengguna.

5. Tentukan role.

6. Periksa data.

7. Simpan.

8. Kirim invitation.

## 4.3 Username Generation

Username dibuat berdasarkan ketentuan sistem.

Username menggunakan kombinasi dua kata pertama nama pengguna dengan suffix apabila terjadi collision.

Administrator harus memastikan username yang dihasilkan sesuai dan tidak menyebabkan kebingungan.

## 4.4 Account Activation

Account activation dilakukan melalui email invitation.

Administrator harus memastikan:

* Email pengguna benar.

* Role telah ditentukan.

* Invitation dikirim.

* Status aktivasi dapat diperiksa.

## 4.5 Account Deactivation

Administrator dapat menonaktifkan akun apabila:

* Pengguna tidak lagi memiliki kewenangan.

* Masa tugas telah berakhir.

* Akun tidak lagi diperlukan.

* Terdapat risiko keamanan.

* Terdapat kebutuhan operasional.

Penonaktifan akun harus dilakukan dengan mempertimbangkan kebutuhan historis dan audit.

## 4.6 Account Assignment

Administrator harus memastikan assignment role sesuai dengan tanggung jawab pengguna.

Role tidak boleh diberikan hanya karena pengguna meminta akses tanpa evaluasi kebutuhan.

## 4.7 Account Review

Administrator disarankan melakukan review akun secara berkala.

Review mencakup:

* Account status.

* Role assignment.

* User activity.

* Account necessity.

* Permission appropriateness.

---

# 5\. Role & Permission Management

## 5.1 Role Management Overview

Role Management digunakan untuk mengelola role pengguna.

Role dapat memiliki permission yang berbeda sesuai kebutuhan operasional.

## 5.2 Role Configuration

Administrator dapat mengelola role sesuai permission.

Pengelolaan dapat mencakup:

* Create role.

* Update role.

* Assign permission.

* Remove permission.

* Manage role assignment.

## 5.3 Permission Configuration

Permission harus diberikan berdasarkan kebutuhan tugas.

Permission dapat mencakup:

* View.

* Create.

* Update.

* Delete.

* Approve.

* Export.

* Manage.

* Verify.

Jenis permission aktual mengikuti implementasi sistem.

## 5.4 Permission Review

Sebelum permission diberikan:

1. Identifikasi kebutuhan pengguna.

2. Identifikasi module.

3. Identifikasi tindakan yang diperlukan.

4. Tentukan permission.

5. Review assignment.

6. Simpan.

7. Verifikasi akses.

## 5.5 Super Admin Protection

Role Super Admin merupakan role khusus.

Pengelolaan Super Admin harus dibatasi dan dilakukan dengan pertimbangan keamanan.

Perubahan terhadap Super Admin tidak boleh dilakukan secara sembarangan.

## 5.6 Multiple Roles

User dapat memiliki lebih dari satu role.

Administrator harus memastikan kombinasi role tidak menyebabkan permission yang tidak diperlukan.

---

# 6\. Dashboard Configuration

## 6.1 Dashboard Overview

Dashboard menampilkan informasi sesuai role pengguna.

Dashboard configuration digunakan untuk menentukan widget yang relevan bagi role.

## 6.2 Widget Management

Administrator dapat mengatur dashboard widget sesuai fitur yang tersedia.

Widget dapat mencakup:

* Member summary.

* Family summary.

* Organization summary.

* Worship summary.

* Event summary.

* Finance summary.

* Administration summary.

* Notification.

* Operational summary.

## 6.3 Dashboard Configuration Rules

Dashboard configuration:

* Dikelola berdasarkan role.

* Tidak memberikan permission baru.

* Tidak menggantikan authorization.

* Harus mempertimbangkan kebutuhan operasional.

* Harus menghindari menampilkan data sensitif kepada role yang tidak berwenang.

## 6.4 Multiple Role Dashboard

Pengguna dengan beberapa role dapat memperoleh kombinasi widget sesuai konfigurasi role yang dimilikinya.

---

# 7\. Organization Management

## 7.1 Organization Overview

Organization Management digunakan untuk mengelola struktur organisasi gereja.

Administrator bertanggung jawab memastikan struktur yang dikelola sesuai keputusan resmi gereja.

## 7.2 Organization Structure

Struktur dapat mencakup:

* Pendeta.

* Ketua Majelis.

* Wakil Ketua.

* Sekretaris.

* Bendahara.

* Anggota Majelis.

* Diaken.

* Pelayan Duka.

* Komisi.

## 7.3 Manage Period

### Prosedur

1. Buka Organization Management.

2. Pilih Period Management.

3. Buat periode apabila diperlukan.

4. Isi informasi periode.

5. Tentukan periode aktif.

6. Simpan.

## 7.4 Manage Position

Administrator dapat mengelola posisi sesuai struktur organisasi.

Position management dapat mencakup:

* Position name.

* Position type.

* Position hierarchy.

* Position assignment.

## 7.5 Assignment Management

Assignment dilakukan berdasarkan anggota yang sesuai.

Administrator harus memastikan assignment sesuai keputusan organisasi.

## 7.6 Organization History

Periode organisasi sebelumnya harus dipertahankan sesuai kebutuhan historis.

Administrator tidak boleh menghapus data historis tanpa dasar dan prosedur yang jelas.

## 7.7 Public Organization Display

Struktur organisasi publik menampilkan struktur aktif sesuai konfigurasi website.

Administrator harus memastikan data yang dipublikasikan telah diverifikasi.

---

# 8\. Ministry Management

## 8.1 Ministry Configuration

Ministry Management digunakan untuk mengelola komisi dan pelayanan.

Administrator dapat mengelola:

* Ministry category.

* Ministry.

* Position.

* Period.

* Membership.

* Assignment.

## 8.2 Ministry Category

Kategori pelayanan dapat dibuat atau diperbarui sesuai kebutuhan organisasi.

## 8.3 Ministry Management Procedure

### Membuat Ministry

1. Buka Ministry Management.

2. Pilih Create Ministry.

3. Pilih category.

4. Isi nama.

5. Isi description.

6. Simpan.

### Membuat Period

1. Buka ministry.

2. Pilih Period Management.

3. Buat period.

4. Isi informasi.

5. Simpan.

### Assign Members

1. Buka ministry.

2. Pilih period.

3. Tambahkan anggota.

4. Tentukan position apabila diperlukan.

5. Simpan.

## 8.4 Ministry Verification

Administrator harus memastikan:

* Ministry sesuai organisasi.

* Periode benar.

* Assignment sesuai.

* Posisi tidak bertentangan dengan aturan organisasi.

* Data publik sesuai apabila dipublikasikan.

---

# 9\. Worship & Event Administration

## 9.1 Worship Management

Administrator dapat mengelola kategori dan jadwal ibadah sesuai permission.

## 9.2 Worship Category

Kategori ibadah dapat dikelola secara dinamis.

Administrator harus memastikan kategori sesuai kebutuhan pelayanan.

## 9.3 Schedule Management

Administrator dapat:

* Membuat jadwal.

* Mengubah jadwal.

* Mengelola pelayan.

* Mengelola lokasi.

* Mengelola tema.

* Mengelola schedule revisions.

## 9.4 Worship Attendance

Administrator harus memastikan attendance summary dicatat sesuai informasi yang tersedia.

Attendance summary menggunakan data agregat sesuai ketentuan sistem.

## 9.5 Event Management

Administrator dapat mengelola event.

Pengelolaan dapat mencakup:

* Event creation.

* Event update.

* Registration.

* Participant management.

* Quota.

* Registration period.

* Event status.

## 9.6 Event Notification

Perubahan event dapat memicu notification sesuai aturan sistem.

Administrator harus memastikan perubahan event yang berdampak pada pengguna diinformasikan sesuai kebutuhan.

---

# 10\. Church Administration Management

## 10.1 Administration Configuration

Administrator dapat mengelola jenis administrasi gereja.

Jenis administrasi dapat mencakup:

* Baptis.

* Sidi.

* Pernikahan.

* Kematian.

* Surat.

* Jenis administrasi lainnya.

## 10.2 Administration Type Management

Administrator dapat mengelola:

* Administration type.

* Requirements.

* Form configuration.

* Document requirements.

* Numbering configuration.

## 10.3 Requirements Configuration

Requirement dapat disesuaikan berdasarkan jenis administrasi.

Administrator harus memastikan requirement tidak bertentangan dengan prosedur administrasi gereja.

## 10.4 Administration Workflow

Workflow dapat mencakup:

1. Input.

2. Requirements review.

3. Verification.

4. Approval.

5. Issue.

6. Archive.

## 10.5 Document Number Configuration

Document numbering dapat dikonfigurasi sesuai ketentuan gereja.

Nomor dokumen yang telah diterbitkan tidak boleh digunakan kembali.

## 10.6 Historical Administration

Data historis dapat dimasukkan dan ditandai sesuai ketentuan.

Administrator harus memastikan data historis tidak dianggap sebagai record baru apabila tidak sesuai.

---

# 11\. Finance Administration

## 11.1 Finance Overview

Finance Administration digunakan untuk mendukung pengelolaan keuangan gereja dan komisi.

Administrator harus memastikan permission finance diberikan secara tepat.

## 11.2 Finance Account Management

Finance account dapat mencakup:

* Bendahara Umum.

* Akun kas komisi.

* Akun kas pelayanan.

Pengelolaan account harus mengikuti struktur keuangan yang ditetapkan.

## 11.3 Transaction Workflow

Workflow transaksi dapat mencakup:

1. Draft.

2. Pending Verification.

3. Revision Required.

4. Approved.

5. Rejected.

Status dan proses harus mengikuti implementasi sistem.

## 11.4 Transaction Verification

Administrator yang memiliki permission dapat melakukan verification.

Transaksi yang dimasukkan oleh Bendahara Umum harus memiliki verifier terpisah sesuai aturan.

## 11.5 Financial Data Protection

Administrator harus memastikan:

* Permission finance sesuai.

* Data finance tidak diakses secara bebas.

* Export dikontrol.

* Audit trail tersedia.

* Approved transaction tidak diubah secara langsung.

* Adjustment atau reversal digunakan untuk koreksi.

## 11.6 Financial Reports

Administrator dapat mengelola konfigurasi reporting sesuai permission.

Laporan dapat mencakup:

* Committee report.

* General treasury report.

* Consolidated report.

* Category report.

## 11.7 Financial Import

Import data harus mengikuti prosedur:

1. Download template.

2. Isi data.

3. Upload file.

4. Preview.

5. Validation.

6. Review.

7. Confirm.

Import tidak boleh langsung dikonfirmasi tanpa review.

---

# 12\. Content Administration

## 12.1 Content Management

Content Administration digunakan untuk mengelola konten website.

Content dapat mencakup:

* News.

* Devotional.

* Announcement.

* Page.

* Banner.

## 12.2 Content Publishing

Content dapat dipublikasikan sesuai permission.

Administrator harus memastikan content:

* Sesuai informasi.

* Memiliki media yang sesuai.

* Tidak mengandung informasi sensitif yang tidak seharusnya dipublikasikan.

* Memiliki metadata yang sesuai.

* Memiliki publication status yang benar.

## 12.3 Content Revision

Content revision digunakan untuk mempertahankan riwayat perubahan.

Administrator dapat melakukan review perubahan sesuai fitur.

## 12.4 Content Archive

Content dapat diarsipkan sesuai kebutuhan.

Content archive tidak harus berarti penghapusan data.

---

# 13\. Gallery Administration

## 13.1 Gallery Management

Gallery Management digunakan untuk mengelola dokumentasi foto.

Administrator harus memastikan foto yang dipublikasikan sesuai izin dan kebijakan publikasi.

## 13.2 Gallery Upload

Ketentuan:

* JPG.

* JPEG.

* PNG.

* WebP.

* Maksimal 5 MB.

* Landscape 16:9.

## 13.3 Gallery Review

Sebelum publikasi, administrator harus memeriksa:

* Foto.

* Title.

* Description.

* Documentation date.

* Publication suitability.

## 13.4 Gallery Ordering

Gallery dapat ditampilkan berdasarkan documentation date.

Administrator harus memastikan tanggal dokumentasi benar.

---

# 14\. Website Configuration

## 14.1 Website Settings

Website settings digunakan untuk mengelola konfigurasi website publik.

## 14.2 Navigation Management

Administrator dapat mengelola:

* Navigation label.

* Internal URL.

* External URL.

* Menu hierarchy.

* Menu order.

* Target behavior.

* Menu status.

## 14.3 Announcement Bar

Administrator dapat mengelola announcement bar.

Pengelolaan mencakup:

* Content.

* Status.

* Display period.

* Ordering.

* Multiple announcements.

## 14.4 Seasonal Theme

Seasonal theme digunakan untuk menyesuaikan tampilan website.

Administrator dapat mengelola activation berdasarkan:

* Date.

* Manual activation.

## 14.5 Church Settings

Church settings dapat mencakup:

* Church name.

* Address.

* Contact.

* Social media.

* Website information.

## 14.6 Footer Management

Administrator dapat mengelola footer information.

---

# 15\. Notification Administration

## 15.1 Notification Configuration

Notification Administration digunakan untuk mengelola notification behavior.

Notification dapat menggunakan:

* In-App.

* Email.

## 15.2 Notification Rules

Administrator dapat mengelola rule notification sesuai konfigurasi.

Rule dapat mencakup:

* Trigger.

* Recipient.

* Role.

* Channel.

* Template.

## 15.3 Notification Template

### Procedure

1. Buka Notification Management.

2. Pilih Template.

3. Pilih template.

4. Edit content.

5. Preview.

6. Test apabila tersedia.

7. Simpan.

## 15.4 Manual Notification

Administrator yang memiliki permission dapat mengirim notification manual.

Pengiriman dapat ditujukan kepada:

* Semua CMS users.

* Role tertentu.

* User tertentu.

## 15.5 Scheduled Notification

Notification dapat dijadwalkan apabila fitur tersedia.

Administrator harus memastikan recipient dan schedule benar.

## 15.6 Notification Monitoring

Administrator harus memeriksa notification delivery apabila terdapat laporan kegagalan.

---

# 16\. Document Administration

## 16.1 Document Management

Document Management digunakan untuk mengelola dokumen gereja.

Administrator dapat mengelola:

* Document metadata.

* File.

* Visibility.

* Download permission.

* Revision.

## 16.2 Document Upload

Administrator harus memastikan:

* Dokumen benar.

* Metadata benar.

* Visibility benar.

* Permission benar.

* File sesuai.

## 16.3 Document Visibility

Dokumen dapat memiliki visibility:

* Public.

* Private.

Dokumen private harus memiliki access control yang sesuai.

## 16.4 Document Revision

Dokumen dapat diperbarui dengan revision.

Dokumen yang diperbarui harus mempertahankan riwayat sesuai implementasi.

## 16.5 Document Numbering

Document numbering harus mengikuti configuration.

Nomor yang telah diterbitkan tidak boleh digunakan kembali.

---

# 17\. Reporting Administration

## 17.1 Reporting Overview

Reporting Administration digunakan untuk mendukung konfigurasi dan pengelolaan laporan.

## 17.2 Report Types

Laporan dapat mencakup:

* Members.

* Families.

* Ministries.

* Worship.

* Events.

* Administration.

* Finance.

* Content.

* CMS Users.

## 17.3 Report Export

Report dapat diekspor berdasarkan permission.

Format:

* PDF.

* XLSX.

* CSV.

## 17.4 Scheduled Report

Scheduled report dapat dikonfigurasi sesuai kebutuhan.

Scheduled report disimpan dalam CMS sesuai implementasi.

## 17.5 Export Governance

Administrator harus memastikan:

* Export memiliki tujuan.

* Permission sesuai.

* Data sensitif dilindungi.

* Export dapat ditelusuri.

---

# 18\. Audit Log Administration

## 18.1 Audit Log Overview

Audit Log digunakan untuk memantau aktivitas pengguna dan sistem.

Audit Log bersifat append-only.

## 18.2 Audit Log Review

Administrator dapat melakukan review terhadap:

* Login.

* Logout.

* Failed login.

* Administrative changes.

* Sensitive actions.

* Data changes.

* Export.

* System operations.

## 18.3 Audit Log Access

Akses detail audit log harus mengikuti permission.

Data sensitif tidak boleh ditampilkan secara bebas.

## 18.4 Audit Log Export

Export audit log hanya dapat dilakukan oleh pengguna yang memiliki permission.

Export harus tercatat.

---

# 19\. System Monitoring Administration

## 19.1 System Error Log

System Error Log digunakan untuk memantau error Production.

## 19.2 Error Log Review

Administrator teknis dapat:

* Melihat error.

* Filter error.

* Melihat statistics.

* Mengelompokkan error.

* Melakukan export.

## 19.3 Error Handling

Administrator harus:

1. Mengidentifikasi error.

2. Mengevaluasi severity.

3. Mengidentifikasi impact.

4. Melakukan escalation.

5. Memastikan tindakan perbaikan.

6. Memverifikasi hasil.

## 19.4 Error Log Security

Error log harus:

* Immutable.

* Tidak menyimpan secret secara tidak aman.

* Membatasi stack trace.

* Membatasi akses terhadap detail sensitif.

---

# 20\. Backup Administration

## 20.1 Backup Overview

Backup Administration digunakan untuk mengelola backup database Production.

Backup database dilakukan secara manual oleh Super Admin.

## 20.2 Create Backup

### Procedure

1. Buka Backup Management.

2. Periksa database dan environment.

3. Pastikan backup ditujukan untuk Production.

4. Pilih Create Backup.

5. Konfirmasi.

6. Tunggu proses.

7. Verifikasi status.

8. Catat backup.

## 20.3 Backup Verification

Backup harus diverifikasi.

Verification dapat mencakup:

* File availability.

* File integrity.

* Backup metadata.

* Backup timestamp.

* Restore test sesuai prosedur.

## 20.4 Backup Storage

Backup harus disimpan pada storage yang aman.

Backup tidak boleh:

* Dibagikan secara publik.

* Diletakkan pada lokasi yang tidak aman.

* Dikirim tanpa perlindungan.

* Diakses oleh pengguna yang tidak berwenang.

## 20.5 Backup Retention

Backup retention harus mengikuti kebijakan yang ditetapkan.

Administrator harus memastikan backup yang masih diperlukan untuk recovery tidak dihapus tanpa backup pengganti yang valid.

---

# 21\. Restore Administration

## 21.1 Restore Overview

Restore merupakan proses pemulihan database dari backup.

Restore memiliki risiko terhadap data operasional.

## 21.2 Restore Preparation

Sebelum restore:

* Identifikasi incident.

* Identifikasi backup.

* Verifikasi backup.

* Evaluasi data impact.

* Evaluasi downtime.

* Tentukan recovery plan.

* Pastikan approval.

* Persiapkan maintenance procedure.

## 21.3 Restore Procedure

1. Aktifkan maintenance procedure apabila diperlukan.

2. Pastikan backup yang digunakan.

3. Verifikasi backup.

4. Jalankan restore.

5. Verifikasi database.

6. Verifikasi data.

7. Jalankan smoke testing.

8. Pastikan application availability.

9. Dokumentasikan hasil.

## 21.4 Restore Governance

Restore tidak boleh dilakukan tanpa authorization.

Restore yang berdampak terhadap data Production harus mengikuti prosedur incident dan approval.

---

# 22\. Change Management

## 22.1 Change Request

Change Request digunakan untuk mengelola perubahan sistem.

Change request dapat mencakup:

* Feature request.

* Operational change.

* Technical change.

* Infrastructure change.

* Configuration change.

## 22.2 Change Request Workflow

Status Change Request:

* Submitted.

* Under Review.

* Approved.

* Rejected.

* Deferred.

* Implemented.

## 22.3 Change Responsibility

| Change Type | Responsibility |
| :---- | :---- |
| Technical Change | Super Admin |
| Operational Change | Admin Gereja |
| Cross-functional Change | Super Admin and Admin Gereja |

## 22.4 Change Review

Change review harus mempertimbangkan:

* Purpose.

* Impact.

* Scope.

* Risk.

* Technical feasibility.

* Operational impact.

* Security impact.

* Testing requirement.

## 22.5 Change Implementation

Change yang telah disetujui harus:

1. Memiliki scope.

2. Memiliki owner.

3. Memiliki implementation plan.

4. Memiliki testing.

5. Memiliki approval.

6. Memiliki implementation record.

---

# 23\. Production Deployment Administration

## 23.1 Deployment Governance

Production deployment harus melalui proses approval.

Approval:

* Super Admin.

* Admin Gereja.

## 23.2 Pre-Deployment Review

Administrator harus memeriksa:

* Release notes.

* Testing report.

* CI status.

* Defect status.

* Database migration.

* Deployment plan.

* Backup consideration.

* Rollback plan.

## 23.3 Deployment

Deployment dilakukan sesuai Deployment & Infrastructure Guide.

## 23.4 Post-Deployment Verification

Administrator harus memverifikasi:

* Application availability.

* Public website.

* CMS.

* Authentication.

* Database connectivity.

* API.

* Critical features.

* Error log.

## 23.5 Deployment Record

Setiap deployment harus memiliki record yang mencakup:

* Release version.

* Deployment date.

* Deployment owner.

* Approval.

* Changes.

* Testing result.

* Deployment result.

---

# 24\. Incident Management

## 24.1 Incident Overview

Incident merupakan kondisi yang mengganggu operasional, keamanan, availability, atau integritas sistem.

## 24.2 Incident Categories

Incident dapat mencakup:

* Application failure.

* Security incident.

* Data integrity issue.

* Database incident.

* Infrastructure failure.

* Unauthorized access.

* Email failure.

* Media storage failure.

## 24.3 Incident Response

Response dapat meliputi:

1. Incident identification.

2. Incident reporting.

3. Impact assessment.

4. Incident classification.

5. Containment.

6. Investigation.

7. Resolution.

8. Verification.

9. Documentation.

10. Post-incident review.

## 24.4 Incident Severity

| Severity | Description |
| :---- | :---- |
| Critical | Sistem utama tidak dapat digunakan atau terdapat risiko serius terhadap data maupun keamanan |
| High | Fitur penting terganggu secara signifikan |
| Medium | Gangguan terbatas dengan workaround |
| Low | Gangguan minor |

## 24.5 Incident Reporting

Incident report harus mencakup:

* Incident ID.

* Date.

* Reporter.

* Incident description.

* Affected system.

* Impact.

* Severity.

* Actions taken.

* Resolution.

* Follow-up.

## 24.6 Security Incident

Security incident harus ditangani dengan prioritas tinggi.

Administrator harus:

* Membatasi dampak.

* Melindungi data.

* Mengamankan akses.

* Mengumpulkan informasi yang relevan.

* Menghindari perubahan yang menghilangkan bukti.

* Melakukan escalation.

* Mendokumentasikan incident.

---

# 25\. Maintenance Administration

## 25.1 Maintenance Overview

Maintenance dilakukan untuk menjaga sistem tetap aman, stabil, dan sesuai kebutuhan.

## 25.2 Maintenance Activities

Maintenance dapat mencakup:

* Dependency updates.

* Security patches.

* Application updates.

* Database migration.

* Infrastructure changes.

* Backup verification.

* Performance review.

## 25.3 Maintenance Procedure

1. Tentukan scope.

2. Tentukan schedule.

3. Evaluasi impact.

4. Tentukan testing.

5. Tentukan approval.

6. Informasikan kepada pengguna apabila diperlukan.

7. Lakukan maintenance.

8. Verifikasi.

9. Dokumentasikan.

## 25.4 Maintenance Communication

Maintenance yang berdampak pada pengguna harus diinformasikan.

Informasi dapat mencakup:

* Schedule.

* Duration.

* Affected services.

* Impact.

* Completion status.

---

# 26\. Administrator Operational Checklist

## Daily

* Periksa status sistem.

* Periksa laporan error yang relevan.

* Periksa incident.

* Periksa notification delivery apabila diperlukan.

* Periksa laporan gangguan pengguna.

## Periodic

* Review user accounts.

* Review role assignments.

* Review permission.

* Review audit log.

* Review system error log.

* Verify backup.

* Review operational configuration.

* Review organization data.

* Review published content.

## Before Production Deployment

* Release candidate tersedia.

* CI berhasil.

* Testing report tersedia.

* Defect telah dievaluasi.

* Database migration telah ditinjau.

* Deployment plan tersedia.

* Backup consideration telah dilakukan.

* Rollback plan tersedia.

* Approval tersedia.

## After Production Deployment

* Application availability diverifikasi.

* Public website diverifikasi.

* CMS diverifikasi.

* Authentication diverifikasi.

* Critical workflow diverifikasi.

* Error log diperiksa.

* Release record dibuat.

* Pengguna terkait diinformasikan.

---

# 27\. Administrator Definition of Done

Administrative task dianggap selesai apabila:

1. Task sesuai tujuan.

2. Task dilakukan oleh pengguna yang berwenang.

3. Data atau konfigurasi telah diverifikasi.

4. Permission sesuai.

5. Tidak terdapat dampak yang tidak diinginkan.

6. Aktivitas tercatat apabila diperlukan.

7. Dokumentasi diperbarui apabila diperlukan.

8. Task dapat ditelusuri.

---

# 28\. Penutup

Administrator Manual menjadi panduan operasional bagi administrator GKJW Jemaat Mulyorejo Website & Church Management System.

Dokumen ini diharapkan membantu administrator menjalankan tanggung jawab secara konsisten, aman, terkontrol, dan sesuai dengan kebutuhan gereja.

Administrator harus mengikuti dokumentasi teknis, security specification, deployment guide, serta prosedur operasional lainnya yang berlaku.

Dokumen ini dapat diperbarui berdasarkan evaluasi sistem, perubahan teknologi, dan kebutuhan operasional.