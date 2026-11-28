# Website Configuration — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Navigasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WEB-001 | FR-WEB-001 | Tambah menu internal | Login KONTEN | POST `/navigation` | 201, tampil di header | P1 |
| TC-WEB-002 | FR-WEB-001 | Tambah menu eksternal | — | POST URL `https://` | 201, target `_blank` | P1 |
| TC-WEB-003 | FR-WEB-001 | URL `javascript:` | — | POST | 422 `WEB_NAV_URL_INVALID` | P1 |
| TC-WEB-004 | FR-WEB-001 | URL `//evil.com` | — | POST | 422 `WEB_NAV_URL_INVALID` | P1 |
| TC-WEB-005 | FR-WEB-001 | Internal tanpa `/` | — | POST `berita` | 422 `WEB_NAV_URL_INVALID` | P1 |
| TC-WEB-006 | FR-WEB-001 | Submenu level 2 | Induk level 1 | POST parent | 201 | P1 |
| TC-WEB-007 | FR-WEB-001 | Submenu level 3 | Induk level 2 | POST parent | 422 `WEB_NAV_DEPTH` | P1 |
| TC-WEB-008 | FR-WEB-001 | Induk beda lokasi | Induk FOOTER | POST HEADER | 422 `WEB_NAV_PARENT_INVALID` | P2 |
| TC-WEB-009 | FR-WEB-001 | 8 menu utama | 7 top-level | POST ke-8 | 422 `WEB_NAV_LIMIT` | P1 |
| TC-WEB-010 | FR-WEB-001 | Total header 13 | 12 item | POST | 422 `WEB_NAV_LIMIT` | P2 |
| TC-WEB-011 | FR-WEB-001 | Reorder drag | 3 item | PUT reorder | Urutan baru tersimpan | P1 |
| TC-WEB-012 | FR-WEB-001 | Reorder siklus | A parent B | PUT B parent A | 422 `WEB_NAV_DEPTH` | P2 |
| TC-WEB-013 | FR-WEB-001 | Hapus induk | Punya 2 anak | DELETE tanpa confirm | 409 `WEB_CONFIRM_REQUIRED` | P1 |
| TC-WEB-014 | FR-WEB-001 | Hapus induk konfirmasi | — | DELETE confirm | 204, anak terhapus | P1 |
| TC-WEB-015 | FR-WEB-001 | Menu nonaktif | Item aktif | PATCH false | Hilang dari publik | P1 |
| TC-WEB-016 | FR-WEB-001 | Induk nonaktif | Anak aktif | Nonaktifkan induk | Anak ikut hilang | P1 |
| TC-WEB-017 | FR-WEB-001 | Label duplikat | — | POST label sama | 422/409 | P3 |
| TC-WEB-018 | FR-WEB-001 | Simpan tanpa izin | AG read-only | PATCH | 403 | P1 |

## 2. Footer dan pengumuman

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WEB-020 | FR-WEB-002 | Buat grup | — | POST nav footer group | Tampil di footer | P1 |
| TC-WEB-021 | FR-WEB-002 | 5 grup | 4 grup | POST grup ke-5 | 422 | P1 |
| TC-WEB-022 | FR-WEB-002 | 9 tautan/grup | 8 tautan | POST ke-9 | 422 | P2 |
| TC-WEB-023 | FR-WEB-002 | Grup kosong | Grup tanpa tautan | Buka publik | Grup tidak dirender | P2 |
| TC-WEB-024 | FR-WEB-002 | Copyright token | `© {year}` | Buka publik | Tahun berjalan | P2 |
| TC-WEB-025 | FR-WEB-002 | Sosial duplikat | Instagram ada | POST Instagram | 422 `WEB_SOCIAL_DUPLICATE` | P2 |
| TC-WEB-026 | FR-WEB-003 | Buat pengumuman | — | POST | 201, tampil | P1 |
| TC-WEB-027 | FR-WEB-003 | Periode belum mulai | `startsAt` besok | Buka publik | Tidak tampil | P1 |
| TC-WEB-028 | FR-WEB-003 | Periode berakhir | `endsAt` kemarin | Buka publik | Tidak tampil | P1 |
| TC-WEB-029 | FR-WEB-003 | 6 aktif | 5 aktif | Aktifkan ke-6 | 422 `WEB_ANNOUNCEMENT_LIMIT` | P1 |
| TC-WEB-030 | FR-WEB-003 | Link label tanpa URL | — | POST | 422 `WEB_ANNOUNCEMENT_LINK_REQUIRED` | P2 |
| TC-WEB-031 | FR-WEB-003 | Dismiss | Pengumuman tampil | Klik tutup, reload | Tetap tertutup di sesi | P2 |
| TC-WEB-032 | FR-WEB-003 | Reduced motion | 2 pengumuman | Emulasi | Statis, tanpa rotasi | P2 |
| TC-WEB-033 | FR-WEB-003 | HTML di pesan | `<script>` | POST | Ter-escape | P1 |

## 3. Tema musiman

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WEB-040 | FR-WEB-004 | Buat tema terjadwal | — | POST | 201 | P1 |
| TC-WEB-041 | FR-WEB-004 | Tema berlaku | Periode sekarang | Buka publik | Token tema dipakai | P1 |
| TC-WEB-042 | FR-WEB-004 | Periode overlap | Tema A aktif | POST B overlap | 409 `WEB_THEME_OVERLAP` | P1 |
| TC-WEB-043 | FR-WEB-004 | Aktivasi manual | Tema A manual | Aktifkan B | A nonaktif, B aktif | P1 |
| TC-WEB-044 | FR-WEB-004 | Dua manual paralel | — | Activate bersamaan | Hanya satu `forceActive` | P1 |
| TC-WEB-045 | FR-WEB-004 | Tema berakhir | `endsAt` lewat | Buka publik | Kembali default | P1 |
| TC-WEB-046 | FR-WEB-004 | Hapus tema aktif | `forceActive` | DELETE | 409 `WEB_THEME_ACTIVE` | P1 |
| TC-WEB-047 | FR-WEB-004 | Nonaktifkan lalu hapus | Manual aktif | Deactivate + DELETE | 204 | P2 |
| TC-WEB-048 | FR-WEB-004 | Kontras rendah | `#FFFF00` | POST | 422 `WEB_THEME_CONTRAST` | P1 |
| TC-WEB-049 | FR-WEB-004 | Hero 16:9 | 1920×1080 | Upload | 200 | P1 |
| TC-WEB-050 | FR-WEB-004 | Hero 1:1 | 1200×1200 | Upload | 422 `UPLOAD_IMAGE_ASPECT_INVALID` | P1 |
| TC-WEB-051 | FR-WEB-004 | Periode invalid | `endsAt` < `startsAt` | POST | 422 `WEB_THEME_PERIOD` | P2 |
| TC-WEB-052 | FR-WEB-004 | Tanpa flash | Tema aktif | Hard reload | Warna benar sebelum paint | P2 |

## 4. Pengaturan dan publik

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-WEB-060 | FR-WEB-005 | Simpan identitas | — | PATCH settings | 200, publik berubah | P1 |
| TC-WEB-061 | FR-WEB-005 | Nama < 3 | — | PATCH | 422 | P1 |
| TC-WEB-062 | FR-WEB-005 | Email invalid | — | PATCH | 422 | P1 |
| TC-WEB-063 | FR-WEB-005 | WhatsApp 08 | — | PATCH | 422 | P2 |
| TC-WEB-064 | FR-WEB-005 | Meta title > 60 | — | PATCH | 422 | P2 |
| TC-WEB-065 | FR-WEB-005 | Meta fallback | Meta kosong | Buka publik | Nama + tagline | P1 |
| TC-WEB-066 | FR-WEB-005 | Logo valid | PNG 500×500 | Upload | 200, tampil | P1 |
| TC-WEB-067 | FR-WEB-005 | Logo SVG | — | Upload | 422 `UPLOAD_TYPE_NOT_ALLOWED` | P1 |
| TC-WEB-068 | FR-WEB-005 | Favicon 256 | — | Upload | 422 | P2 |
| TC-WEB-069 | FR-WEB-005 | OG 1:1 | — | Upload | 422 | P2 |
| TC-WEB-070 | FR-WEB-005 | Sosial 7 | 6 sosial | Tambah | 422 `WEB_SOCIAL_LIMIT` | P2 |
| TC-WEB-071 | FR-WEB-005 | Konflik settings | Dua admin | PATCH paralel | Satu 409 `WEB_STALE_DATA` | P2 |
| TC-WEB-072 | FR-WEB-005 | Publik site-config | — | GET | Header/footer/announcement/theme | P1 |
| TC-WEB-073 | FR-WEB-005 | Cache invalidasi | Ubah settings | GET publik | Nilai baru | P1 |
| TC-WEB-074 | FR-WEB-005 | Rate limit publik | — | 241 request/menit | 429 | P3 |
| TC-WEB-075 | FR-WEB-001 | Mobile drawer | 390 px | Buka menu | Drawer, fokus terperangkap | P2 |
| TC-WEB-076 | FR-WEB-002 | Footer mobile | 390 px | Buka footer | Accordion, tanpa overflow | P2 |

## 5. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Navigasi | TC-WEB-001..018 |
| Footer/pengumuman | TC-WEB-020..033 |
| Tema | TC-WEB-040..052 |
| Pengaturan/publik | TC-WEB-060..076 |
