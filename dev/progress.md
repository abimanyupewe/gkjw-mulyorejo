# Progress — Backend Foundation

Branch aktif: `feature/backend-foundation` (dari `development`).
Sumber kebenaran: `dev/spec/`; arsip: `dev/doc/`.
Format: entri terbaru di atas.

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
