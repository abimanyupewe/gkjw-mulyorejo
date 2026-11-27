# SECURITY SPECIFICATION

## GKJW Jemaat Mulyorejo Website & Church Management System

**Document Version:** 0.1  
**Document Status:** Draft  
**Document Owner:** Technical Team  
**Project:** GKJW Jemaat Mulyorejo Website & Church Management System  
**Approval Status:** Pending Approval

---

# 1\. Introduction

## 1.1 Purpose

Security Specification merupakan dokumen yang menetapkan persyaratan, kebijakan, dan kontrol keamanan untuk Website & Church Management System GKJW Jemaat Mulyorejo.

Dokumen ini menjadi acuan dalam merancang, mengimplementasikan, menguji, dan memelihara keamanan sistem.

## 1.2 Objectives

Dokumen ini bertujuan untuk:

* Melindungi data jemaat dan informasi gereja.

* Mencegah akses tidak sah.

* Menjaga confidentiality, integrity, dan availability sistem.

* Menetapkan authentication dan authorization requirements.

* Mengatur perlindungan data sensitif.

* Menetapkan security controls pada API dan application.

* Mengatur keamanan file dan dokumen.

* Mendukung auditability dan incident investigation.

## 1.3 Scope

Security Specification mencakup:

1. Security Principles.

2. Security Architecture.

3. Authentication.

4. Authorization.

5. Account Security.

6. Session Management.

7. Data Protection.

8. Privacy Requirements.

9. API Security.

10. Input Validation.

11. File Upload Security.

12. Application Security.

13. Database Security.

14. Infrastructure Security.

15. Audit Logging.

16. Backup Security.

17. Security Monitoring.

18. Incident Management.

19. Security Testing.

20. Security Governance.

## 1.4 Security Objectives

Keamanan sistem harus memenuhi tiga prinsip utama:

| Principle | Description |
| :---- | :---- |
| Confidentiality | Informasi hanya dapat diakses oleh pihak yang berwenang |
| Integrity | Informasi terlindungi dari perubahan yang tidak sah |
| Availability | Sistem dan informasi tersedia sesuai kebutuhan operasional |

---

# 2\. Security Principles

## 2.1 Security by Design

Security harus dipertimbangkan sejak tahap perancangan hingga deployment dan maintenance.

## 2.2 Least Privilege

Pengguna hanya diberikan permission yang diperlukan untuk menjalankan tanggung jawabnya.

## 2.3 Defense in Depth

Perlindungan sistem harus menggunakan beberapa lapisan kontrol keamanan, bukan bergantung pada satu mekanisme.

## 2.4 Privacy by Design

Pengumpulan dan pemrosesan data harus mempertimbangkan kebutuhan, tujuan, dan perlindungan privasi.

## 2.5 Secure Defaults

Konfigurasi awal sistem harus mengutamakan keamanan.

## 2.6 Separation of Duties

Aktivitas tertentu harus memisahkan pihak yang melakukan tindakan dan pihak yang melakukan verifikasi atau persetujuan apabila diperlukan.

## 2.7 Accountability

Aktivitas penting harus memiliki audit trail yang dapat digunakan untuk evaluasi dan investigasi.

## 2.8 Fail Secure

Ketika terjadi kegagalan pada mekanisme keamanan, sistem harus menghindari pemberian akses yang tidak sah.

---

# 3\. Security Architecture

## 3.1 Application Architecture

Sistem menggunakan Modular Monolith dengan pendekatan separation of concerns.

Security controls harus diterapkan pada setiap layer:

| Layer | Security Responsibility |
| :---- | :---- |
| Presentation | Secure interaction dan protection terhadap client-side exposure |
| Application | Authentication context, authorization, dan business rules |
| Domain | Business constraints dan data integrity |
| Infrastructure | Secure database access dan external integrations |

## 3.2 Security Boundaries

Security boundaries harus diterapkan pada:

* Public website.

* CMS.

* API endpoints.

* Database.

* File storage.

* External services.

* Production infrastructure.

## 3.3 Public and Private Access

Public website dapat menyediakan informasi yang memang ditetapkan untuk publik.

CMS dan internal resources harus dilindungi menggunakan authentication dan authorization.

Public access tidak boleh secara otomatis memberikan akses terhadap internal resources.

---

# 4\. Authentication Security

## 4.1 General Requirements

Authentication digunakan untuk memverifikasi identitas pengguna sebelum mengakses protected resources.

Sistem menggunakan Auth.js sebagai authentication framework berdasarkan technology stack yang telah direncanakan. Versi dan compatibility harus diverifikasi sebelum implementasi final.

## 4.2 Account Provisioning

Ketentuan:

* Tidak tersedia public registration.

* Account hanya dapat dibuat atau diundang oleh Super Admin dan Admin Gereja.

* Username dibuat berdasarkan dua kata pertama nama pengguna.

* Username dapat memperoleh suffix apabila terjadi collision.

* Aktivasi account dilakukan melalui email.

* Pengguna menetapkan password sendiri melalui proses aktivasi.

* Login mendukung username atau email.

## 4.3 Password Security

Password harus:

* Disimpan dalam bentuk hash menggunakan mekanisme password hashing yang aman.

* Tidak disimpan sebagai plaintext.

* Tidak ditampilkan dalam logs.

* Tidak dikirim melalui notification.

* Dilindungi dari brute-force attempts.

* Mengikuti password policy yang ditetapkan sebelum production launch.

Password reset harus menggunakan mekanisme verifikasi yang aman melalui email.

## 4.4 Login Protection

Sistem harus menerapkan:

* Rate limiting pada login.

* Protection terhadap brute-force attempts.

* Validation terhadap authentication credentials.

* Generic authentication error messages yang tidak mengungkap keberadaan account secara tidak perlu.

* Logging terhadap authentication success dan failure.

## 4.5 Account Activation

Account activation harus menggunakan verification mechanism yang aman.

Activation link atau token harus memiliki masa berlaku dan tidak boleh digunakan kembali setelah berhasil diproses.

## 4.6 Account Recovery

Account recovery harus:

* Menggunakan email yang terdaftar.

* Memiliki verification mechanism.

* Memiliki expiration.

* Tidak mengungkap password lama.

* Mencatat aktivitas recovery yang relevan.

---

# 5\. Authorization & Access Control

## 5.1 General

Authorization menentukan apakah pengguna memiliki permission untuk melakukan action tertentu.

Setiap protected operation harus melalui server-side authorization.

## 5.2 CMS Roles

Sistem memiliki role berikut:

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

Public visitors tidak memiliki CMS access.

## 5.3 Role Management

Ketentuan:

* Satu pengguna dapat memiliki lebih dari satu role.

* Super Admin dan Admin Gereja dapat mengelola dynamic roles dan permissions sesuai kewenangannya.

* Super Admin harus memiliki protection terhadap perubahan yang dapat menyebabkan kehilangan seluruh technical authority.

* Role tidak boleh secara otomatis memberikan permission di luar definisinya.

* Dashboard configuration tidak memberikan authorization.

## 5.4 Permission Model

Authorization menggunakan action-level permission.

Contoh action:

* View.

* Create.

* Update.

* Delete.

* Approve.

* Verify.

* Export.

* Manage.

Permission harus diperiksa pada server untuk setiap protected action.

## 5.5 Finance Access Control

Finance module memiliki pembatasan akses khusus.

Ketentuan:

* Bendahara Komisi mengelola transaksi komisinya sendiri.

* Bendahara Komisi dapat melihat laporan komisi lain sesuai kebijakan.

* Bendahara Umum memiliki centralized finance responsibility.

* Transaksi harus melalui verification workflow.

* Pengguna yang membuat transaksi tidak boleh menjadi satu-satunya pihak yang memverifikasi transaksi tersebut.

* Approved transactions tidak dapat diubah secara langsung.

## 5.6 Sensitive Data Access

Data sensitif harus memiliki access restrictions.

Contohnya:

* NIK.

* Informasi keluarga.

* Informasi administrasi gereja.

* Data keuangan.

* Dokumen internal.

* Authentication information.

NIK tidak boleh ditampilkan secara default dan tidak boleh disertakan dalam member export standar.

---

# 6\. Account & Session Security

## 6.1 Session Management

Sistem harus memiliki session management yang aman.

Ketentuan:

* Session harus memiliki expiration.

* Idle timeout direncanakan selama 30 menit dan dapat dikonfigurasi.

* Session harus divalidasi pada server.

* Logout harus mengakhiri session.

* Session tidak boleh dapat digunakan setelah invalidation.

* Session handling harus mengikuti security capabilities authentication framework.

## 6.2 Device and Login History

Sistem harus mempertimbangkan pencatatan:

* Login history.

* Device information yang relevan.

* Login timestamps.

* Authentication result.

* Logout activity.

Informasi tersebut hanya boleh diakses oleh pihak yang memiliki permission.

## 6.3 Session Protection

Session credentials harus dilindungi dari unauthorized access.

Cookie-based sessions harus menggunakan security attributes yang sesuai, termasuk:

* HttpOnly.

* Secure.

* SameSite.

CSRF protection harus diterapkan sesuai authentication architecture.

## 6.4 Session Expiration

Session harus berakhir ketika:

* Idle timeout tercapai.

* Pengguna melakukan logout.

* Session di-invalidasi.

* Security-related invalidation diperlukan.

---

# 7\. Data Protection

## 7.1 Data Classification

Data harus dikategorikan berdasarkan tingkat sensitivitas.

| Classification | Description | Example |
| :---- | :---- | :---- |
| Public | Informasi yang memang ditujukan untuk publik | Jadwal ibadah, berita |
| Internal | Informasi operasional gereja | Data kegiatan internal |
| Confidential | Informasi yang dibatasi berdasarkan permission | Data jemaat, administrasi |
| Highly Sensitive | Informasi dengan risiko tinggi apabila terekspos | NIK, credentials, informasi finansial tertentu |

Klasifikasi final harus menjadi acuan dalam pengaturan access control dan data handling.

## 7.2 Data Minimization

Sistem hanya boleh mengumpulkan data yang diperlukan untuk tujuan operasional dan fungsional.

## 7.3 Data Integrity

Sistem harus menjaga data dari perubahan yang tidak sah.

Kontrol dapat mencakup:

* Database constraints.

* Transaction management.

* Authorization.

* Validation.

* Audit logging.

* Controlled update operations.

## 7.4 Data Retention

Data retention policy harus ditetapkan berdasarkan jenis data.

Ketentuan:

* Data tidak boleh disimpan tanpa tujuan yang jelas.

* Retention period harus ditentukan.

* Deletion harus mempertimbangkan legal, operational, dan historical requirements.

* Audit records harus mengikuti retention policy tersendiri.

* Backup retention harus dikelola secara terpisah.

## 7.5 Sensitive Data Handling

Sensitive data harus:

* Memiliki access restrictions.

* Tidak ditampilkan secara default apabila tidak diperlukan.

* Tidak dimasukkan ke dalam logs.

* Tidak disertakan dalam notification tanpa kebutuhan.

* Tidak diekspor tanpa permission.

* Dilindungi selama storage dan transmission.

---

# 8\. Privacy Requirements

## 8.1 General

Sistem harus menjaga privasi data jemaat dan pengguna.

## 8.2 Privacy Principles

Implementasi harus mempertimbangkan:

* Data minimization.

* Purpose limitation.

* Transparency.

* Access restriction.

* Appropriate retention.

* Privacy by default.

## 8.3 Member Privacy

Ketentuan:

* Data anggota hanya dapat diakses melalui CMS sesuai permission.

* NIK memiliki pembatasan khusus.

* Informasi keluarga harus mengikuti access policy.

* Data anggota yang telah meninggal tidak boleh diubah statusnya tanpa konfirmasi Pelayan Duka.

* Data anggota yang pindah harus mempertahankan historical records sesuai kebijakan sistem.

## 8.4 Minor Data Protection

Data anak dan anggota di bawah umur harus mendapatkan perlindungan khusus.

Ketentuan:

* Pengumpulan data harus sesuai kebutuhan.

* Informasi tidak boleh ditampilkan kepada publik tanpa dasar dan persetujuan yang sesuai.

* Foto anak harus memperhatikan persetujuan wali.

* Public exposure harus dibatasi.

## 8.5 Photo and Media Privacy

Foto anggota harus memiliki visibility settings.

Public publication harus mempertimbangkan consent.

Sensitive documents tidak boleh menggunakan public storage.

---

# 9\. API Security

## 9.1 General

Seluruh protected API endpoints harus memiliki security controls yang sesuai.

## 9.2 Authentication

API harus memverifikasi authentication context pada server.

Public endpoints harus ditetapkan secara eksplisit.

## 9.3 Authorization

Setiap protected operation harus memeriksa permission.

API tidak boleh mengandalkan frontend visibility sebagai authorization control.

## 9.4 Input Validation

Request harus divalidasi menggunakan Zod.

Validasi harus mencakup:

* Request body.

* Query parameters.

* Path parameters.

* Data types.

* Input formats.

* Business constraints.

## 9.5 Rate Limiting

Rate limiting wajib diterapkan.

Baseline policy:

* Public endpoints: IP-based rate limiting.

* Authenticated endpoints: User ID-based rate limiting.

* Endpoint-specific configuration.

* Temporary blocking apabila diperlukan.

* HTTP 429 untuk excessive requests.

## 9.6 CSRF Protection

CSRF protection wajib diterapkan pada cookie/session-based authentication untuk operasi yang mengubah data.

## 9.7 API Error Security

Error response tidak boleh mengungkap:

* Stack traces.

* Database details.

* Internal paths.

* Secrets.

* Authentication tokens.

* Sensitive business information.

## 9.8 API Documentation Access

OpenAPI dan Scalar digunakan untuk API documentation.

Internal API documentation harus dibatasi kepada developer atau pihak yang berwenang.

---

# 10\. Input Validation & Application Security

## 10.1 Input Validation

Seluruh input harus dianggap sebagai untrusted data.

Input validation harus dilakukan pada server.

## 10.2 Injection Prevention

Database queries harus menggunakan safe query mechanisms.

Developer harus menghindari unsafe query construction dan uncontrolled raw SQL.

## 10.3 Cross-Site Scripting

Application harus mencegah unsafe rendering dan script injection.

User-generated content harus diproses sesuai kebutuhan sebelum ditampilkan.

## 10.4 Cross-Site Request Forgery

Data-changing operations harus dilindungi dari CSRF sesuai authentication architecture.

## 10.5 Security Headers

Application harus menerapkan security headers yang sesuai:

* Content-Security-Policy.

* X-Content-Type-Options.

* Referrer-Policy.

* Permissions-Policy.

* Frame protection.

## 10.6 Error Disclosure

Error messages kepada pengguna harus memberikan informasi yang cukup tanpa mengungkap internal implementation details.

---

# 11\. File Upload Security

## 11.1 General

File upload harus memiliki validation dan security checks sebelum file dapat digunakan.

## 11.2 File Validation

Setiap uploaded file harus diperiksa berdasarkan:

* File extension.

* MIME type.

* File size.

* File category.

* File content apabila diperlukan.

Validation harus dilakukan pada server dan tidak boleh hanya bergantung pada browser.

## 11.3 File Naming

Uploaded files harus menggunakan server-generated filenames atau identifier yang aman.

Original filename tidak boleh digunakan sebagai satu-satunya storage identifier.

## 11.4 Malware Scanning

Malware scanning merupakan persyaratan wajib.

Ketentuan:

* File harus melalui scanning.

* File yang belum diperiksa tidak boleh tersedia untuk penggunaan normal.

* File yang terindikasi berbahaya harus ditolak atau dikarantina.

* Scanning harus mempertimbangkan dokumen PDF, DOCX, dan XLSX.

* File scanning failure harus ditangani secara aman.

## 11.5 Storage Security

Ketentuan:

* Public media dapat menggunakan Cloudinary sesuai konfigurasi.

* Sensitive documents harus menggunakan private storage.

* Executable files tidak diperbolehkan.

* Storage access harus mengikuti authorization.

* File download harus memeriksa permission.

* File upload harus mengikuti category-specific policy.

## 11.6 Media Access

Public media dan private documents harus dipisahkan.

Public URL tidak boleh digunakan untuk menyimpan dokumen yang bersifat confidential atau highly sensitive.

---

# 12\. Database Security

## 12.1 General

Database security harus menjaga confidentiality, integrity, dan availability data.

## 12.2 Database Access

Ketentuan:

* Database access harus dibatasi.

* Credentials harus disimpan secara aman.

* Database connection harus menggunakan encryption.

* Development, Staging, dan Production harus terpisah.

* Production access harus dibatasi.

* Database access tidak boleh dibuka tanpa kebutuhan.

## 12.3 Database Credentials

Database credentials:

* Tidak boleh hardcoded.

* Tidak boleh di-commit.

* Tidak boleh diekspos ke client.

* Harus dipisahkan per environment.

* Harus dirotasi apabila diperlukan.

## 12.4 Database Integrity

Data integrity harus dijaga melalui:

* Constraints.

* Relationships.

* Transactions.

* Validation.

* Controlled migrations.

* Appropriate access controls.

## 12.5 Database Migration Security

Production migration harus melalui controlled process.

Destructive migration harus memiliki impact evaluation dan backup/recovery consideration.

---

# 13\. Infrastructure & Environment Security

## 13.1 Environment Separation

Development, Staging, dan Production harus terpisah.

Production credentials dan data tidak boleh digunakan secara sembarangan pada environment lain.

## 13.2 Hosting Security

Application hosting menggunakan Vercel dan database hosting menggunakan Neon sesuai technology stack.

Security configuration harus mempertimbangkan kemampuan dan fitur platform yang digunakan.

## 13.3 TLS

Communication antara client dan application harus menggunakan HTTPS.

Database connections dan external service connections harus menggunakan secure transport apabila didukung.

## 13.4 Environment Configuration

Environment variables harus:

* Disimpan secara aman.

* Dipisahkan per environment.

* Tidak di-commit.

* Tidak diekspos kepada browser apabila mengandung secrets.

* Divalidasi saat application initialization.

## 13.5 Access Management

Access terhadap hosting, database, storage, dan repository harus dibatasi berdasarkan responsibility.

---

# 14\. Audit Logging

## 14.1 General

Audit logging digunakan untuk mencatat aktivitas penting yang memengaruhi data, security, dan operational accountability.

## 14.2 Audit Events

Audit logging harus mencakup:

* Login success.

* Login failure.

* Logout.

* Account management.

* Role changes.

* Permission changes.

* Member data changes.

* Financial activities.

* Administrative records.

* Document activities.

* Data exports.

* Important configuration changes.

## 14.3 Audit Log Integrity

Audit logs harus:

* Append-only.

* Tidak dapat diubah secara langsung melalui normal application operations.

* Memiliki access restrictions.

* Memiliki timestamp.

* Memiliki actor information apabila tersedia.

* Memiliki action information.

* Memiliki resource reference.

* Memiliki change details sesuai kebutuhan.

Database-level enforcement harus dipertimbangkan untuk mendukung immutability.

## 14.4 Audit Log Access

Seluruh role dapat memiliki akses untuk melihat audit log sesuai kebijakan yang ditetapkan, dengan pembatasan terhadap sensitive details.

## 14.5 Audit Log Export

Super Admin dan Admin Gereja dapat melakukan export sesuai permission.

Export activity harus dicatat sebagai audit event.

---

# 15\. Backup Security

## 15.1 General

Backup harus melindungi data dari kehilangan, kerusakan, dan unauthorized access.

## 15.2 Database Backup

Ketentuan:

* Manual Production database backup hanya dapat dilakukan oleh Super Admin.

* Backup harus dienkripsi.

* Backup harus memiliki access restrictions.

* Backup activity harus dicatat.

* Restore harus melalui controlled process.

* Restore harus mempertimbangkan data integrity.

## 15.3 Media and Document Backup

Media dan document backup direncanakan secara otomatis setiap minggu.

Backup failure harus menghasilkan notification kepada pihak yang berwenang.

## 15.4 Backup Retention

Retention policy harus mempertimbangkan:

* Backup age.

* Storage capacity.

* Recovery requirements.

* Data retention requirements.

Backup terakhir yang valid tidak boleh dihapus sebelum tersedia pengganti yang dapat diverifikasi.

## 15.5 Restore Security

Restore process harus:

1. Memverifikasi backup.

2. Memperoleh authorization.

3. Meminta confirmation.

4. Mengaktifkan maintenance mode apabila diperlukan.

5. Melakukan restore.

6. Memeriksa integrity.

7. Mencatat aktivitas restore.

---

# 16\. Security Monitoring

## 16.1 General

Security monitoring digunakan untuk mengidentifikasi aktivitas tidak normal dan potential security incidents.

## 16.2 Monitoring Scope

Monitoring harus mempertimbangkan:

* Authentication failures.

* Repeated failed requests.

* Rate limit violations.

* Unauthorized access attempts.

* Application errors.

* Critical system failures.

* Sensitive administrative actions.

## 16.3 Production Monitoring

Production System Error Log digunakan untuk monitoring application errors.

System Error Log harus menjaga sensitive diagnostics agar hanya dapat diakses oleh pihak yang berwenang.

## 16.4 Notification

Critical security events dapat memerlukan notification atau escalation.

Notification policy harus mempertimbangkan severity, urgency, dan responsible authority.

---

# 17\. Security Incident Management

## 17.1 General

Security incident management digunakan untuk menangani kejadian yang dapat mengancam confidentiality, integrity, atau availability sistem.

## 17.2 Incident Examples

Contoh potential security incidents:

* Unauthorized account access.

* Credential exposure.

* Sensitive data exposure.

* Unauthorized data modification.

* Suspicious file upload.

* Malware detection.

* Database compromise.

* Service disruption.

* Abnormal access patterns.

## 17.3 Incident Response

Incident response harus mempertimbangkan:

1. Identification.

2. Reporting.

3. Initial assessment.

4. Containment.

5. Investigation.

6. Recovery.

7. Verification.

8. Documentation.

9. Post-incident evaluation.

## 17.4 Incident Authority

Technical investigation dan containment berada pada technical authority.

Operational communication dan organizational coordination dilakukan bersama Admin Gereja sesuai dampak incident.

## 17.5 Incident Documentation

Incident record harus mencakup:

* Incident description.

* Detection time.

* Affected system.

* Impact.

* Severity.

* Actions taken.

* Recovery status.

* Follow-up actions.

---

# 18\. Security Testing

## 18.1 General

Security testing harus dilakukan selama development dan sebelum production release sesuai risk dan scope perubahan.

## 18.2 Testing Scope

Security testing harus mempertimbangkan:

* Authentication.

* Authorization.

* Session management.

* Input validation.

* API access control.

* Rate limiting.

* CSRF protection.

* File upload.

* Sensitive data exposure.

* Database access.

* Security configuration.

* Dependency vulnerabilities.

## 18.3 Security Validation

Setiap security-related change harus melalui review dan testing yang sesuai.

## 18.4 Vulnerability Management

Security findings harus:

* Dicatat.

* Dievaluasi.

* Diprioritaskan.

* Ditangani.

* Diuji kembali setelah remediation.

Severity dan remediation priority harus ditetapkan berdasarkan risk assessment.

---

# 19\. Security Governance

## 19.1 General

Security governance mengatur tanggung jawab, approval, dan pengawasan terhadap keamanan sistem.

## 19.2 Super Admin

Super Admin bertanggung jawab terhadap:

* Technical security configuration.

* Infrastructure access.

* Production security oversight.

* Backup authorization.

* Technical incident handling.

* Security-related technical changes.

## 19.3 Admin Gereja

Admin Gereja bertanggung jawab terhadap:

* Operational data handling.

* User access needs.

* Operational incident coordination.

* Review terhadap kebutuhan keamanan operasional.

* Approval sesuai organizational governance.

## 19.4 Developer

Developer bertanggung jawab terhadap:

* Secure coding.

* Input validation.

* Authorization implementation.

* Security testing.

* Dependency evaluation.

* Secret protection.

* Security issue reporting.

## 19.5 Security Change Management

Security-related changes harus melalui:

* Risk assessment.

* Technical review.

* Testing.

* Documentation.

* Approval sesuai governance.

* Controlled deployment.

## 19.6 Security Review

Security Specification harus dievaluasi ketika terdapat perubahan signifikan pada:

* Application architecture.

* Authentication.

* Authorization.

* Data classification.

* Infrastructure.

* External integrations.

* Security incidents.

* Applicable requirements.

---

# END OF SECURITY SPECIFICATION

**GKJW Jemaat Mulyorejo Website & Church Management System**

**Version 0.1 — Draft**