# Non-Functional Requirements

Angka konkret untuk NFR. Menggantikan DEC-001 (performance), DEC-010 (browser), dan NFR yang masih kualitatif di SRS §4.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-26

## 1. Performance

| ID | Metrik | Target | Cara ukur |
| :--- | :--- | :--- | :--- |
| NFR-PERF-01 | LCP halaman publik (mobile 4G) | p75 ≤ 2,5 s | Vercel Analytics / Lighthouse CI |
| NFR-PERF-02 | TTFB halaman publik | p95 ≤ 800 ms | Vercel Analytics |
| NFR-PERF-03 | Respons API CMS (GET detail) | p95 ≤ 500 ms | log durasi route handler |
| NFR-PERF-04 | Respons API CMS (POST/PATCH) | p95 ≤ 800 ms | log durasi route handler |
| NFR-PERF-05 | Query list dengan pagination | ≤ 300 ms | Prisma query timing |
| NFR-PERF-06 | Query tunggal ke database | p95 ≤ 100 ms | Neon monitoring |
| NFR-PERF-07 | Export laporan (≤ 5.000 baris) | ≤ 30 s | pengukuran manual |
| NFR-PERF-08 | Upload gambar 5 MB | ≤ 10 s | pengukuran manual |
| NFR-PERF-09 | First Load JS halaman publik | ≤ 200 KB gzip | `next build` |
| NFR-PERF-10 | First Load JS halaman CMS | ≤ 350 KB gzip | `next build` |

Batas query:

- Wajib pagination untuk semua list. Tanpa `limit` eksplisit, default 20.
- Maksimum `limit` 100. Permintaan di atas itu ditolak `VALIDATION_ERROR`.
- Export maksimum 50.000 baris per file. Di atas itu ditolak `REPORT_TOO_LARGE`.
- Tidak ada endpoint yang mengembalikan seluruh tabel.

## 2. Availability dan reliability

| ID | Target |
| :--- | :--- |
| NFR-AVL-01 | Uptime bulanan ≥ 99,5% untuk website publik dan CMS |
| NFR-AVL-02 | RPO ≤ 15 menit (Neon PITR), lihat ADR-003 |
| NFR-AVL-03 | RTO ≤ 4 jam restore database, ≤ 8 jam layanan penuh, lihat ADR-004 |
| NFR-AVL-04 | Maintenance mode dapat diaktifkan tanpa deploy |
| NFR-AVL-05 | Kegagalan layanan eksternal (Resend, Cloudinary) tidak menggagalkan operasi inti; operasi ditandai `PENDING` dan di-retry |

Perilaku degradasi:

| Layanan gagal | Perilaku |
| :--- | :--- |
| Resend | Data tetap tersimpan, email masuk `notification_delivery_logs` dengan status `FAILED`, retry maksimal 3 kali dengan backoff 1, 5, 30 menit |
| Cloudinary | Upload ditolak dengan `UPLOAD_SERVICE_UNAVAILABLE`, data tidak tersimpan setengah jalan |
| Neon | Halaman publik menampilkan fallback cache; CMS menampilkan halaman error 503 |

## 3. Security baseline

Detail di `06-arsitektur/` dan ADR terkait. Angka minimum:

| ID | Ketentuan |
| :--- | :--- |
| NFR-SEC-01 | HTTPS wajib di semua environment selain local |
| NFR-SEC-02 | Password: minimal 12 karakter, wajib mengandung huruf dan angka, maksimal 128 karakter, hash Argon2id |
| NFR-SEC-03 | Session idle timeout 30 menit, absolute timeout 8 jam, refresh maksimal sekali per 60 detik |
| NFR-SEC-04 | Login: maksimal 5 gagal per username per 15 menit, 20 gagal per IP per 15 menit, lockout 15 menit |
| NFR-SEC-05 | Reset password: token 32 byte acak, berlaku 60 menit, sekali pakai |
| NFR-SEC-06 | Aktivasi akun: token berlaku 7 hari, sekali pakai |
| NFR-SEC-07 | Semua mutasi data lewat server; tidak ada validasi yang hanya di client |
| NFR-SEC-08 | Setiap export, restore, perubahan role, dan akses NIK dicatat di audit log |
| NFR-SEC-09 | Respons error tidak memuat stack trace, query SQL, atau nama tabel |
| NFR-SEC-10 | Security headers: CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` minimal |

## 4. Rate limiting

| Endpoint | Batas | Kunci |
| :--- | :--- | :--- |
| `POST /api/v1/auth/login` | 5 / 15 menit | username + IP |
| `POST /api/v1/auth/forgot-password` | 3 / 60 menit | email + IP |
| `POST /api/v1/public/contact` | 3 / 10 menit | email, 10 / 10 menit per IP |
| `POST /api/v1/public/events/:slug/registrations` | 5 / jam | IP |
| Endpoint CMS lain | 300 / menit | user ID |
| Endpoint publik lain | 100 / menit | IP |

Respons saat terlampaui: HTTP 429, body `RATE_LIMITED`, header `Retry-After`.

Penyimpanan counter: Upstash Redis. Tidak boleh in-memory karena Vercel serverless (ADR-011).

## 5. Usability dan aksesibilitas

| ID | Ketentuan |
| :--- | :--- |
| NFR-USA-01 | Target WCAG 2.1 level AA |
| NFR-USA-02 | Semua elemen interaktif dapat dijangkau keyboard, focus state terlihat |
| NFR-USA-03 | Kontras teks minimal 4,5:1, teks besar 3:1 |
| NFR-USA-04 | Setiap field punya label, `aria-describedby` untuk pesan error |
| NFR-USA-05 | Setiap aksi tulis memberi feedback: sukses, gagal, atau loading |
| NFR-USA-06 | Operasi berisiko (hapus, restore, ubah status ke `DECEASED`, tutup periode) wajib dialog konfirmasi |
| NFR-USA-07 | Bahasa UI: Indonesia. Tidak ada i18n pada MVP |
| NFR-USA-08 | Format tanggal dan uang mengikuti `01-konvensi.md` §6 |

## 6. Compatibility

| ID | Ketentuan |
| :--- | :--- |
| NFR-COM-01 | Chrome, Edge, Firefox, Safari dua versi terakhir |
| NFR-COM-02 | iOS Safari 16+, Android Chrome |
| NFR-COM-03 | Breakpoint: 640, 768, 1024, 1280 px |
| NFR-COM-04 | Lebar minimum yang didukung: 360 px |
| NFR-COM-05 | Tidak ada dukungan Internet Explorer |

## 7. Maintainability

| ID | Ketentuan |
| :--- | :--- |
| NFR-MAI-01 | TypeScript strict, tanpa `any` di boundary API/database |
| NFR-MAI-02 | Coverage unit test minimal 70% untuk folder `application/` dan `domain/` |
| NFR-MAI-03 | Semua migration masuk version control dan diuji di Development sebelum Staging |
| NFR-MAI-04 | CI wajib lulus sebelum merge: `tsc`, ESLint, Vitest, `prisma validate`, build |
| NFR-MAI-05 | Setiap modul punya README singkat: tanggung jawab, tabel, permission, dependensi |

## 8. Kapasitas

Asumsi perencanaan MVP:

| Hal | Asumsi |
| :--- | :--- |
| Anggota jemaat | ≤ 2.000 |
| Keluarga | ≤ 800 |
| CMS user | ≤ 50 |
| Event aktif bersamaan | ≤ 20 |
| Foto galeri | ≤ 10.000 |
| Dokumen | ≤ 5.000 |
| Transaksi keuangan per tahun | ≤ 5.000 |
| Baris audit log per bulan | ≤ 200.000 |
| Pengunjung publik harian | ≤ 3.000 |

Di atas angka ini perlu evaluasi index dan arsitektur, bukan optimasi prematur.

## 9. Observability

| ID | Ketentuan |
| :--- | :--- |
| NFR-OBS-01 | Setiap request punya `requestId` yang dikembalikan di header `X-Request-Id` dan di body error |
| NFR-OBS-02 | Log terstruktur JSON: timestamp, level, requestId, userId, module, action, durasi |
| NFR-OBS-03 | Error 5xx dicatat ke `system_error_logs` hanya di environment Production |
| NFR-OBS-04 | Data sensitif tidak masuk log: password, token, NIK, isi pesan kontak |
| NFR-OBS-05 | Retensi log aplikasi 30 hari di platform, error log 90 hari di database |

## 10. Batasan data

| ID | Ketentuan |
| :--- | :--- |
| NFR-DAT-01 | Semua operasi multi-tabel memakai transaksi database |
| NFR-DAT-02 | Tidak ada hard delete untuk anggota, keluarga, transaksi keuangan, audit log, dokumen terbit |
| NFR-DAT-03 | Nomor dokumen dan business ID tidak pernah dipakai ulang |
| NFR-DAT-04 | Saldo akun dihitung dari jurnal posted, bukan disimpan sebagai kolom yang bisa diedit |
| NFR-DAT-05 | Retensi mengikuti ADR-002 |
