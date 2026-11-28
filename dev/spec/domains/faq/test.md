# FAQ — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Pembuatan dan validasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAQ-001 | FR-FAQ-001 | Buat FAQ valid | Kategori aktif | POST | 201 `DRAFT`, revisi 1 | P1 |
| TC-FAQ-002 | FR-FAQ-001 | Kategori nonaktif | Kategori nonaktif | POST | 422 `FAQ_CATEGORY_INACTIVE` | P1 |
| TC-FAQ-003 | FR-FAQ-001 | Pertanyaan 151 | — | POST | 422 `FAQ_QUESTION_TOO_LONG` | P1 |
| TC-FAQ-004 | FR-FAQ-002 | Jawaban 501 teks | — | POST | 422 `FAQ_ANSWER_TOO_LONG` | P1 |
| TC-FAQ-005 | FR-FAQ-002 | Jawaban kosong | — | POST `<p></p>` | 422 `FAQ_ANSWER_REQUIRED` | P1 |
| TC-FAQ-006 | FR-FAQ-002 | Bold/italic | — | POST `<strong><em>` | 201, tersimpan | P1 |
| TC-FAQ-007 | FR-FAQ-002 | Bullet list | — | POST `<ul><li>` | 201 | P1 |
| TC-FAQ-008 | FR-FAQ-002 | Link https | — | POST `<a href=\"https://...\">` | 201, `rel` ditambahkan | P1 |
| TC-FAQ-009 | FR-FAQ-002 | Link javascript | — | POST | 422 `FAQ_LINK_INVALID` | P1 |
| TC-FAQ-010 | FR-FAQ-002 | Script | — | POST `<script>` | Ditolak 422 | P1 |
| TC-FAQ-011 | FR-FAQ-002 | Gambar | — | POST `<img>` | 422 `FAQ_IMAGE_NOT_ALLOWED` | P1 |
| TC-FAQ-012 | FR-FAQ-002 | Iframe | — | POST `<iframe>` | 422 `FAQ_EMBED_NOT_ALLOWED` | P1 |
| TC-FAQ-013 | FR-FAQ-002 | Atribut style | — | POST `<p style=...>` | `style` dihapus | P2 |
| TC-FAQ-014 | FR-FAQ-002 | Tempel Word | — | Paste HTML kompleks | Normalisasi ke allowlist | P2 |

## 2. Publikasi, unggulan, arsip

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAQ-020 | FR-FAQ-004 | Terbitkan | Draft lengkap | POST publish | `PUBLISHED`, `publishedAt` | P1 |
| TC-FAQ-021 | FR-FAQ-004 | Publish kategori nonaktif | Kategori nonaktif | Publish | 422 `FAQ_CATEGORY_INACTIVE` | P1 |
| TC-FAQ-022 | FR-FAQ-004 | Arsipkan | Terbit | Archive + alasan | `ARCHIVED`, hilang publik | P1 |
| TC-FAQ-023 | FR-FAQ-004 | Arsip tanpa alasan | — | Archive | 422 `FAQ_ARCHIVE_REASON_REQUIRED` | P1 |
| TC-FAQ-024 | FR-FAQ-004 | Arsip terminal | `ARCHIVED` | Publish/PATCH | 409 `FAQ_ARCHIVED` | P1 |
| TC-FAQ-025 | FR-FAQ-001 | Unggulan draft | `DRAFT` | Set featured | 422 `FAQ_FEATURED_REQUIRES_PUBLISHED` | P1 |
| TC-FAQ-026 | FR-FAQ-001 | 5 unggulan | 5 unggulan | Set ke-6 | 422 `FAQ_FEATURED_LIMIT` | P1 |
| TC-FAQ-027 | FR-FAQ-001 | Urutan unggulan duplikat | 2 unggulan | Set order sama | 409/422 | P2 |
| TC-FAQ-028 | FR-FAQ-004 | Public publish | Draft | Publish | Tampil di `/faq` | P1 |
| TC-FAQ-029 | FR-FAQ-004 | Cache invalidasi | Terbit | GET publik | FAQ baru muncul | P1 |
| TC-FAQ-030 | FR-FAQ-004 | Publish paralel | Dua request | Publish bersamaan | Satu `publishedAt`, idempoten | P2 |

## 3. Kategori dan revisi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAQ-040 | FR-FAQ-001 | Buat kategori | — | POST | 201 | P1 |
| TC-FAQ-041 | FR-FAQ-001 | Slug duplikat | — | POST | 409 `FAQ_SLUG_DUPLICATE` | P2 |
| TC-FAQ-042 | FR-FAQ-001 | Hapus kategori dipakai | 2 FAQ | DELETE | 409 `FAQ_CATEGORY_IN_USE` | P1 |
| TC-FAQ-043 | FR-FAQ-001 | Nonaktifkan kategori | Kategori terbit | PATCH inactive | FAQ hilang publik | P1 |
| TC-FAQ-044 | FR-FAQ-001 | Hapus kategori kosong | Tanpa FAQ | DELETE | 204 | P2 |
| TC-FAQ-045 | FR-FAQ-004 | Revisi otomatis | Edit 2x | GET revisions | 3 revisi | P1 |
| TC-FAQ-046 | FR-FAQ-004 | Pulihkan revisi | 3 revisi | Restore revisi 1 | Revisi 4, isi lama | P1 |
| TC-FAQ-047 | FR-FAQ-004 | Revisi immutable | Ada revisi | PATCH/DELETE | 405/409 | P2 |
| TC-FAQ-048 | FR-FAQ-004 | Edit tanpa izin publish | Role manage saja | PATCH published | 403 `FAQ_PUBLISH_PERMISSION_REQUIRED` | P1 |
| TC-FAQ-049 | FR-FAQ-001 | Konflik edit | Dua editor | PATCH paralel | Satu 409 `FAQ_STALE_DATA` | P2 |

## 4. Tampilan publik dan UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FAQ-060 | FR-FAQ-003 | Kelompok kategori | 3 kategori | GET publik | Urut `sortOrder` | P1 |
| TC-FAQ-061 | FR-FAQ-003 | Urutan item | 2 FAQ | GET | `publishedAt DESC` | P1 |
| TC-FAQ-062 | FR-FAQ-003 | Kategori kosong | Kategori tanpa FAQ | GET | Tidak dirender | P1 |
| TC-FAQ-063 | FR-FAQ-003 | Accordion satu per kategori | 3 item | Buka 2 | Hanya satu terbuka | P1 |
| TC-FAQ-075 | FR-FAQ-003 | Kategori berbeda | 2 kategori | Buka masing-masing | Keduanya boleh terbuka | P2 |
| TC-FAQ-064 | FR-FAQ-003 | Pencarian pertanyaan | — | GET search | Cocok | P1 |
| TC-FAQ-065 | FR-FAQ-003 | Pencarian jawaban | — | GET search | Cocok | P2 |
| TC-FAQ-066 | FR-FAQ-003 | Tanpa hasil | — | Search acak | Empty + Reset | P2 |
| TC-FAQ-067 | FR-FAQ-003 | Anchor | FAQ terbit | Buka `#faq-id` | Item terbuka | P2 |
| TC-FAQ-068 | FR-FAQ-003 | Homepage unggulan | 5 unggulan | Buka `/` | 5 item urut | P1 |
| TC-FAQ-069 | FR-FAQ-003 | Unggulan arsip | 1 unggulan diarsip | Buka homepage | Hilang | P1 |
| TC-FAQ-070 | FR-FAQ-003 | Tanpa JS | — | Buka `/faq` | Jawaban tetap terbaca | P2 |
| TC-FAQ-071 | FR-FAQ-003 | JSON-LD | — | Lihat source | `FAQPage` valid | P2 |
| TC-FAQ-072 | FR-FAQ-003 | Mobile | 375 px | Buka `/faq` | Accordion full width | P2 |
| TC-FAQ-073 | FR-FAQ-003 | Rate limit | — | 241 request/menit | 429 | P3 |
| TC-FAQ-074 | FR-FAQ-002 | Editor tanpa gambar | — | Buka toolbar | Tidak ada tombol gambar | P2 |

## 5. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Validasi/rich text | TC-FAQ-001..014 |
| Publikasi/unggulan | TC-FAQ-020..030 |
| Kategori/revisi | TC-FAQ-040..049 |
| Publik/UI | TC-FAQ-060..075 |
