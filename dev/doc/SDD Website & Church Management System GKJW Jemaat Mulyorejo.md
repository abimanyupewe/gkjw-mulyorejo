# SOFTWARE DESIGN DOCUMENT (SDD)

## Website & Church Management System

### GKJW Jemaat Mulyorejo

**Document Version:** 0.1  
**Document Status:** Draft  
**Reference:** PRD 0.1, SRS 0.1  
**Organization:** GKJW Jemaat Mulyorejo

---

# 1\. Introduction

## 1.1 Purpose

Software Design Document (SDD) ini menjelaskan desain teknis, arsitektur, komponen, struktur aplikasi, database, API, keamanan, dan deployment yang direncanakan untuk Website & Church Management System GKJW Jemaat Mulyorejo.

Dokumen ini menjadi panduan implementasi bagi developer dan acuan teknis untuk memastikan sistem dikembangkan secara terstruktur, modular, maintainable, serta sesuai dengan kebutuhan yang telah ditetapkan dalam PRD dan SRS.

## 1.2 Design Objectives

Desain sistem bertujuan:

1. Mengembangkan sistem dengan arsitektur modular.

2. Memisahkan business logic dari UI dan infrastructure.

3. Memastikan scalability pada tingkat aplikasi.

4. Memastikan maintainability.

5. Mendukung pengujian otomatis.

6. Mendukung keamanan dan kontrol akses.

7. Memastikan integritas data.

8. Mendukung pengembangan secara bertahap.

9. Menghindari kompleksitas arsitektur yang tidak diperlukan pada MVP.

---

# 2\. System Architecture

## 2.1 Architectural Style

Sistem menggunakan pendekatan:

**Modular Monolith dengan Clean Architecture.**

Modular Monolith dipilih karena sistem memiliki banyak domain bisnis, tetapi belum membutuhkan distribusi layanan ke beberapa microservices.

Setiap domain dikembangkan dalam modul yang memiliki batas tanggung jawab jelas, tetapi tetap berada dalam satu aplikasi utama.

Clean Architecture digunakan untuk memisahkan:

* Presentation.

* Application.

* Domain.

* Infrastructure.

## 2.2 Architecture Overview

┌────────────────────────────────────────────────────┐  
│                     USERS                         │  
├────────────────────────────────────────────────────┤  
│ Public Users             CMS Users                 │  
└───────────────┬──────────────────┬─────────────────┘  
                │                  │  
                ▼                  ▼  
┌────────────────────────────────────────────────────┐  
│                PRESENTATION LAYER                  │  
│                                                    │  
│  Public Website        CMS Dashboard       API      │  
│  React / Next.js       React / Next.js     Routes   │  
└────────────────────────────┬───────────────────────┘  
                             │  
                             ▼  
┌────────────────────────────────────────────────────┐  
│                 APPLICATION LAYER                  │  
│                                                    │  
│ Use Cases / Services / Validation / Authorization  │  
└────────────────────────────┬───────────────────────┘  
                             │  
                             ▼  
┌────────────────────────────────────────────────────┐  
│                    DOMAIN LAYER                    │  
│                                                    │  
│ Members   Finance   Ministries   Events            │  
│ Admin     Content   Documents    Organization      │  
└────────────────────────────┬───────────────────────┘  
                             │  
                             ▼  
┌────────────────────────────────────────────────────┐  
│                INFRASTRUCTURE LAYER                │  
│                                                    │  
│ Prisma       PostgreSQL       Storage              │  
│ Email        External Services                    │  
└────────────────────────────────────────────────────┘

## 2.3 Architecture Principles

Sistem menggunakan prinsip:

* Separation of Concerns.

* Single Responsibility.

* Dependency Inversion.

* Modular Design.

* Reusability.

* Server-side Authorization.

* Data Integrity.

* Testability.

* Explicit Business Rules.

---

# 3\. Technology Stack

## 3.1 Frontend & Application Framework

| Technology | Purpose |
| :---- | :---- |
| Next.js | Application framework |
| React | UI development |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | UI component system |
| Zod | Data validation |

## 3.2 Backend

| Technology | Purpose |
| :---- | :---- |
| Next.js Route Handlers | API endpoints |
| TypeScript | Backend development |
| Prisma | ORM and database access |
| Auth.js | Authentication |
| Zod | Request validation |

## 3.3 Database

| Technology | Purpose |
| :---- | :---- |
| PostgreSQL | Relational database |
| Neon | Managed PostgreSQL |
| Prisma | Database abstraction and migration |

## 3.4 Infrastructure

| Technology | Purpose |
| :---- | :---- |
| Vercel | Application hosting |
| Cloudinary | Public media management |
| Resend | Email delivery |
| GitHub | Version control |
| GitHub Actions | CI |

## 3.5 Testing

| Technology | Purpose |
| :---- | :---- |
| Vitest | Unit and selected integration tests |
| Playwright | Browser and end-to-end testing |

---

# 4\. Application Structure

## 4.1 Application Structure Strategy

Aplikasi menggunakan struktur modular berdasarkan domain bisnis.

Setiap modul memiliki tanggung jawab terhadap domain tertentu.

Modul tidak boleh mengakses business logic modul lain secara sembarangan.

Interaksi antar-modul dilakukan melalui application service, interface, atau mekanisme yang ditentukan.

## 4.2 Proposed Directory Structure

src/  
├── app/  
│   ├── (public)/  
│   │   ├── page.tsx  
│   │   ├── profile/  
│   │   ├── ministries/  
│   │   ├── worship/  
│   │   ├── events/  
│   │   ├── news/  
│   │   ├── gallery/  
│   │   ├── faq/  
│   │   └── contact/  
│   │  
│   ├── (auth)/  
│   │   ├── login/  
│   │   ├── forgot-password/  
│   │   └── reset-password/  
│   │  
│   ├── (cms)/  
│   │   └── dashboard/  
│   │  
│   ├── api/  
│   │   └── v1/  
│   │  
│   └── layout.tsx  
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
│   ├── gallery/  
│   ├── website-settings/  
│   ├── notifications/  
│   ├── documents/  
│   ├── faq/  
│   ├── contact/  
│   ├── reporting/  
│   ├── audit/  
│   ├── monitoring/  
│   └── backup/  
│  
├── components/  
│   ├── ui/  
│   ├── shared/  
│   └── layout/  
│  
├── lib/  
│   ├── prisma/  
│   ├── auth/  
│   ├── validation/  
│   ├── storage/  
│   ├── email/  
│   ├── permissions/  
│   └── utilities/  
│  
├── config/  
├── hooks/  
├── types/  
└── middleware.ts

Struktur tersebut merupakan struktur awal yang dapat berkembang selama implementasi.

---

# 5\. Module Architecture

Setiap modul domain dapat menggunakan struktur berikut:

modules/  
└── members/  
    ├── domain/  
    │   ├── entities/  
    │   ├── rules/  
    │   ├── types/  
    │   └── interfaces/  
    │  
    ├── application/  
    │   ├── use-cases/  
    │   ├── services/  
    │   └── dto/  
    │  
    ├── infrastructure/  
    │   ├── repositories/  
    │   └── adapters/  
    │  
    └── presentation/  
        ├── components/  
        ├── forms/  
        └── pages/

## 5.1 Domain Layer

Domain layer berisi:

* Business rules.

* Domain entities.

* Domain types.

* Business constraints.

* Domain interfaces.

Domain layer tidak bergantung pada UI, database, atau framework.

## 5.2 Application Layer

Application layer berisi:

* Use cases.

* Application services.

* Input/output DTO.

* Business workflow orchestration.

Contoh:

* CreateMember.

* UpdateMember.

* AssignMemberToFamily.

* VerifyFinancialTransaction.

* PublishContent.

## 5.3 Infrastructure Layer

Infrastructure layer berisi implementasi teknis.

Contoh:

* Prisma repository.

* Email adapter.

* Storage adapter.

* Database integration.

* External service integration.

## 5.4 Presentation Layer

Presentation layer berisi:

* UI.

* Form.

* Page.

* API route handlers.

* Input/output mapping.

* Presentation-specific validation.

Presentation layer tidak boleh menjadi tempat utama business rules.

---

# 6\. Domain Module Design

## 6.1 Authentication Module

Responsibility:

* Login.

* Logout.

* Password reset.

* Account activation.

* Session management.

* Authentication history.

## 6.2 User & Permission Module

Responsibility:

* CMS users.

* Roles.

* Permissions.

* Role assignments.

* User activation.

* Access control.

## 6.3 Member Module

Responsibility:

* Member records.

* Member categories.

* Member statuses.

* Member histories.

* Member searches.

* Duplicate detection.

## 6.4 Family Module

Responsibility:

* Family records.

* Family membership.

* Family head.

* Family address.

* Family histories.

## 6.5 Organization Module

Responsibility:

* Organizational structure.

* Structural positions.

* Periods.

* Organizational assignments.

* Pastor assignments.

## 6.6 Ministry Module

Responsibility:

* Ministry categories.

* Ministry records.

* Ministry membership.

* Ministry positions.

* Ministry periods.

## 6.7 Worship Module

Responsibility:

* Worship categories.

* Worship schedules.

* Worship officers.

* Attendance summaries.

* Schedule revision.

## 6.8 Event Module

Responsibility:

* Event records.

* Event schedules.

* Registration.

* Participants.

* Quotas.

* Event status.

## 6.9 Church Administration Module

Responsibility:

* Administration types.

* Administration records.

* Requirements.

* Participants.

* Workflow.

* Documents.

* Death confirmation.

## 6.10 Finance Module

Responsibility:

* Financial accounts.

* Chart of Accounts.

* Transactions.

* Verification.

* Journals.

* Posting.

* Reversal.

* Adjustment.

* Transfer.

* Financial reporting.

## 6.11 Content Module

Responsibility:

* News.

* Announcement.

* Devotional.

* Pages.

* Content categories.

* Tags.

* SEO.

* Content revisions.

## 6.12 Gallery Module

Responsibility:

* Photo management.

* Metadata.

* Upload validation.

* Gallery filtering.

* Pagination.

* Public display.

## 6.13 Website Configuration Module

Responsibility:

* Navbar.

* Footer.

* Social media.

* Announcement bar.

* Seasonal theme.

* Website settings.

## 6.14 Notification Module

Responsibility:

* In-App notifications.

* Email notifications.

* Notification templates.

* Notification rules.

* Recipient management.

* Delivery logs.

## 6.15 Document Module

Responsibility:

* Document uploads.

* Document metadata.

* Document visibility.

* Document access.

* Versioning.

* Numbering.

* Archive.

## 6.16 FAQ Module

Responsibility:

* FAQ categories.

* Questions.

* Answers.

* Publication.

* Revision management.

## 6.17 Contact Module

Responsibility:

* Public contact submissions.

* Message management.

* Spam.

* Reply.

* Email delivery history.

## 6.18 Reporting Module

Responsibility:

* Report generation.

* Filters.

* Export.

* Scheduled reports.

## 6.19 Audit Module

Responsibility:

* Audit event collection.

* Audit persistence.

* Audit queries.

* Export.

* Access tracking.

## 6.20 Monitoring Module

Responsibility:

* Production error collection.

* Error classification.

* Error grouping.

* Monitoring dashboard.

* Error export.

## 6.21 Backup Module

Responsibility:

* Backup records.

* Backup monitoring.

* Backup history.

* Restore workflow.

* Restore logging.

---

# 7\. Authentication Architecture

## 7.1 Authentication Strategy

Sistem menggunakan Auth.js sebagai authentication solution yang direncanakan.

Implementasi harus divalidasi terhadap versi Next.js dan Auth.js yang digunakan sebelum development.

## 7.2 Authentication Flow

User  
  │  
  ▼  
Login Form  
  │  
  ▼  
Validate Input  
  │  
  ▼  
Authentication Service  
  │  
  ├── Invalid ──► Error Response  
  │  
  ▼  
Credential Verification  
  │  
  ▼  
Create Session  
  │  
  ▼  
Audit Log  
  │  
  ▼  
CMS Dashboard

## 7.3 Account Activation Flow

Admin Creates Account  
        │  
        ▼  
Generate Username  
        │  
        ▼  
Generate Activation Token  
        │  
        ▼  
Send Email  
        │  
        ▼  
User Opens Activation Link  
        │  
        ▼  
Validate Token  
        │  
        ▼  
Set Password  
        │  
        ▼  
Activate Account

## 7.4 Password Reset Flow

User Requests Reset  
        │  
        ▼  
Validate Request  
        │  
        ▼  
Generate Reset Token  
        │  
        ▼  
Send Email  
        │  
        ▼  
User Opens Reset Link  
        │  
        ▼  
Validate Token  
        │  
        ▼  
Set New Password  
        │  
        ▼  
Invalidate Token

---

# 8\. Authorization Architecture

## 8.1 Authorization Model

Sistem menggunakan RBAC dengan permission berbasis action.

Role digunakan sebagai kumpulan permission.

Permission tidak hanya diterapkan pada UI, tetapi juga pada server-side execution.

## 8.2 Authorization Components

User  
 │  
 ▼  
User Role Assignment  
 │  
 ▼  
Roles  
 │  
 ▼  
Permissions  
 │  
 ▼  
Authorization Check  
 │  
 ▼  
Application Use Case

## 8.3 Permission Structure

Permission dapat menggunakan pola:

module.action

Contoh:

members.read  
members.create  
members.update  
members.export

finance.read  
finance.create  
finance.verify  
finance.approve  
finance.post

content.read  
content.create  
content.publish  
content.archive

Permission names merupakan rancangan awal dan dapat disesuaikan pada Permission Matrix.

## 8.4 Authorization Enforcement

Authorization harus dilakukan:

1. Pada API boundary.

2. Pada application use case.

3. Pada data retrieval yang sensitif.

4. Pada export.

5. Pada operasi perubahan data.

UI permission hanya digunakan untuk mengontrol tampilan dan pengalaman pengguna, bukan sebagai security enforcement utama.

---

# 9\. Database Architecture

## 9.1 Database

Database menggunakan PostgreSQL.

Prisma digunakan sebagai ORM dan migration management.

## 9.2 Database Design Principles

* Relational design.

* Referential integrity.

* Unique constraints.

* Foreign keys.

* Indexing.

* Transaction management.

* Data validation.

* Auditability.

* Historization pada data penting.

## 9.3 Identifier

Entitas utama menggunakan UUID sebagai primary key.

Business identifier dapat digunakan untuk kebutuhan operasional.

Contoh:

* MBR-xxxxx.

* FAM-xxxxx.

Business identifier tidak digunakan sebagai pengganti primary key internal.

## 9.4 Database Domains

AUTH & ACCESS  
├── users  
├── roles  
├── permissions  
├── user\_roles  
└── role\_permissions

MEMBERS  
├── members  
├── member\_status\_histories  
├── member\_categories  
├── member\_contacts  
└── church\_transfers

FAMILIES  
├── families  
└── family\_members

ORGANIZATION  
├── organization\_periods  
├── organization\_positions  
└── organization\_assignments

MINISTRIES  
├── ministry\_categories  
├── ministries  
├── ministry\_positions  
├── ministry\_periods  
├── ministry\_memberships  
└── ministry\_assignments

WORSHIP  
├── worship\_categories  
├── worship\_events  
├── worship\_schedules  
├── worship\_officers  
├── schedule\_revisions  
└── worship\_attendance\_summaries

EVENTS  
├── events  
├── event\_schedules  
├── event\_participants  
└── event\_registration

ADMINISTRATION  
├── administration\_types  
├── administrations  
├── administration\_participants  
├── administration\_requirements  
├── administration\_submissions  
├── administration\_histories  
└── death\_confirmations

FINANCE  
├── financial\_accounts  
├── chart\_of\_accounts  
├── financial\_transactions  
├── journals  
├── journal\_lines  
├── transfers  
└── financial\_periods

CONTENT  
├── content  
├── content\_categories  
├── content\_tags  
└── content\_revisions

GALLERY  
└── gallery\_images

WEBSITE CONFIGURATION  
├── navigation\_items  
├── announcement\_bars  
├── seasonal\_themes  
└── website\_settings

NOTIFICATIONS  
├── notifications  
├── notification\_recipients  
├── notification\_templates  
├── notification\_rules  
└── notification\_delivery\_logs

DOCUMENTS  
├── documents  
└── document\_versions

FAQ  
├── faq\_categories  
└── faqs

CONTACT  
├── contact\_messages  
└── contact\_replies

REPORTING  
└── scheduled\_reports

AUDIT  
├── audit\_logs  
├── audit\_log\_changes  
└── audit\_log\_accesses

MONITORING  
└── system\_error\_logs

BACKUP  
└── backup\_records

Struktur di atas adalah conceptual database architecture dan belum merupakan final schema.

## 9.5 Database Migration

Database changes harus menggunakan Prisma Migrate.

Migration harus:

* Berada dalam version control.

* Diuji pada Development.

* Divalidasi pada Staging.

* Memiliki deployment procedure.

* Tidak dilakukan secara manual pada Production tanpa prosedur yang ditetapkan.

## 9.6 Database Transaction

Operasi yang memengaruhi beberapa data secara bersamaan harus menggunakan database transaction apabila diperlukan untuk menjaga konsistensi.

Contoh:

* Financial posting.

* Inter-account transfer.

* Member-family assignment.

* Event registration dengan kuota.

* Administration issuance.

* Role assignment.

---

# 10\. API Architecture

## 10.1 API Style

Sistem menggunakan REST API dengan JSON.

## 10.2 API Versioning

API menggunakan versioning.

Contoh:

/api/v1/

## 10.3 API Structure

/api/v1/auth

/api/v1/users  
/api/v1/roles  
/api/v1/permissions

/api/v1/members  
/api/v1/families

/api/v1/organization  
/api/v1/ministries

/api/v1/worship  
/api/v1/events

/api/v1/administration

/api/v1/finance  
/api/v1/financial-accounts  
/api/v1/transactions  
/api/v1/journals

/api/v1/content  
/api/v1/gallery

/api/v1/website-settings

/api/v1/notifications

/api/v1/documents

/api/v1/faq

/api/v1/contact

/api/v1/reports

/api/v1/audit

/api/v1/monitoring

/api/v1/backup

## 10.4 API Request Processing

HTTP Request  
    │  
    ▼  
API Route Handler  
    │  
    ▼  
Authentication  
    │  
    ▼  
Authorization  
    │  
    ▼  
Input Validation  
    │  
    ▼  
Application Use Case  
    │  
    ▼  
Domain Rules  
    │  
    ▼  
Repository  
    │  
    ▼  
Database  
    │  
    ▼  
Response Mapping  
    │  
    ▼  
HTTP Response

## 10.5 API Validation

Request harus divalidasi menggunakan schema validation.

Zod direncanakan sebagai validation library.

## 10.6 API Error Handling

API harus menggunakan error response yang konsisten.

Contoh format:

{  
  "success": **false**,  
  "message": "Request failed",  
  "error": {  
    "code": "VALIDATION\_ERROR",  
    "details": \[\]  
  }  
}

Format final akan ditetapkan dalam API Specification.

## 10.7 API Documentation

API documentation direncanakan menggunakan OpenAPI.

API documentation viewer dapat menggunakan Scalar.

API documentation hanya dapat diakses oleh pengguna yang diizinkan.

---

# 11\. File Storage Architecture

## 11.1 Storage Strategy

Storage dibagi berdasarkan jenis file dan kebutuhan akses.

### Public Media

Contoh:

* Website photos.

* Gallery.

* Content images.

* Public banners.

Storage yang direncanakan:

Cloudinary.

### Private Documents

Contoh:

* Internal documents.

* Sensitive member documents.

* Restricted administration documents.

Private storage harus memiliki access control dan tidak menggunakan direct public URL.

Storage provider dan implementation details akan divalidasi sebelum development.

## 11.2 Upload Flow

User Upload  
    │  
    ▼  
Authorization Check  
    │  
    ▼  
Input Validation  
    │  
    ▼  
File Validation  
    │  
    ▼  
Storage Upload  
    │  
    ▼  
Metadata Persistence  
    │  
    ▼  
Audit Logging

## 11.3 Upload Validation

Validation harus mencakup:

* File size.

* File type.

* File extension.

* MIME type.

* File content.

* Permission.

* Upload destination.

## 11.4 File Access

Public files dapat diakses sesuai visibility.

Private files harus menggunakan authorized access mechanism.

---

# 12\. Notification Architecture

## 12.1 Notification Components

Business Event  
    │  
    ▼  
Notification Service  
    │  
    ▼  
Recipient Resolver  
    │  
    ▼  
Notification Template  
    │  
    ▼  
Channel Dispatcher  
    │  
    ├── In-App  
    │  
    └── Email

## 12.2 Notification Channels

MVP:

* In-App.

* Email.

Future:

* WhatsApp.

## 12.3 Notification Service

Notification service bertanggung jawab:

* Recipient resolution.

* Template rendering.

* Notification persistence.

* Email dispatch.

* Delivery logging.

## 12.4 Notification Events

Contoh event:

* Event schedule updated.

* Event canceled.

* Worship schedule updated.

* Account invitation.

* Password reset.

* Contact message received.

* Backup failure.

---

# 13\. Finance Architecture

## 13.1 Finance Design Principles

Finance module menggunakan prinsip:

* Financial integrity.

* Double-entry accounting.

* Separation of duties.

* Immutable posted records.

* Reversal and adjustment.

* Transactional consistency.

## 13.2 Finance Workflow

Transaction Draft  
      │  
      ▼  
Submission  
      │  
      ▼  
Pending Verification  
      │  
      ├── Revision Required  
      │  
      ├── Rejected  
      │  
      ▼  
Approved  
      │  
      ▼  
Posting  
      │  
      ▼  
Journal Creation  
      │  
      ▼  
Financial Reports

## 13.3 Financial Posting Design

Posting merupakan proses yang menghubungkan transaksi dengan pencatatan jurnal.

Posting harus:

* Dilakukan secara transactional.

* Memastikan jurnal seimbang.

* Menghasilkan histori.

* Tidak mengizinkan direct modification setelah posting.

## 13.4 Financial Correction

Correction menggunakan:

* Reversal.

* Adjustment.

Correction harus memiliki referensi terhadap transaksi yang dikoreksi.

## 13.5 Inter-Account Transfer

Transfer harus memiliki:

* Source account.

* Destination account.

* Amount.

* Transfer status.

* Approval.

* Accounting entries.

Transfer tidak boleh dihitung sebagai pendapatan atau pengeluaran konsolidasi.

Detail accounting design akan disusun dalam Finance Specification.

---

# 14\. Audit Architecture

## 14.1 Audit Components

Audit system terdiri atas:

* Audit event.

* Audit record.

* Change details.

* Access history.

## 14.2 Audit Flow

User Action  
    │  
    ▼  
Application Use Case  
    │  
    ▼  
Business Operation  
    │  
    ▼  
Audit Event  
    │  
    ▼  
Audit Service  
    │  
    ▼  
Audit Persistence

## 14.3 Audit Characteristics

Audit Log harus:

* Append-only.

* Memiliki actor.

* Memiliki timestamp.

* Memiliki action.

* Memiliki target.

* Memiliki contextual information.

* Memiliki protection terhadap unauthorized modification.

## 14.4 Sensitive Audit Data

Audit Log tidak boleh menyimpan:

* Password.

* Password reset token.

* Activation token.

* API secrets.

* Credential sensitif.

---

# 15\. System Error Monitoring Architecture

## 15.1 Monitoring Scope

Monitoring hanya mencakup Production sesuai kebijakan proyek.

## 15.2 Monitoring Flow

Production Application  
        │  
        ▼  
Error Occurrence  
        │  
        ▼  
Error Sanitization  
        │  
        ▼  
Error Classification  
        │  
        ▼  
Error Persistence  
        │  
        ▼  
Monitoring Dashboard

## 15.3 Error Data

Error record dapat mencakup:

* Error ID.

* Error code.

* Message.

* Occurrence time.

* Module.

* Environment.

* Occurrence count.

* Stack trace dengan restricted access.

## 15.4 Error Protection

Error log harus:

* Tidak menyimpan secrets.

* Tidak menyimpan password.

* Tidak menyimpan token.

* Memiliki restricted stack trace access.

* Memiliki access logging.

---

# 16\. Backup Architecture

## 16.1 Backup Strategy

Backup terdiri atas:

* Database backup.

* Media backup.

* Document backup.

## 16.2 Database Backup

Database backup Production direncanakan dilakukan secara manual oleh Super Admin.

## 16.3 Media & Document Backup

Media dan dokumen memiliki automatic weekly backup sesuai strategi yang ditetapkan.

## 16.4 Restore Flow

Backup Selection  
      │  
      ▼  
Restore Authorization  
      │  
      ▼  
Confirmation  
      │  
      ▼  
Maintenance Mode  
      │  
      ▼  
Restore Execution  
      │  
      ▼  
Integrity Validation  
      │  
      ▼  
Restore Logging  
      │  
      ▼  
System Validation  
      │  
      ▼  
Maintenance Mode Exit

## 16.5 Restore Protection

Restore harus:

* Memiliki authorization.

* Memiliki confirmation.

* Memiliki audit record.

* Memiliki integrity validation.

* Memiliki prosedur maintenance.

---

# 17\. Environment Architecture

## 17.1 Environments

Sistem menggunakan tiga environment:

| Environment | Purpose | Data |
| :---- | :---- | :---- |
| Development | Development dan debugging | Dummy |
| Staging | Testing dan pilot | Dummy |
| Production | Operasional | Real |

## 17.2 Environment Isolation

Environment harus memiliki:

* Database terpisah.

* Environment variables terpisah.

* Storage configuration terpisah sesuai kebutuhan.

* Deployment configuration terpisah.

## 17.3 Production Data Protection

Production data tidak boleh disalin otomatis ke Development atau Staging.

---

# 18\. CI/CD Architecture

## 18.1 CI Pipeline

Pipeline awal direncanakan:

Pull Request  
    │  
    ▼  
Install Dependencies  
    │  
    ▼  
TypeScript Validation  
    │  
    ▼  
ESLint  
    │  
    ▼  
Unit Tests  
    │  
    ▼  
Prisma Validation  
    │  
    ▼  
Build  
    │  
    ▼  
CI Result

## 18.2 CI Requirements

CI harus memvalidasi:

* TypeScript.

* ESLint.

* Unit tests.

* Prisma schema.

* Build.

## 18.3 Deployment Pipeline

Feature Branch  
      │  
      ▼  
Pull Request  
      │  
      ▼  
CI Validation  
      │  
      ▼  
Review & Approval  
      │  
      ▼  
Merge to Develop  
      │  
      ▼  
Staging Deployment  
      │  
      ▼  
Testing  
      │  
      ▼  
Release Approval  
      │  
      ▼  
Production Deployment

Production deployment membutuhkan approval.

---

# 19\. Git Architecture

## 19.1 Branch Strategy

| Branch | Purpose |
| :---- | :---- |
| main | Production |
| develop | Development and Staging |
| feature/\* | Feature development |
| hotfix/\* | Production fixes |

## 19.2 Feature Branch

Feature branch dibuat dari develop.

## 19.3 Pull Request

Pull Request harus:

* Memiliki description.

* Memiliki scope.

* Memiliki testing evidence jika relevan.

* Memiliki CI result.

* Memiliki reviewer.

## 19.4 Approval

* Minimum satu approval.

* Author tidak boleh menyetujui PR sendiri.

* Comment yang relevan harus diselesaikan.

## 19.5 Hotfix

Hotfix dibuat dari main dan harus dikembalikan ke develop setelah deployment.

---

# 20\. Security Architecture

## 20.1 Security Layers

Security diterapkan pada:

* Authentication.

* Authorization.

* Application.

* API.

* Database.

* File storage.

* Infrastructure.

* Audit.

* Monitoring.

## 20.2 Security Design

Sistem harus mengimplementasikan:

* HTTPS.

* Password hashing.

* Rate limiting.

* Session security.

* Server-side authorization.

* Input validation.

* CSRF protection sesuai kebutuhan.

* Security headers.

* Secure file upload.

* Restricted file access.

* Database access control.

* Secret management.

* Audit logging.

## 20.3 Sensitive Data

Data sensitif harus:

* Memiliki classification.

* Memiliki permission.

* Tidak diekspos secara default.

* Tidak disimpan dalam logs secara tidak aman.

* Tidak diekspos dalam API response tanpa authorization.

---

# 21\. Design Decisions

| ID | Decision | Rationale |
| :---- | :---- | :---- |
| DD-001 | Modular Monolith | Mengurangi kompleksitas infrastruktur |
| DD-002 | Clean Architecture | Separation of concerns |
| DD-003 | Next.js | Full-stack application framework |
| DD-004 | TypeScript | Type safety |
| DD-005 | PostgreSQL | Relational data integrity |
| DD-006 | Prisma | Database abstraction dan migrations |
| DD-007 | REST API | Interface yang konsisten |
| DD-008 | API versioning | Evolusi API |
| DD-009 | RBAC | Role-based access control |
| DD-010 | Action-based permission | Granular authorization |
| DD-011 | UUID | Internal identifier |
| DD-012 | Modular domain structure | Maintainability |
| DD-013 | Vitest | Unit testing |
| DD-014 | Playwright | E2E testing |
| DD-015 | GitHub | Version control |
| DD-016 | CI | Automated validation |
| DD-017 | Separate environments | Environment isolation |
| DD-018 | Append-only Audit Log | Traceability |
| DD-019 | Double-entry finance | Financial integrity |
| DD-020 | Reversal and adjustment | Financial correction integrity |

---

# 22\. Technical Validation

Keputusan berikut harus divalidasi sebelum atau selama Foundation Phase:

| ID | Item | Status |
| :---- | :---- | :---- |
| TV-001 | Auth.js compatibility | Pending |
| TV-002 | Prisma architecture | Pending |
| TV-003 | Private document storage | Pending |
| TV-004 | File scanning | Pending |
| TV-005 | Backup architecture | Pending |
| TV-006 | RPO/RTO | Pending |
| TV-007 | API documentation tooling | Pending |
| TV-008 | Database migration strategy | Pending |
| TV-009 | Performance targets | Pending |
| TV-010 | Finance posting implementation | Pending |

---

# 23\. Development Readiness

SDD ini menjadi acuan awal development.

Namun, sebelum seluruh modul dikembangkan, beberapa artefak teknis perlu dibuat secara praktis:

* Database Schema.

* Permission Matrix.

* API Specification.

* Project Structure.

* Development Environment.

* CI Pipeline.

* Initial Testing Setup.

* Feature Backlog.

Artefak tersebut akan dibuat secara bertahap saat development, bukan menunggu seluruh dokumentasi selesai.

---

# 24\. Document Approval

| Role | Approval Status | Date |
| :---- | :---- | :---- |
| Super Admin | Pending | \- |
| Admin Gereja | Pending | \- |

**Document Status: Draft 0.1**