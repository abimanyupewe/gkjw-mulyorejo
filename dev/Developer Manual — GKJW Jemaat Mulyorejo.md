# DEVELOPER MANUAL

## GKJW Jemaat Mulyorejo Website & Church Management System

**Versi Dokumen:** Draft 0.1  
**Status:** Draft  
**Jenis Dokumen:** Technical Documentation

---

# 1\. Pendahuluan

## 1.1 Tujuan

Developer Manual merupakan panduan teknis bagi developer dalam memahami, menyiapkan, menjalankan, mengembangkan, menguji, dan memelihara GKJW Jemaat Mulyorejo Website & Church Management System.

Dokumen ini menyediakan petunjuk praktis mengenai development environment, struktur project, coding standards, database, API, testing, Git workflow, dan troubleshooting.

## 1.2 Ruang Lingkup

Developer Manual mencakup:

* Development environment setup.

* Project structure.

* Application architecture.

* Development workflow.

* Coding standards.

* Database development.

* API development.

* Authentication dan authorization.

* Testing.

* Git workflow.

* Debugging.

* Troubleshooting.

* Documentation maintenance.

## 1.3 Target Pengguna

Dokumen ditujukan kepada:

* Developer.

* Technical Reviewer.

* Super Admin dengan tanggung jawab teknis.

---

# 2\. Technology Stack

## 2.1 Core Technology

| Technology | Usage |
| :---- | :---- |
| Next.js | Application framework |
| React | UI framework |
| TypeScript | Programming language |
| Tailwind CSS | Styling |
| shadcn/ui | UI components |
| PostgreSQL | Database |
| Neon | Database hosting |
| Prisma | ORM |
| Zod | Data validation |
| Auth.js | Authentication |
| Cloudinary | Media storage |
| Resend | Email service |
| Git | Version control |
| GitHub | Repository management |
| Vitest | Unit testing |
| Playwright | E2E testing |
| Vercel | Hosting |

Versi teknologi harus disesuaikan dengan dependency yang telah disepakati pada repository.

---

# 3\. Development Environment Setup

## 3.1 Development Requirements

Developer harus memiliki:

* Node.js dengan versi yang ditetapkan project.

* Package manager yang digunakan project.

* Git.

* Code editor.

* PostgreSQL access melalui Development Database.

* GitHub access.

* Environment configuration.

Tools tambahan dapat digunakan sesuai kebutuhan, seperti:

* DBeaver.

* Postman.

* Bruno.

* Browser Developer Tools.

## 3.2 Repository Setup

Developer harus memiliki akses terhadap repository GitHub.

Langkah setup:

1. Clone repository.

2. Masuk ke project directory.

3. Install dependencies.

4. Konfigurasi environment variables.

5. Setup database connection.

6. Jalankan database migration.

7. Jalankan development server.

Contoh:

git clone \<repository-url\>  
cd \<project-directory\>

## 3.3 Dependency Installation

Instalasi dependency dilakukan menggunakan package manager yang telah ditentukan project.

Contoh:

npm install

Developer tidak boleh mengganti package manager secara sembarangan karena dapat memengaruhi dependency resolution dan lock file.

## 3.4 Environment Configuration

Developer harus membuat konfigurasi lokal berdasarkan .env.example.

Contoh:

cp .env.example .env

Kemudian isi environment variables sesuai Development Environment.

Environment variables yang diperlukan dapat mencakup:

DATABASE\_URL=

AUTH\_SECRET=  
AUTH\_URL=

RESEND\_API\_KEY=

CLOUDINARY\_CLOUD\_NAME=  
CLOUDINARY\_API\_KEY=  
CLOUDINARY\_API\_SECRET=

NEXT\_PUBLIC\_APP\_URL=

Nilai konfigurasi harus berasal dari environment Development yang telah disediakan.

Developer tidak boleh menggunakan credential Production.

## 3.5 Database Setup

Database Development harus tersedia sebelum aplikasi dijalankan.

Langkah:

1. Pastikan database dapat diakses.

2. Verifikasi DATABASE\_URL.

3. Jalankan Prisma validation.

4. Jalankan migration.

5. Jalankan seed apabila tersedia.

Contoh:

npx prisma validate  
npx prisma migrate dev

Jika project memiliki seed script:

npx prisma db seed

Seed data harus berupa data dummy.

## 3.6 Running Application

Setelah konfigurasi selesai:

npm run dev

Developer dapat mengakses aplikasi melalui local development URL yang disediakan Next.js.

## 3.7 Development Setup Verification

Setup dianggap berhasil apabila:

* Dependencies berhasil diinstal.

* Environment variables telah dikonfigurasi.

* Database dapat diakses.

* Prisma validation berhasil.

* Migration berhasil.

* Application berhasil dijalankan.

* Public website dapat diakses.

* CMS dapat diakses sesuai authentication.

* Tidak terdapat error kritis saat startup.

---

# 4\. Project Architecture

## 4.1 Architecture Overview

Sistem menggunakan Modular Monolith Architecture.

Dalam pendekatan ini, aplikasi berada dalam satu codebase tetapi domain dan module memiliki pembagian tanggung jawab yang jelas.

Modul dapat mencakup:

* Authentication.

* User Management.

* Member Management.

* Family Management.

* Organization Management.

* Ministry Management.

* Worship Management.

* Event Management.

* Administration.

* Finance.

* Content Management.

* Document Management.

* Notification.

* Reporting.

* Audit Log.

* System Monitoring.

## 4.2 Architectural Layers

Sistem mengikuti pembagian layer:

**Presentation → Application → Domain → Infrastructure**

### Presentation Layer

Presentation Layer bertanggung jawab terhadap:

* UI.

* User interaction.

* Form.

* Component.

* Page.

* Client-side validation.

* Data presentation.

### Application Layer

Application Layer bertanggung jawab terhadap:

* Use case.

* Application workflow.

* Business process orchestration.

* Coordination antar-domain.

### Domain Layer

Domain Layer bertanggung jawab terhadap:

* Business rules.

* Domain entities.

* Business validation.

* Domain logic.

### Infrastructure Layer

Infrastructure Layer bertanggung jawab terhadap:

* Database.

* Prisma.

* External services.

* Email service.

* Media storage.

* API integration.

## 4.3 Layer Dependency

Ketentuan:

* Presentation tidak boleh menjadi tempat utama business logic.

* Application layer mengatur use case.

* Domain layer tidak bergantung pada UI.

* Infrastructure mengimplementasikan kebutuhan teknis.

* Business rules tidak boleh tersebar secara tidak konsisten.

* Database access tidak boleh dilakukan secara bebas dari semua layer.

---

# 5\. Project Structure

## 5.1 Recommended Project Structure

Struktur berikut menjadi rekomendasi organisasi project.

src/  
├── app/  
│   ├── (public)/  
│   ├── (cms)/  
│   ├── api/  
│   │   └── v1/  
│   ├── layout.tsx  
│   └── page.tsx  
│  
├── components/  
│   ├── ui/  
│   ├── shared/  
│   └── layout/  
│  
├── modules/  
│   ├── auth/  
│   ├── users/  
│   ├── members/  
│   ├── families/  
│   ├── organization/  
│   ├── ministries/  
│   ├── worship/  
│   ├── events/  
│   ├── administration/  
│   ├── finance/  
│   ├── content/  
│   ├── documents/  
│   ├── notifications/  
│   ├── reports/  
│   ├── audit/  
│   └── system/  
│  
├── lib/  
│   ├── auth/  
│   ├── database/  
│   ├── validation/  
│   ├── utilities/  
│   └── configuration/  
│  
├── infrastructure/  
│   ├── database/  
│   ├── email/  
│   ├── storage/  
│   └── external-services/  
│  
├── hooks/  
├── types/  
└── middleware.ts

prisma/  
├── schema.prisma  
├── migrations/  
└── seed.ts

tests/  
├── unit/  
├── integration/  
└── e2e/

public/  
docs/

Struktur aktual dapat disesuaikan selama konsistensi modularitas dan tanggung jawab tetap terjaga.

## 5.2 Module Organization

Setiap module sebaiknya memiliki pembagian yang sesuai dengan kompleksitasnya.

Contoh:

modules/  
└── members/  
    ├── components/  
    ├── schemas/  
    ├── services/  
    ├── repositories/  
    ├── actions/  
    ├── types/  
    └── utilities/

Tidak semua module harus menggunakan seluruh struktur tersebut.

Struktur harus disesuaikan dengan kompleksitas dan kebutuhan modul.

---

# 6\. Coding Standards

## 6.1 General Principles

Developer harus mengikuti prinsip:

* Readability.

* Maintainability.

* Consistency.

* Reusability.

* Type safety.

* Separation of concerns.

* Minimal duplication.

## 6.2 TypeScript

TypeScript digunakan untuk menjaga type safety.

Ketentuan:

* Hindari penggunaan any tanpa alasan yang jelas.

* Gunakan type atau interface sesuai kebutuhan.

* Hindari type assertion berlebihan.

* Gunakan tipe data yang sesuai dengan domain.

* Validasi input eksternal.

## 6.3 Naming Convention

| Type | Convention | Example |
| :---- | :---- | :---- |
| Variable | camelCase | memberData |
| Function | camelCase | createMember() |
| Component | PascalCase | MemberTable |
| Type | PascalCase | MemberFormData |
| Interface | PascalCase | MemberRepository |
| Constant | Uppercase | MAX\_UPLOAD\_SIZE |
| File component | PascalCase atau project convention | MemberForm.tsx |
| Utility file | kebab-case atau project convention | date-utils.ts |

Convention harus konsisten dalam repository.

## 6.4 Component Standards

Component harus:

* Memiliki tanggung jawab yang jelas.

* Dapat digunakan kembali apabila relevan.

* Tidak mengandung business logic kompleks.

* Memiliki props yang terdefinisi.

* Mengikuti UI design system.

## 6.5 Function Standards

Function harus:

* Memiliki tujuan jelas.

* Menghindari terlalu banyak tanggung jawab.

* Menghindari duplikasi.

* Memiliki error handling yang tepat.

* Memiliki input dan output yang jelas.

## 6.6 Code Formatting

Code formatting menggunakan formatter dan linting yang telah ditentukan project.

Developer harus menjalankan lint sebelum mengirim Pull Request.

---

# 7\. UI Development

## 7.1 UI Standards

UI development harus mengikuti:

* UI design system.

* Responsive design.

* Accessibility considerations.

* Consistent spacing.

* Consistent typography.

* Consistent color usage.

* Component reuse.

## 7.2 UI Component

shadcn/ui digunakan sebagai basis reusable UI components.

Component yang telah digunakan secara konsisten tidak boleh dibuat ulang tanpa alasan.

## 7.3 Tailwind CSS

Tailwind CSS digunakan untuk styling.

Ketentuan:

* Gunakan utility classes secara konsisten.

* Hindari inline style yang tidak diperlukan.

* Hindari duplikasi class berlebihan.

* Gunakan shared component untuk pola UI berulang.

* Responsive behavior harus dipertimbangkan.

## 7.4 Form Standards

Form harus memiliki:

* Label.

* Input validation.

* Error message.

* Loading state.

* Submission feedback.

* Disabled state apabila diperlukan.

* Confirmation pada tindakan berisiko.

## 7.5 UI States

Developer harus memperhatikan:

* Loading.

* Empty state.

* Success state.

* Error state.

* Disabled state.

* Unauthorized state.

* Not found state.

---

# 8\. Database Development

## 8.1 Database Technology

Database menggunakan PostgreSQL dengan Prisma sebagai ORM.

## 8.2 Prisma Schema

Schema database didefinisikan pada Prisma schema.

Schema harus mencakup:

* Model.

* Field.

* Relation.

* Constraint.

* Index.

* Enum apabila diperlukan.

## 8.3 Schema Development

Perubahan database harus dilakukan melalui Prisma migration.

Workflow:

1. Update Prisma schema.

2. Review schema.

3. Generate migration.

4. Jalankan migration Development.

5. Verifikasi database.

6. Verifikasi application behavior.

7. Jalankan testing.

## 8.4 Migration

Contoh:

npx prisma migrate dev \--name add\_member\_status

Migration harus memiliki nama yang menjelaskan perubahan.

## 8.5 Prisma Client

Prisma Client harus di-generate setelah perubahan schema yang memerlukan perubahan client.

Contoh:

npx prisma generate

## 8.6 Database Seed

Seed digunakan untuk kebutuhan data awal atau dummy data.

Seed tidak boleh menggunakan data sensitif tanpa prosedur yang sesuai.

Seed harus dapat dijalankan secara terkontrol.

## 8.7 Database Rules

* UUID digunakan sebagai primary key pada entity yang sesuai.

* Business ID dapat digunakan sebagai identifier bisnis.

* Foreign key harus sesuai.

* Index harus dipertimbangkan untuk query penting.

* Soft delete digunakan apabila dibutuhkan oleh domain.

* Historical records dipertahankan sesuai requirement.

* Financial records yang telah disetujui tidak boleh diubah secara langsung.

* Audit log tidak boleh dimodifikasi secara bebas.

---

# 9\. API Development

## 9.1 API Architecture

API menggunakan REST dengan JSON.

API menggunakan versioning.

Format endpoint:

/api/v1/\<resource\>

Contoh:

/api/v1/members  
/api/v1/events  
/api/v1/ministries  
/api/v1/finance

## 9.2 API Standards

API harus:

* Menggunakan HTTP methods secara tepat.

* Memiliki validation.

* Memiliki authentication apabila diperlukan.

* Memiliki authorization.

* Memiliki error handling.

* Memiliki response format konsisten.

* Memiliki logging yang sesuai.

* Menghindari sensitive information.

## 9.3 HTTP Methods

| Method | Purpose |
| :---- | :---- |
| GET | Retrieve data |
| POST | Create data |
| PUT | Replace resource |
| PATCH | Update resource |
| DELETE | Delete resource |

Penggunaan method harus disesuaikan dengan kebutuhan API dan semantik resource.

## 9.4 Input Validation

Input API harus divalidasi menggunakan Zod atau mekanisme validation yang telah ditetapkan.

Validation harus mencakup:

* Required fields.

* Data type.

* Format.

* Length.

* Business constraints.

* Authorization constraints.

## 9.5 API Error Handling

API harus menghasilkan error response yang konsisten.

Contoh struktur:

{  
  "success": **false**,  
  "message": "Request failed",  
  "code": "VALIDATION\_ERROR"  
}

Response tidak boleh mengekspos:

* Database credentials.

* Internal stack trace kepada pengguna umum.

* Secret.

* Sensitive application information.

## 9.6 API Documentation

API yang tersedia harus didokumentasikan menggunakan OpenAPI.

API documentation dapat ditampilkan melalui Scalar.

Akses API documentation harus dibatasi apabila berisi informasi internal.

---

# 10\. Authentication & Authorization Development

## 10.1 Authentication

Authentication menggunakan Auth.js sesuai implementasi project.

Authentication harus mencakup:

* Login.

* Logout.

* Session.

* Password handling.

* Password reset.

* Account invitation.

* Account activation.

## 10.2 Account Creation

Public registration tidak tersedia.

Account dibuat atau diundang oleh Super Admin atau Admin Gereja sesuai permission.

## 10.3 Authorization

Authorization menggunakan role dan permission.

Developer harus memastikan setiap protected action memiliki authorization check.

## 10.4 Authorization Rules

Authorization harus dilakukan pada server-side.

UI hiding bukan pengganti authorization.

Developer tidak boleh mengandalkan:

* Hidden button.

* Client-side condition.

* URL restriction saja.

* UI visibility.

## 10.5 Multiple Roles

User dapat memiliki lebih dari satu role.

Permission yang dimiliki user ditentukan berdasarkan kombinasi role yang dimilikinya sesuai implementasi authorization.

## 10.6 Sensitive Permissions

Permission khusus harus diperhatikan pada:

* Finance.

* NIK.

* Audit log.

* Backup.

* User management.

* System configuration.

* Production operations.

---

# 11\. External Services Integration

## 11.1 Cloudinary

Cloudinary digunakan untuk media management.

Developer harus:

* Menggunakan credential yang sesuai environment.

* Melakukan validation sebelum upload.

* Memastikan media type sesuai.

* Memastikan ukuran file sesuai.

* Menghindari penyimpanan file sensitif pada public storage.

* Mengelola media deletion sesuai aturan domain.

## 11.2 Resend

Resend digunakan untuk email notification.

Email service dapat digunakan untuk:

* Account invitation.

* Password reset.

* Notification.

* Contact response.

* Operational notification.

Email harus memiliki error handling dan delivery tracking sesuai implementasi.

## 11.3 External Service Failure

Jika external service mengalami gangguan:

* Error harus ditangani.

* Pengguna harus menerima feedback yang sesuai.

* Sensitive information tidak boleh terekspos.

* Gangguan harus dapat ditelusuri.

* Proses penting tidak boleh gagal secara diam-diam.

---

# 12\. Testing Development

## 12.1 Testing Principles

Testing harus dilakukan sebelum perubahan dinyatakan siap untuk Pull Request.

## 12.2 Unit Testing

Unit testing menggunakan Vitest.

Unit testing digunakan untuk menguji:

* Business logic.

* Utility.

* Validation.

* Calculation.

* Domain behavior.

## 12.3 Integration Testing

Integration testing digunakan untuk menguji interaksi antar-component atau antar-layer.

Contoh:

* Application service dengan repository.

* API dengan database.

* Validation dengan application workflow.

## 12.4 End-to-End Testing

E2E testing menggunakan Playwright.

E2E testing digunakan untuk menguji workflow pengguna.

Contoh:

* Login.

* Member management.

* Event registration.

* Content management.

* Finance workflow.

## 12.5 Testing Commands

Command harus disesuaikan dengan konfigurasi project.

Contoh:

npm run test

npm run lint

npm run build

## 12.6 Testing Requirements

Developer harus:

* Menjalankan test yang relevan.

* Memastikan test berhasil.

* Memperbaiki test yang gagal akibat perubahan.

* Menambahkan test untuk logic baru apabila diperlukan.

* Menjelaskan keterbatasan testing pada Pull Request.

---

# 13\. Git Workflow

## 13.1 Repository

Source code dikelola melalui GitHub.

## 13.2 Branching Strategy

Branch utama:

| Branch | Purpose |
| :---- | :---- |
| main | Production |
| develop | Development dan Staging |
| feature/\* | Feature development |
| hotfix/\* | Production hotfix |

## 13.3 Feature Branch

Feature branch dibuat dari develop.

Contoh:

git checkout develop  
git pull origin develop  
git checkout \-b feature/member-management

## 13.4 Commit Standards

Commit message harus menjelaskan perubahan.

Contoh:

feat: add member registration  
fix: resolve member validation issue  
refactor: simplify member service  
test: add member service tests  
docs: update developer manual

## 13.5 Pull Request

Pull Request harus:

* Memiliki description.

* Menjelaskan perubahan.

* Menjelaskan testing.

* Memiliki reference requirement atau issue apabila tersedia.

* Tidak memiliki unrelated changes.

* Mendapat review.

## 13.6 Code Review

Code review harus memeriksa:

* Code quality.

* Business logic.

* Security.

* Testing.

* Database changes.

* API compatibility.

* UI behavior.

* Documentation.

## 13.7 Merge Rules

Merge hanya dilakukan apabila:

* CI berhasil.

* Review telah dilakukan.

* Required comments telah diselesaikan.

* Tidak terdapat blocker.

* Pull Request sesuai scope.

---

# 14\. Development Workflow

## 14.1 Feature Development

Workflow pengembangan feature:

1. Requirement dipahami.

2. Task dibuat.

3. Scope ditentukan.

4. Branch dibuat.

5. Implementation dilakukan.

6. Testing dilakukan.

7. Code review.

8. CI validation.

9. Merge.

10. Staging validation.

## 14.2 Bug Fix

Workflow bug fix:

1. Bug dilaporkan.

2. Bug direproduksi.

3. Root cause dianalisis.

4. Fix dibuat.

5. Regression test dipertimbangkan.

6. Testing dilakukan.

7. Pull Request dibuat.

8. Review.

9. Merge.

10. Verification.

## 14.3 Hotfix

Hotfix digunakan untuk masalah Production yang memerlukan tindakan segera.

Hotfix:

1. Dibuat dari main.

2. Scope dibatasi.

3. Fix dilakukan.

4. Testing dilakukan.

5. Review dilakukan.

6. Approval diperoleh.

7. Deployment dilakukan.

8. Hotfix di-merge kembali ke develop.

---

# 15\. Error Handling & Debugging

## 15.1 Error Handling

Error harus ditangani pada layer yang sesuai.

Developer harus menghindari:

* Silent failure.

* Generic error tanpa informasi yang dapat digunakan.

* Exposing stack trace kepada pengguna.

* Mengabaikan error eksternal.

## 15.2 Logging

Logging harus:

* Relevan.

* Tidak berlebihan.

* Tidak mengandung password.

* Tidak mengandung secret.

* Tidak mengandung data sensitif yang tidak diperlukan.

## 15.3 Debugging

Debugging dilakukan melalui:

* Browser Developer Tools.

* Application logs.

* API response.

* Database inspection.

* Test execution.

* Deployment logs.

## 15.4 Production Debugging

Production debugging harus:

* Menggunakan akses yang diizinkan.

* Tidak melakukan perubahan data secara sembarangan.

* Tidak menampilkan data sensitif secara tidak perlu.

* Mendokumentasikan tindakan jika berkaitan dengan incident.

---

# 16\. Security Development Practices

Developer harus mengikuti Security Specification.

Praktik utama:

* Input validation.

* Server-side authorization.

* Secure authentication.

* Rate limiting.

* Secure file upload.

* Secure database access.

* Secret management.

* HTTPS.

* Error handling.

* Audit logging.

* Protection against common web vulnerabilities.

Security review harus dilakukan pada perubahan yang berisiko tinggi.

---

# 17\. Documentation Standards

## 17.1 Documentation Types

Developer documentation dapat mencakup:

* Architecture documentation.

* API documentation.

* Database documentation.

* Module documentation.

* Setup guide.

* Troubleshooting guide.

* Release notes.

## 17.2 Documentation Location

Dokumentasi teknis disimpan melalui repository GitHub.

Dokumentasi formal proyek disimpan pada repositori dokumentasi resmi atau Google Drive sesuai pengelolaan dokumen proyek.

## 17.3 Documentation Update

Dokumentasi harus diperbarui apabila:

* Architecture berubah.

* API berubah.

* Database schema berubah.

* Environment berubah.

* Deployment workflow berubah.

* Feature behavior berubah.

---

# 18\. Troubleshooting

## 18.1 Dependency Installation Failure

Kemungkinan penyebab:

* Node.js version mismatch.

* Package manager mismatch.

* Lock file inconsistency.

* Network issue.

Tindakan:

1. Periksa versi Node.js.

2. Periksa package manager.

3. Periksa lock file.

4. Periksa dependency configuration.

5. Ulangi instalasi sesuai project standard.

## 18.2 Database Connection Failure

Kemungkinan penyebab:

* DATABASE\_URL salah.

* Database tidak tersedia.

* Credential tidak valid.

* Connection limit.

* Network restriction.

Tindakan:

1. Periksa environment variables.

2. Verifikasi database status.

3. Verifikasi connection string.

4. Periksa access configuration.

5. Periksa error message.

## 18.3 Prisma Migration Failure

Kemungkinan penyebab:

* Schema inconsistency.

* Migration conflict.

* Database state tidak sesuai.

* Connection failure.

Tindakan:

1. Periksa migration history.

2. Periksa Prisma schema.

3. Periksa database state.

4. Hindari menghapus migration secara sembarangan.

5. Gunakan recovery procedure apabila diperlukan.

## 18.4 Authentication Failure

Kemungkinan penyebab:

* Configuration mismatch.

* Session issue.

* Invalid credentials.

* Account inactive.

* Authentication provider configuration.

Tindakan:

1. Periksa authentication configuration.

2. Periksa session.

3. Periksa account status.

4. Periksa server log.

5. Periksa authorization configuration.

## 18.5 Build Failure

Kemungkinan penyebab:

* TypeScript error.

* Dependency issue.

* Environment variable.

* Build configuration.

* Invalid component implementation.

Tindakan:

1. Jalankan build lokal.

2. Periksa error.

3. Periksa dependency.

4. Periksa environment configuration.

5. Perbaiki error sebelum Pull Request.

## 18.6 API Failure

Kemungkinan penyebab:

* Validation error.

* Authorization failure.

* Database issue.

* Application error.

* External service failure.

Tindakan:

1. Periksa request.

2. Periksa response.

3. Periksa validation.

4. Periksa authorization.

5. Periksa application log.

6. Periksa database atau external service.

---

# 19\. Developer Checklist

## Before Development

* Requirement telah dipahami.

* Task telah ditentukan.

* Branch telah dibuat.

* Environment telah siap.

* Scope telah ditentukan.

## During Development

* Coding standards diterapkan.

* Business logic ditempatkan pada layer yang sesuai.

* Input divalidasi.

* Authorization diterapkan.

* Error handling tersedia.

* Security diperhatikan.

* Dokumentasi diperbarui jika diperlukan.

## Before Pull Request

* Code telah diperiksa.

* Test telah dijalankan.

* Lint berhasil.

* Build berhasil.

* Database migration telah diperiksa.

* Tidak terdapat secret.

* Commit message sesuai.

* Pull Request description tersedia.

## After Merge

* CI berhasil.

* Staging deployment diverifikasi.

* Smoke testing dilakukan.

* Regression testing dilakukan sesuai kebutuhan.

* Dokumentasi diperbarui.

---

# 20\. Developer Definition of Done

Development task dianggap selesai apabila:

1. Requirement telah dipenuhi.

2. Implementation sesuai architecture.

3. Coding standards diterapkan.

4. Input validation tersedia.

5. Authorization telah diverifikasi.

6. Error handling telah diterapkan.

7. Testing telah dilakukan.

8. Tidak terdapat blocker.

9. CI berhasil.

10. Pull Request telah disetujui.

11. Dokumentasi diperbarui apabila diperlukan.

12. Perubahan telah diverifikasi pada environment yang sesuai.

---

# 21\. Penutup

Developer Manual menjadi panduan utama bagi developer dalam melakukan pengembangan GKJW Jemaat Mulyorejo Website & Church Management System.

Dokumen ini diharapkan membantu menjaga konsistensi pengembangan, kualitas kode, keamanan, maintainability, serta kolaborasi antaranggota tim.

Dokumen dapat diperbarui seiring perkembangan architecture, teknologi, workflow, dan kebutuhan sistem.