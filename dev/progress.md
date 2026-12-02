# Progress — Backend Foundation

Branch aktif: `feature/backend-audit-log` (dari `development` yang sudah menerima merge auth/access).
Sumber kebenaran: `dev/spec/`; arsip: `dev/doc/`.
Format: entri terbaru di atas.

## 2026-12-02 — Audit log selesai (slice)

- Schema audit ditambahkan ke `prisma/schema.prisma`: `AuditLog`, `AuditLogChange`, `AuditLogAccess`; id memakai default database `gen_random_uuid()`.
- Migration manual `20261202000000_add_audit_log` dibuat dan diterapkan ke Neon:
  - `audit_logs` dipartisi bulanan (`audit_logs_YYYY_MM`) + partisi default;
  - fungsi `ensure_audit_log_partitions(months_ahead)` membuat bulan berjalan + 2 bulan ke depan;
  - index per partisi, FK komposit `audit_log_changes`, constraint append-only;
  - trigger `reject_audit_mutation()` pada ketiga tabel.
- Modul `src/modules/audit-log` dibuat:
  - allowlist action, tipe input, sanitizer metadata/perubahan, hash filter;
  - `recordAudit`, `recordAuditBestEffort`, `listAuditLogs`, `getAuditLog`, `listAuditAccesses`, `exportAuditLogs`;
  - export CSV/XLSX memakai `exceljs`, maksimal 10.000 baris, formula injection dicegah, akses + event export ditulis setelah file berhasil dibuat.
- Route read-only dibuat: `GET /api/v1/audit-logs`, `/audit-logs/[id]`, `/audit-logs/accesses`, `/audit-logs/export`; method lain mengembalikan 405 `METHOD_NOT_ALLOWED`.
- Integrasi event:
  - auth: login sukses/gagal, logout, permintaan reset, reset selesai, ganti password;
  - access: undangan akun, perubahan role, perubahan permission, pembuatan/penghapusan role.
- Unit test audit ditambahkan untuk allowlist action dan sanitasi (sensitive value, nilai panjang, metadata allowlist, hash filter, masking identifier).
- Verifikasi:
  - `npm test` lolos: 8 file, 26 test;
  - `npm run lint`, `npm run typecheck`, `npm run build` lolos;
  - smoke test DB: insert masuk partisi `audit_logs_2026_12`, perubahan tersimpan, trigger menolak UPDATE/DELETE;
  - smoke test API: daftar/detail/akses 200, 403 tanpa permission, 405 untuk POST, 422 rentang > 1 tahun, 422 format export salah, CSV/XLSX valid, akses `VIEW`/`EXPORT` dan `AUDIT_LOG_EXPORTED` tercatat;
  - data smoke dibersihkan dari database setelah pengujian.
- Dependensi baru: `exceljs@4.4.0`. `npm audit` mencatat 6 advisory (1 critical `cross-spawn` dari toolchain, 3 high `effect`/Prisma, 2 moderate termasuk `uuid` dari `exceljs`); belum di-`--force` karena akan menurunkan versi paket.
- Batas slice / belum dikerjakan:
  - outbox/retry queue untuk event non-transaksional belum dibuat (auth masih best-effort + log monitoring);
  - event domain members/keuangan/konten/dokumen/backup belum diintegrasikan karena modulnya belum ada;
  - `LOGIN_HISTORY_VIEWED` belum ditambahkan;
  - `SCOPE_CHANGED` belum ada endpoint scope.
- Belum di-commit dan belum di-push; menunggu konfirmasi.

## 2026-12-01 — Audit log dimulai

- Branch `feature/backend-audit-log` sudah dibuat dari `development` setelah merge auth/access (`c6e1899`).
- Cakupan: tabel audit append-only + partisi bulanan, service penulisan/validasi/sanitasi, query daftar/detail/akses/export, route `/api/v1/audit-logs`, dan integrasi event auth/access.
- Belum ada perubahan yang di-commit.

## 2026-12-01 — Auth & access selesai (slice)

- Unit test baru: `username-base`, password Argon2id, schema auth, dan masking IP. Total `npm test` = 6 file, 18 test, semuanya lolos.
- Smoke test API end-to-end dengan akun sementara `admin_gereja`:
  - login 200, cookie session + CSRF terpasang;
  - `GET /auth/me` 200 dan role/permission terbaca;
  - `GET /users` dengan session 200, tanpa session 401;
  - logout dengan CSRF 204, lalu `/auth/me` kembali 401.
- Perbaikan hasil review:
  - respons login/aktivasi tidak lagi memuat `csrfToken`; token CSRF dibaca dari cookie non-HttpOnly;
  - pengecekan status `PENDING_ACTIVATION`/`INACTIVE` hanya mengembalikan 403 setelah password terverifikasi;
  - respons `POST /users` memakai objek role (`id`, `code`, `name`) sesuai spesifikasi;
  - cookie session memakai `Max-Age=8 jam`; idle timeout 30 menit tetap ditegakkan server;
  - rate limit ditambahkan untuk aktivasi (10/jam/IP) dan ganti password (20/jam/user), selain login, forgot/reset password;
  - `Cache-Control: no-store`, validasi IP header, timeout Upstash/Resend, dan sanitasi `x-request-id`.
- Verifikasi akhir: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` semuanya lolos.
- Catatan: `AGENTS.md` berubah otomatis karena `next dev` menulis blok `agentFeedback`; tidak diedit manual.
- Batas slice / belum dikerjakan:
  - audit log domain dan event `LOGIN_HISTORY_VIEWED` belum ada;
  - rate limit belum diterapkan seragam ke semua endpoint users/roles/sessions;
  - Auth.js belum dipakai; perlu ADR bila keputusan session store sendiri dipertahankan;
  - Playwright smoke test belum dijalankan.
- Belum di-commit dan belum di-push; menunggu konfirmasi.

## 2026-12-01 — Auth & access: core dan route API

- Modul `src/modules/auth`: password Argon2id, session cookie + SHA-256, token aktivasi/reset, CSRF, rate limit Upstash, validasi Zod, service login/logout/aktivasi/reset/ganti password.
- Modul `src/modules/access`: daftar/buat/ubah akun, aktivasi/nonaktivasi, kirim ulang undangan, riwayat login, assign role, CRUD role kustom, daftar permission.
- Endpoint `/api/v1/auth/*`, `/api/v1/users/*`, `/api/v1/roles/*`, `/api/v1/permissions` dibuat.
- `ApiError` diperluas untuk kode domain auth/access dan header rate limit.
- `npm run typecheck` lolos; `npm run lint` lolos tanpa error (satu warning unused sudah diperbaiki); `npm run build` lolos dan seluruh route terdeteksi.
- Belum diuji end-to-end dengan akun nyata dan belum ada unit test baru untuk auth/access.
- Belum di-commit.

## 2026-12-01 — Auth & access dimulai

- Branch `feature/backend-auth-access` dibuat dari `development` yang sudah menerima merge foundation (`1958d4d`).
- Cakupan slice: login/logout, session, aktivasi, reset/ganti password, manajemen akun, role/permission, rate limit, CSRF, dan permission check runtime.
- Catatan keputusan: Auth.js v5 Credentials + session database tidak didukung langsung oleh adapter bawaan. Implementasi memakai session store sendiri dengan cookie token acak, hash SHA-256 di database, dan Argon2id; ini mengikuti kontrak `auth/data.md`. Perlu ADR sebelum production bila tetap tidak memakai Auth.js.
- Belum ada perubahan yang di-commit; semua pekerjaan dicatat di file ini.

## 2026-12-01 — Backend foundation selesai (slice awal)

- Seed runner `prisma/seed/index.ts` dibuat; idempoten untuk 12 role dan 94 permission.
- Prisma client singleton `src/lib/prisma.ts` memakai `@prisma/adapter-pg`.
- Helper API `src/lib/api/errors.ts` dan `src/lib/api/responses.ts` dibuat (envelope `data`/`error`, request id, error handling).
- Endpoint `GET /api/v1/health` dan `GET /api/v1/health/db` dibuat.
- Vitest + 2 file test (6 test) dan Playwright config + smoke test health dibuat.
- Migration awal `20261201015514_init_auth_access` dibuat dan diterapkan ke database Neon.
- Seed database dijalankan: 12 role, 94 permission, 211 relasi role-permission.
- Verifikasi:
  - `npm run lint` lolos;
  - `npm run typecheck` lolos;
  - `npm test` lolos (6 test);
  - `npm run build` lolos;
  - smoke test runtime: `/api/v1/health` dan `/api/v1/health/db` mengembalikan `200`.
- Catatan: `npm audit` masih melaporkan 3 high dari dependensi CLI Prisma (`effect`); belum diubah karena `audit fix --force` menurunkan Prisma ke 6.x.
- Batas slice ini: autentikasi/Auth.js, manajemen akun, permission check runtime, audit log, dan notifikasi belum diimplementasikan. Itu masuk slice `feature/backend-auth-access`.
- Backup tetap nonaktif (`BACKUP_ENABLED=false`); tidak ada route/job backup.
- Pekerjaan slice ini sudah di-commit pada branch `feature/backend-foundation`; working tree bersih.

## 2026-12-01 — Status cek dan data seed

- `progress.md` dipindah ke `dev/progress.md` agar seluruh catatan pengerjaan berada di `dev/`.
- `prisma/seed/data.ts` dibuat dari `roles.md` dan `permission-matrix.md`: 12 role, 94 permission.
- `prisma/schema.prisma` lolos `npx prisma validate`.
- `npm run lint` lolos.
- `npm run typecheck` sempat gagal karena `.next/types` masih menunjuk `app/` lama; sudah diperbaiki dengan `next typegen`. Script `typecheck` sekarang menjalankan `next typegen && tsc --noEmit`.
- Belum selesai: seed runner, Prisma client singleton, API response helpers, health endpoint, test runner config, migrasi awal, dan seed database.

## 2026-12-01 — Fondasi backend dimulai

- Branch `feature/backend-foundation` sudah tersedia dan digunakan.
- Dependensi ditambahkan lewat npm:
  - runtime: `@prisma/client@7`, `@prisma/adapter-pg`, `pg`, `zod`, `@node-rs/argon2`;
  - dev: `prisma@7`, `tsx`, `vitest`, `@playwright/test`, `dotenv`, `@types/pg`.
- Struktur scaffold dipindah dari `app/` ke `src/app/`; alias `@/*` diubah ke `./src/*`.
- `prisma/schema.prisma` dibuat untuk fondasi auth/access:
  - `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_role_histories`, `sessions`, `login_histories`, `account_tokens`, `user_scopes`;
  - enum `user_status`, `role_change_action`, `login_result`, `account_token_type`, `scope_type`.
- `prisma7.config.ts` dibuat; migration memakai `DIRECT_URL` jika tersedia.
- `src/generated/` ditambahkan ke `.gitignore`; Prisma client berhasil di-generate.
- Script npm ditambahkan: `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate`, `db:seed`, `db:studio`; `build` menjalankan `prisma generate` dulu.
- `src/lib/env.ts` dibuat dengan validasi Zod; `BACKUP_ENABLED=false` tidak memblokir variabel arsip backup yang masih placeholder.
- Backup tetap dinonaktifkan; tidak ada modul/route backup yang dibuat.

Status saat ini: pekerjaan belum di-commit. Migrasi database belum dijalankan.
