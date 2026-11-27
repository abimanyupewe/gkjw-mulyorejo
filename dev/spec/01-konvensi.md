# Konvensi Spesifikasi

Dokumen ini menetapkan aturan penulisan seluruh file di `dev/spec/`. Semua spesifikasi domain wajib mengikuti konvensi ini agar konsisten dan bisa ditelusuri.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-26

---

## 1. Status dan versi dokumen

| Status | Arti |
| :--- | :--- |
| Draft | Masih ditulis, belum bisa dipakai sebagai acuan implementasi |
| Review | Lengkap, menunggu review stakeholder |
| Approved | Disetujui, menjadi acuan implementasi |
| Provisional | Dipakai sementara, menunggu konfirmasi pihak gereja |

Setiap file punya header: `**Versi:**`, `**Status:**`, `**Terakhir diperbarui:**`. Format tanggal `YYYY-MM-DD`.

Keputusan yang belum final dicatat di ADR dengan status `Provisional`, bukan disebar sebagai catatan lepas di file domain.

## 2. Struktur folder domain

Satu domain = satu folder di `dev/spec/domains/<domain>/`:

```
domains/<domain>/
├── requirement.md   ← FR lengkap, aktor, alur, validasi, pesan error, AC
├── data.md          ← tabel, kolom, constraint, index, klasifikasi, retensi
├── api.md           ← endpoint, request, response, kode error
├── ui.md            ← layar, urutan field, state, teks tombol, pesan error
└── test.md          ← test case turunan FR
```

Domain kecil (`faq`, `gallery`) boleh menggabungkan `ui.md` ke `requirement.md`. Domain kompleks (`finance`, `administration`) boleh menambah `workflow.md` untuk state machine dan aturan transisi.

## 3. Template requirement.md

```markdown
# <Domain> — Requirement

## 1. Ringkasan
Satu paragraf: domain ini mengelola apa, siapa aktornya, batasannya.

## 2. Aktor dan permission
| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |

## 3. Functional requirements

### FR-XXX-001 — <judul>

**Aktor:** <role> · **Permission:** `<module.action>` · **Priority:** Must | Should | Could

**Precondition:**
- ...

**Alur utama:**
1. ...
2. Sistem merespons ...

**Alur alternatif / exception:**
| Kondisi | Perilaku sistem |
| :--- | :--- |

**Validasi:**
| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |

**Aturan bisnis terkait:** BR-xxx
**Audit event:** `<EVENT_NAME>` — field yang dicatat: ...
**Acceptance criteria:**
- Given ... When ... Then ...
```

Aturan penulisan FR:

- Satu FR = satu aksi pengguna yang bisa diterima atau ditolak sistem.
- Jangan menulis "sistem mendukung X" tanpa alur. Setiap kalimat harus bisa diuji.
- Semua nilai yang bisa ditolak wajib punya pesan error di tabel validasi.
- Alur alternatif wajib memuat minimal: input tidak valid, permission ditolak, data tidak ditemukan, konflik data, kegagalan layanan eksternal (bila ada).

## 4. Konvensi pesan error

Bahasa Indonesia, kalimat lengkap, diakhiri titik. Kode error stabil dalam `UPPER_SNAKE_CASE`.

| Tipe | Contoh pesan | Contoh kode |
| :--- | :--- | :--- |
| Wajib diisi | `Nama lengkap wajib diisi.` | `MBR_NAME_REQUIRED` |
| Terlalu panjang | `Nama lengkap maksimal 100 karakter.` | `MBR_NAME_TOO_LONG` |
| Format salah | `Nomor telepon harus 9–15 digit, boleh diawali +62.` | `MBR_PHONE_INVALID` |
| Duplikat | `NIK sudah terdaftar pada anggota lain.` | `MBR_NIK_DUPLICATE` |
| Ditolak aturan bisnis | `Anggota ini sudah terdaftar pada keluarga lain.` | `FAM_MEMBER_ALREADY_ASSIGNED` |
| Tidak ditemukan | `Data anggota tidak ditemukan.` | `MBR_NOT_FOUND` |
| Permission | `Anda tidak memiliki akses untuk mengubah data anggota.` | `AUTH_FORBIDDEN` |

Pesan tidak boleh membocorkan informasi sensitif (keberadaan akun, isi data orang lain, stack trace).

## 5. Identifier dan enumerasi

| Hal | Aturan |
| :--- | :--- |
| Primary key | UUID v7, kolom `id` |
| Business ID | `MBR-000001`, `FAM-000001` — 6 digit, zero-padded, sekuensial per entitas, unik, immutable |
| Enum di database | `UPPER_SNAKE_CASE`: `PENDING_VERIFICATION` |
| Enum di API | Sama dengan database, string |
| Enum di UI | Bahasa Indonesia lewat label map, bukan nilai mentah |
| Nama permission | `module.action`, lowercase, contoh `members.create` |
| Nama tabel | `snake_case`, plural: `member_status_histories` |
| Model Prisma | `PascalCase`, singular: `Member`, `MemberStatusHistory` |
| Nama file modul | `kebab-case`: `member-service.ts` |
| Audit event | `UPPER_SNAKE_CASE`: `MEMBER_CREATED` |

## 6. Waktu, angka, dan teks

- Timestamp disimpan UTC (`timestamptz`), ditampilkan `Asia/Jakarta` (WIB, UTC+7). Tidak ada DST di Indonesia.
- Format tampilan tanggal: `26 November 2026`; tanggal + waktu: `26 November 2026, 09.30 WIB`.
- Input tanggal dari pengguna dianggap WIB.
- Mata uang: IDR. Disimpan `Decimal(18,2)`, ditampilkan tanpa desimal: `Rp 1.250.000`.
- Angka desimal lain memakai titik desimal, pemisah ribuan titik pada tampilan Indonesia.
- Nomor telepon: disimpan ternormalisasi `+62...`, input menerima `08...` dan `+62...`.
- NIK: 16 digit, disimpan sebagai string (bukan angka).
- Teks bebas: escape HTML di render, tidak menyimpan HTML dari input pengguna kecuali field rich text yang sudah disanitasi.

## 7. Konvensi API

Lihat `06-arsitektur/api-conventions.md`. Ringkas:

- Base path `/api/v1`, resource-oriented, plural, kebab-case.
- Sukses: `{ "data": ..., "meta": ... }`.
- Error: `{ "error": { "code", "message", "details": [], "requestId": "" } }`.
- Pagination: `page` (default 1), `limit` (default 20, maks 100).
- Filter dan sort hanya pada field yang diizinkan, divalidasi Zod di server.
- Setiap endpoint tercantum di `api.md` domain dan di `openapi.yaml` saat implementasi.

## 8. Template data.md

```markdown
# <Domain> — Data

## 1. Entity relationship
Diagram Mermaid atau daftar relasi.

## 2. Tabel

### <table_name>
| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |

**Index:** ...
**Aturan hapus:** soft delete / restrict / cascade (sebutkan alasan)
**Retensi:** ...
```

Klasifikasi data mengikuti SRS: `Public`, `Internal`, `Confidential`, `Restricted`.

## 9. Template test.md

```markdown
# <Domain> — Test Case

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-MBR-001 | FR-MBR-001 | ... | ... | 1. ... | ... | P1 |
```

Aturan:

- Setiap FR minimal punya satu test case happy path dan satu negative case.
- Test case untuk permission wajib ada pada setiap FR yang punya permission.
- Priority: `P1` (blokir rilis), `P2` (penting), `P3` (nice to have).
- Skenario ditulis sebagai perilaku, bukan nama fungsi.

## 10. Traceability

Rantai wajib: `PRD → SRS (FR-xxx) → requirement.md → data.md/api.md/ui.md → test.md (TC-xxx) → implementasi`.

- ID FR dipertahankan sama dengan SRS bila requirement-nya sama. FR baru memakai nomor lanjutan.
- Setiap FR mencantumkan tabel dan endpoint yang dipakai.
- Setiap TC mencantumkan ID FR.

## 11. Definition of Ready untuk satu domain

Domain dianggap siap diimplementasikan bila:

- Semua FR punya alur utama, alur alternatif, dan tabel validasi.
- Semua tabel dan kolom di `data.md` sudah final, termasuk constraint dan index.
- Semua endpoint di `api.md` punya contoh request dan response.
- Semua layar di `ui.md` punya state `loading`, `empty`, `error`, dan pesan error field.
- Permission tiap aksi terdaftar di `permission-matrix.md`.
- Test case `P1` sudah ada untuk setiap FR.
- Tidak ada pertanyaan terbuka tanpa ADR atau catatan `provisional`.

## 12. Larangan

- Jangan menulis "dapat", "mendukung", "memungkinkan" tanpa detail perilaku.
- Jangan menyalin isi dokumen lain. Rujuk dengan path relatif.
- Jangan menaruh keputusan teknis baru di file domain. Buat ADR.
- Jangan memakai istilah Inggris dan Indonesia bergantian untuk hal yang sama. Pilih satu, catat di glossary.
