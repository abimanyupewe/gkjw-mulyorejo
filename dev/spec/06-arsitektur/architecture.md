# Arsitektur

Ringkasan arsitektur implementasi. Dokumen ini tidak mengulang SDD; ia mengikat keputusan SDD ke struktur kode nyata dan aturan yang harus dipatuhi modul.

**Versi:** 0.1 · **Status:** Draft · **Referensi:** SDD §2–20, ADR-008, ADR-009, ADR-011

## 1. Gaya arsitektur

Modular monolith dengan pemisahan layer:

```
Presentation  →  Application  →  Domain
                        ↑
                 Infrastructure
```

Aturan dependensi:

1. Presentation boleh bergantung pada Application.
2. Application boleh bergantung pada Domain dan antarmuka Infrastructure.
3. Domain tidak boleh mengimpor Prisma, Next.js, React, atau SDK eksternal.
4. Infrastructure mengimplementasikan antarmuka yang didefinisikan Domain atau Application.
5. Tidak ada impor balik dari Domain ke Application atau Presentation.

Pelanggaran aturan ini ditolak di code review, bukan oleh tooling pada MVP.

## 2. Pemetaan folder

```
src/
├── app/
│   ├── (public)/                 → halaman publik
│   ├── (auth)/                   → login, aktivasi, reset password
│   ├── (cms)/dashboard/          → CMS
│   ├── api/v1/                   → route handler tipis
│   └── layout.tsx
├── modules/<domain>/
│   ├── domain/
│   │   ├── entities/
│   │   ├── rules/
│   │   ├── types/
│   │   └── interfaces/
│   ├── application/
│   │   ├── use-cases/
│   │   ├── services/
│   │   └── dto/
│   ├── infrastructure/
│   │   ├── repositories/
│   │   └── adapters/
│   └── presentation/
│       ├── components/
│       └── forms/
├── components/{ui,shared,layout}/
├── lib/{prisma,auth,validation,permissions,storage,email,rate-limit,utilities}/
├── hooks/
├── types/
├── styles/
└── proxy.ts
```

Catatan Next.js 16:

- Middleware bernama `src/proxy.ts`, bukan `middleware.ts`.
- `cacheComponents` aktif: jangan memakai `dynamic`, `revalidate`, atau `fetchCache` di route segment. Pakai `"use cache"`, `cacheLife`, atau `<Suspense>`.
- `params`, `searchParams`, `cookies()`, `headers()` adalah Promise.

## 3. Alur request

```
HTTP request
  → proxy.ts (session check ringan, redirect, security header)
  → route handler / server action (tipis)
  → validasi Zod
  → permission check (server)
  → use case (application)
  → domain rule
  → repository (Prisma)
  → audit event
  → response mapping
```

Route handler maksimal berisi: parsing input, validasi, pemanggilan use case, mapping response. Tidak ada aturan bisnis di route handler.

## 4. Batas modul

| Modul | Folder | Tabel utama | Permission prefix |
| :--- | :--- | :--- | :--- |
| Auth | `modules/auth` | `users`, `sessions`, `login_histories`, `account_tokens` | `users.*` |
| Access | `modules/access` | `roles`, `permissions`, `role_permissions`, `user_roles`, `user_role_histories`, `user_scopes` | `roles.*` |
| Members | `modules/members` | `members`, `member_categories`, `member_status_histories`, `member_contacts` | `members.*` |
| Families | `modules/families` | `families`, `family_members` | `families.*` |
| Organization | `modules/organization` | `organization_periods`, `organization_positions`, `organization_assignments`, `pastor_assignments` | `organization.*` |
| Ministries | `modules/ministries` | `ministries`, `ministry_memberships` | `ministries.*` |
| Worship | `modules/worship` | `worship_schedules`, `worship_officers`, `worship_attendance_summaries` | `worship.*` |
| Events | `modules/events` | `events`, `event_schedules`, `event_participants` | `events.*` |
| Administration | `modules/administration` | `administration_types`, `administration_requirements`, `administrations`, `administration_participants`, `administration_submissions`, `administration_documents`, `administration_histories`, `death_confirmations` | `administration.*` |
| Finance | `modules/finance` | `financial_accounts`, `chart_of_accounts`, `transaction_categories`, `financial_transactions`, `transaction_approvals`, `journals`, `journal_lines`, `transfers`, `financial_periods`, `opening_balances`, `financial_import_batches` | `finance.*` |
| Content | `modules/content` | `content_categories`, `content_tags`, `content`, `content_tag_assignments`, `content_media`, `content_revisions` | `content.*` |
| Gallery | `modules/gallery` | `gallery_images` | `gallery.*` |
| Website config | `modules/website-config` | `navigation_items`, `announcement_bars`, `seasonal_themes`, `website_settings` | `website_config.*` |
| Notifications | `modules/notifications` | `notifications`, `notification_recipients`, `notification_templates`, `notification_template_revisions`, `notification_rules`, `notification_delivery_logs`, `notification_preferences` | `notifications.*` |
| Documents | `modules/documents` | `documents`, `document_versions`, `document_number_rules` | `documents.*` |
| FAQ | `modules/faq` | `faq_categories`, `faqs`, `faq_revisions` | `faq.*` |
| Contact | `modules/contact` | `contact_messages`, `contact_replies` | `contact.*` |
| Reporting | `modules/reporting` | `scheduled_reports`, `report_runs` | `reporting.*` |
| Audit log | `modules/audit-log` | `audit_logs`, `audit_log_changes`, `audit_log_accesses` | `audit_log.*` |
| Monitoring | `modules/monitoring` | `system_error_logs` | `monitoring.*` |
| Backup | `modules/backup` | `backup_records`, `restore_records`, `maintenance_windows` | `backup.*` |

Aturan lintas modul:

1. Modul tidak mengimpor repository modul lain. Impor yang diizinkan hanya tipe publik dan application service yang dideklarasikan di `domain/interfaces/`.
2. Relasi database lintas modul diperbolehkan lewat foreign key, tetapi query lintas modul harus lewat satu modul pemilik data.
3. Kejadian lintas modul (misalnya anggota meninggal → notifikasi) memakai domain event internal, bukan pemanggilan langsung ke repository modul lain.
4. Tidak ada circular dependency. Bila muncul, ekstrak kontrak ke `src/modules/shared-contracts/`.

## 5. Dependency lintas modul yang disetujui

| Pemakai | Penyedia | Kontrak |
| :--- | :--- | :--- |
| Semua modul | Auth | `getCurrentActor()`, `requirePermission()` |
| Members | Families | `getFamilySummary(memberId)` |
| Worship, Events, Administration | Members | `findMemberSummary(id)`, `assertMemberActive(id)` |
| Content | Events | `getEventSummary(id)` untuk kartu event terkait |
| Finance | Ministries | `listCommissionAccounts()` lewat service |
| Notifications | Semua | event `NotificationRequested` |
| Audit log | Semua | `auditService.record()` di application layer |
| Backup | Notifications | event `BACKUP_FAILED` / `RESTORE_FAILED` |
| Reporting | Semua | read model khusus, tidak memakai repository langsung |

## 6. Authentication dan session

- Auth.js dengan Prisma adapter, session strategy database.
- Session menyimpan `userId`, `roles`, `permissions` yang di-cache, `lastActiveAt`, `expiresAt`, `absoluteExpiresAt`.
- `lastActiveAt` diperbarui maksimal sekali per 60 detik untuk menghindari write berlebihan.
- Pemeriksaan idle 30 menit dan absolute 8 jam dilakukan di `proxy.ts` dan di use case yang sensitif.
- Permission di session hanyalah cache tampilan. Pemeriksaan otoritatif membaca database atau cache permission yang tervalidasi di server.
- Perubahan role tidak memaksa logout; permission di session di-refresh pada request berikutnya.

## 7. Error handling

- Semua error aplikasi memakai kelas turunan `AppError` dengan `code`, `httpStatus`, `message`, `details`.
- Error tak terduga ditangkap di boundary route handler, di-log, lalu dikembalikan sebagai `INTERNAL_ERROR` dengan `requestId`.
- Stack trace hanya disimpan di `system_error_logs` (Production) dan tidak pernah dikirim ke client.
- Validasi Zod dipetakan ke `VALIDATION_ERROR` dengan `details: [{ field, code, message }]`.

## 8. Caching

- Halaman publik yang jarang berubah memakai `"use cache"` + `cacheLife`.
- Data CMS tidak di-cache kecuali daftar referensi (kategori, role, permission).
- Cache di-invalidate lewat `revalidateTag` setelah mutasi.
- Tidak ada cache global untuk data sensitif.

## 9. Background work

Vercel serverless tidak mendukung proses panjang. Pekerjaan berikut memakai Vercel Cron atau queue eksternal:

| Pekerjaan | Pemicu | Batas waktu |
| :--- | :--- | :--- |
| Kirim email tertunda | queue | 30 s |
| Notifikasi manual/event | queue | 30 s per batch |
| Backup mingguan media/dokumen | cron mingguan | 10 menit, chunked |
| Backup database manual | queue worker | 4 jam |
| Restore database | queue worker + runbook | 4 jam |
| Retensi error monitoring | cron harian | 5 menit |
| Partisi audit | cron bulanan | 2 menit |
| Laporan terjadwal | cron harian | 5 menit per laporan |
| Bersihkan token kedaluwarsa | cron harian | 60 s |
| Retensi data (ADR-002) | cron bulanan | 5 menit |

Pekerjaan yang melebihi batas Vercel harus dipecah menjadi chunk atau dipindah ke worker terpisah.

## 10. Audit

- Audit ditulis lewat `auditService.record()` di application layer, bukan di route handler.
- Event minimal: `actorUserId`, `actorLabel`, `action`, `entityType`, `entityId`, `before`, `after`, `ipHash`, `userAgent`, `requestId`, `createdAt`.
- Field sensitif (`password`, `token`, `nik`) disensor sebelum disimpan; IP hanya HMAC-SHA256.
- Perubahan data penting menulis audit dalam transaksi yang sama; kegagalan audit menggagalkan transaksi agar tidak ada perubahan tanpa jejak.
- Event autentikasi dan job non-transaksional memakai retry queue; kegagalan permanen dicatat ke monitoring tanpa menggagalkan operasi inti.

## 11. Konfigurasi environment

| Variabel | Wajib | Dipakai |
| :--- | :--- | :--- |
| `DATABASE_URL` | ya | Prisma |
| `AUTH_SECRET` | ya | Auth.js |
| `AUTH_URL` | ya | callback Auth.js |
| `NEXT_PUBLIC_APP_URL` | ya | link email, metadata |
| `RESEND_API_KEY` | ya | email |
| `CLOUDINARY_*` | ya | media publik |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | ya | rate limit |
| `SENTRY_DSN` | tidak | error tracking opsional |
| `MONITORING_INGEST_TOKEN` | ya | ingest error internal |
| `BACKUP_ENABLED` | tidak | gate modul backup; default `false` sampai arsip siap |
| `BACKUP_ENCRYPTION_KEY` | ya jika backup aktif | enkripsi backup (secret manager, bukan DB) |
| `BACKUP_ARCHIVE_*` | ya jika backup aktif | kredensial arsip sekunder |
| `EMAIL_FROM` | ya | pengirim email notifikasi/kontak |

Validasi environment memakai Zod saat startup. Aplikasi gagal start dengan pesan jelas bila variabel wajib tidak ada.
