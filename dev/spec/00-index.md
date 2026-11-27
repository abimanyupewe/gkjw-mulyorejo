# Spesifikasi GKJW Jemaat Mulyorejo

Indeks dan peta status seluruh spesifikasi di `dev/spec/`.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-27

## 1. Status keseluruhan

| Gelombang | Isi | Status | Jumlah file |
| :--- | :--- | :--- | :--- |
| Wave 0 | Konvensi, glossary, role, permission, NFR, ADR, arsitektur | Selesai (Draft) | 26 |
| Wave 1 | Domain `auth`, `members`, `families` | Selesai (Draft) | 15 |
| Wave 2 | `organization`, `ministries`, `worship` | Selesai (Draft) | 15 |
| Wave 3 | `events`, `administration` | Selesai (Draft) | 10 |
| Wave 4 | `finance` | Selesai (Draft) | 5 |
| Wave 5 | `content`, `gallery`, `website-config`, `faq`, `contact`, `documents` | Belum dimulai | — |
| Wave 6 | `notifications`, `reporting`, `audit-log`, `monitoring`, `backup` | Belum dimulai | — |

Dokumen lama di `dev/` dan `dev/doc/` tetap menjadi arsip dan tidak diubah. Bila terjadi perbedaan, dokumen di `dev/spec/` yang berlaku.

## 2. Struktur folder

```
dev/spec/
├── 00-index.md                  ← file ini
├── 01-konvensi.md               ← aturan penulisan, template, konvensi ID dan error
├── 02-glossary.md               ← istilah gereja dan teknis
├── 03-roles-permissions/
│   ├── roles.md                 ← 12 role kanonik
│   └── permission-matrix.md     ← permission per modul dan data scope
├── 04-nfr.md                    ← performance, security, rate limit, aksesibilitas
├── 05-adr/                      ← ADR-001..ADR-015
├── 06-arsitektur/
│   ├── architecture.md          ← layer, modul, batas, request flow
│   ├── erd.md                   ← ERD global dan constraint
│   ├── api-conventions.md       ← envelope, pagination, error, konkurensi
│   ├── design-system.md         ← warna, tipografi, komponen, state
│   └── upload-security.md       ← allowlist, signed URL, risiko
└── domains/
    ├── auth/                    ← requirement, data, api, ui, test
    ├── members/
    └── families/
```

## 3. Urutan baca

Untuk implementasi baru:

1. `01-konvensi.md` — aturan main.
2. `03-roles-permissions/roles.md` dan `permission-matrix.md` — siapa boleh apa.
3. `06-arsitektur/architecture.md` dan `api-conventions.md` — bentuk kode dan API.
4. `06-arsitektur/erd.md` — relasi data.
5. `04-nfr.md` — angka yang harus dipenuhi.
6. Folder domain yang dikerjakan.
7. ADR terkait saat mengambil keputusan teknis.

## 4. Status domain

| Domain | Requirement | Data | API | UI | Test | Siap review |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Auth | [requirement](domains/auth/requirement.md) | [data](domains/auth/data.md) | [api](domains/auth/api.md) | [ui](domains/auth/ui.md) | [test](domains/auth/test.md) | Ya |
| Members | [requirement](domains/members/requirement.md) | [data](domains/members/data.md) | [api](domains/members/api.md) | [ui](domains/members/ui.md) | [test](domains/members/test.md) | Ya |
| Families | [requirement](domains/families/requirement.md) | [data](domains/families/data.md) | [api](domains/families/api.md) | [ui](domains/families/ui.md) | [test](domains/families/test.md) | Ya |

"Siap review" berarti file lengkap menurut Definition of Ready di `01-konvensi.md` §11. Status dokumen tetap Draft sampai direview pemilik proses.

## 5. Ringkasan ADR

| ADR | Judul | Status |
| :--- | :--- | :--- |
| [ADR-001](05-adr/ADR-001.md) | Target performa | Accepted |
| [ADR-002](05-adr/ADR-002.md) | Retensi data | Provisional |
| [ADR-003](05-adr/ADR-003.md) | RPO ≤ 15 menit | Provisional |
| [ADR-004](05-adr/ADR-004.md) | RTO restore | Provisional |
| [ADR-005](05-adr/ADR-005.md) | Chart of Accounts 5 kelas | Provisional |
| [ADR-006](05-adr/ADR-006.md) | Tutup buku bulanan | Accepted |
| [ADR-007](05-adr/ADR-007.md) | Format nomor dokumen | Accepted |
| [ADR-008](05-adr/ADR-008.md) | Model permission dan scope | Accepted |
| [ADR-009](05-adr/ADR-009.md) | Kontrak API | Accepted |
| [ADR-010](05-adr/ADR-010.md) | Target browser dan aksesibilitas | Accepted |
| [ADR-011](05-adr/ADR-011.md) | Scanning keamanan dan CI | Accepted |
| [ADR-012](05-adr/ADR-012.md) | Upload security, tanpa malware scanning | Accepted |
| [ADR-013](05-adr/ADR-013.md) | Retensi backup | Accepted |
| [ADR-014](05-adr/ADR-014.md) | Notifikasi wajib | Accepted |
| [ADR-015](05-adr/ADR-015.md) | Matriks approval keuangan | Provisional |

ADR Provisional wajib dikonfirmasi gereja sebelum modul terkait masuk production. Sampai dikonfirmasi, nilainya adalah default yang dipakai implementasi.

## 6. Kontradiksi dokumen lama yang diselesaikan

| Isu | Dokumen lama | Keputusan di `dev/spec/` |
| :--- | :--- | :--- |
| Jumlah role | PRD 13, Security 8, SDD 8 | 12 role CMS; Public User bukan role (`roles.md`) |
| Nama branch integrasi | DevDoc `develop`, repo `development` | `development` |
| Middleware | SDD `middleware.ts` | `src/proxy.ts` (Next.js 16) |
| Format ID anggota | `MBR-XXXXXX` dan `MBR-xxxxx` | `MBR-000001`, 6 digit |
| Format ID keluarga | tidak konsisten | `FAM-000001`, 6 digit |
| Rasio foto galeri | PRD 16:9 | 1:1 untuk galeri dan foto anggota; 16:9 untuk banner/hero (`upload-security.md` §3) |
| Status finance | tanpa `POSTED` | `DRAFT`, `SUBMITTED`, `VERIFIED`, `APPROVED`, `POSTED` |
| Buka ulang periode | hanya bendahara_umum | `super_admin` atas permintaan `bendahara_umum` (ADR-006) |
| Malware scanning | wajib (DevDoc, Security) | Ditunda, risiko diterima (ADR-012) |
| Performance | kualitatif | Angka konkret (ADR-001, `04-nfr.md`) |
| Retensi backup | tidak ada | 14 hari / 8 minggu / 12 bulan (ADR-013) |
| Permission matrix | DEC-008 masih Open | Ditutup oleh `permission-matrix.md` |

## 7. Pertanyaan terbuka

| Hal | Dampak | Tindakan |
| :--- | :--- | :--- |
| Kompatibilitas Auth.js dengan Next.js 16 | Seluruh domain auth | Spike sebelum implementasi auth (ADR-011) |
| Penyimpanan dokumen privat | Domain documents, administration | Pilih bucket privat vs Cloudinary private; konfirmasi sebelum wave 5 |
| Persetujuan foto anak | Domain members, gallery | Alur persetujuan tercatat belum final; `consent_confirmed` dipakai sementara |
| Delegasi approval saat ketua majelis tidak aktif | Domain finance | Perlu aturan delegasi yang tercatat; ADR-015 §konsekuensi |
| Ambang Rp 5.000.000 | Domain finance | Konfirmasi gereja; ADR-015 Provisional |
| Retensi data | Semua domain | Konfirmasi gereja; ADR-002 Provisional |

## 8. Cara menambah domain baru

1. Buat folder `dev/spec/domains/<domain>/`.
2. Tulis `requirement.md`: FR, aktor, permission, alur alternatif, tabel validasi, pesan error, audit event, acceptance criteria.
3. Periksa permission baru di `permission-matrix.md`; tambahkan bila perlu.
4. Tulis `data.md`: tabel, kolom, constraint, index, klasifikasi, retensi.
5. Tulis `api.md` mengikuti `api-conventions.md`.
6. Tulis `ui.md` mengikuti `design-system.md`.
7. Tulis `test.md`: minimal satu happy path dan satu negative case per FR.
8. Perbarui tabel status di file ini.
9. Bila ada keputusan teknis baru, buat ADR; jangan menyisipkannya di file domain.

## 9. Definition of Done dokumen

| Kriteria | Wave 0 | Wave 1 | Wave 2 | Wave 3 | Wave 4 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Semua FR punya alur dan validasi | — | Ya | Ya | Ya | Ya |
| Semua tabel dan index didefinisikan | — | Ya | Ya | Ya | Ya |
| Semua endpoint punya contoh | — | Ya | Ya | Ya | Ya |
| Semua layar punya state loading/empty/error | — | Ya | Ya | Ya | Ya |
| Setiap FR punya TC | — | Ya | Ya | Ya | Ya |
| Permission terdaftar di matriks | Ya | Ya | Ya | Ya | Ya |
| Tidak ada keputusan terbuka tanpa ADR | Ya | Ya | Ya | Ya | Ya |
| Review stakeholder | Belum | Belum | Belum | Belum | Belum |

## 10. Traceability ke dokumen lama

| Dokumen lama | Bagian yang digantikan |
| :--- | :--- |
| PRD | Scope modul, daftar fitur, out-of-scope |
| SRS | FR-AUTH, FR-MBR, FR-FAM, BR, NFR, DEC |
| SDD | Arsitektur, permission pattern, domain tabel, API |
| Development Document | Coding standards, Git flow, design token, upload security |
| Security Specification | Auth, session, upload, privacy |
| Administrator Manual | Prosedur admin dan role |
| User Guide | Alur UI anggota dan keluarga |
| Testing Strategy | Format test case dan prioritas |
