# FAQ — Requirement

Pengelolaan pertanyaan umum: kategori, pertanyaan, jawaban rich text sederhana, publikasi, arsip, kurasi homepage, dan riwayat revisi.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/faq` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

FAQ adalah kumpulan pertanyaan dan jawaban pendek yang dikelompokkan per kategori. Hanya FAQ `PUBLISHED` pada kategori aktif yang tampil publik. Jawaban memakai rich text terbatas tanpa gambar dan PDF.

Batas domain:

- FAQ bukan dokumen; unduhan tidak didukung.
- Kategori FAQ hanya untuk pengelompokan tampilan.
- FAQ unggulan homepage maksimal lima dan wajib terbit.
- Setiap perubahan menghasilkan revisi append-only.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat FAQ CMS | `faq.read` | AG, KONTEN |
| Membuat/mengubah FAQ dan kategori | `faq.manage` | KONTEN |
| Mempublikasikan | `faq.publish` | AG, KONTEN |
| Mengarsipkan | `faq.publish` | AG, KONTEN |
| Melihat FAQ publik | tanpa login | — |

Catatan: tidak ada penjadwalan FAQ pada MVP. `faq.publish` mencakup publikasi dan arsip. Mengubah FAQ `PUBLISHED` memerlukan `faq.publish` karena langsung tampil.

## 3. Status dan transisi

| Status | Arti | Tampil publik |
| :--- | :--- | :--- |
| `DRAFT` | Disusun | Tidak |
| `PUBLISHED` | Terbit | Ya, bila kategori aktif |
| `ARCHIVED` | Diarsipkan | Tidak |

| Dari | Aksi | Ke | Permission | Syarat |
| :--- | :--- | :--- | :--- | :--- |
| `DRAFT` | Publish | `PUBLISHED` | `faq.publish` | Validasi lengkap |
| `DRAFT` | Archive | `ARCHIVED` | `faq.publish` | Alasan |
| `PUBLISHED` | Archive | `ARCHIVED` | `faq.publish` | Alasan |
| `PUBLISHED` | Edit | `PUBLISHED` | `faq.manage` + `faq.publish` | Revisi baru |
| `ARCHIVED` | — | terminal | — | Tidak dapat diubah |

## 4. Functional requirements

### FR-FAQ-001 — FAQ Management

**Aktor:** pengelola_konten · **Permission:** `faq.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/faq`.
2. Pelaku memilih kategori atau membuat kategori baru.
3. Pelaku menambah FAQ: pertanyaan, jawaban rich text, kategori, unggulan homepage.
4. Sistem menyimpan `DRAFT` dan revisi ke-1.
5. Pelaku mengubah, menerbitkan, atau mengarsipkan.
6. Setiap perubahan sukses membuat revisi baru; riwayat dapat dilihat dan dipulihkan.

**Validasi kategori:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `name` | 2–80, unik case-insensitive | `Nama kategori wajib diisi (2–80 karakter).` |
| `slug` | 2–80, unik, kebab-case | `Slug kategori tidak valid atau sudah dipakai.` |
| `description` | maks 200 | `Deskripsi maksimal 200 karakter.` |
| `sortOrder` | 0–999 | `Urutan harus 0–999.` |
| `isActive` | boolean | — |

**Validasi FAQ:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `categoryId` | wajib, kategori ada | `Kategori wajib dipilih.` |
| `question` | 5–150 | `Pertanyaan wajib diisi (5–150 karakter).` |
| `answerHtml` | rich text; teks 20–500 | `Jawaban wajib diisi (20–500 karakter).` |
| `isFeatured` | boolean; maks 5 total; hanya `PUBLISHED` | `Maksimal 5 FAQ unggulan.` |
| `featuredOrder` | 0–4; unik bila unggulan | `Urutan unggulan tidak valid.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Hapus kategori yang masih punya FAQ | 409 `FAQ_CATEGORY_IN_USE`; nonaktifkan |
| Nonaktifkan kategori | FAQ tetap ada; tidak tampil publik |
| Kategori nonaktif dipilih | 422 `FAQ_CATEGORY_INACTIVE` |
| Unggulan ke-6 | 422 `FAQ_FEATURED_LIMIT` |
| Unggulan saat `DRAFT` | 422 `FAQ_FEATURED_REQUIRES_PUBLISHED` |
| Arsip tanpa alasan | 422 `FAQ_ARCHIVE_REASON_REQUIRED` |
| Edit FAQ `PUBLISHED` tanpa `faq.publish` | 403 `FAQ_PUBLISH_PERMISSION_REQUIRED` |
| Edit FAQ `ARCHIVED` | 409 `FAQ_ARCHIVED` |
| Hapus FAQ | Tidak tersedia; gunakan arsip |
| Dua editor bersamaan | Satu 409 `FAQ_STALE_DATA` |

**Aturan bisnis:** jawaban disimpan sebagai HTML tersanitasi dan teks polos untuk validasi/pencarian. Revisi append-only menyimpan snapshot pertanyaan, jawaban, kategori, status, dan unggulan. Memulihkan revisi membuat revisi baru (nomor bertambah), bukan menimpa riwayat. Pemulihan hanya mengembalikan pertanyaan, jawaban, kategori, dan unggulan; status dan `publishedAt` tidak berubah. Kategori dihapus permanen hanya bila tidak dipakai.

**Audit:** `FAQ_CREATED`, `FAQ_UPDATED`, `FAQ_PUBLISHED`, `FAQ_ARCHIVED`, `FAQ_REVISION_RESTORED`, `FAQ_CATEGORY_CREATED`, `FAQ_CATEGORY_UPDATED`, `FAQ_CATEGORY_DELETED`.

**Acceptance criteria:**

- Given FAQ valid, Then `DRAFT` dan revisi 1.
- Given kategori dipakai, When dihapus, Then 409.
- Given 6 unggulan, Then 422.
- Given arsip, Then hilang dari publik.
- Given revisi lama dipulihkan, Then revisi baru dibuat.

---

### FR-FAQ-002 — FAQ Validation and Rich Text

**Aktor:** pengelola_konten · **Permission:** `faq.manage`, `faq.publish` · **Priority:** Must

**Alur utama:**

1. Pelaku mengetik jawaban pada editor rich text.
2. Toolbar menyediakan bold, italic, paragraf, bullet, dan link.
3. Sistem menyimpan HTML tersanitasi dan menghitung panjang teks polos.
4. Saat publikasi, sistem memvalidasi ulang batas dan sanitasi.

**Aturan rich text:**

| Fitur | Tag yang diizinkan | Aturan |
| :--- | :--- | :--- |
| Bold | `strong`, `b` | — |
| Italic | `em`, `i` | — |
| Paragraf | `p`, `br` | — |
| Bullet | `ul`, `ol`, `li` | — |
| Link | `a[href]` | hanya `https://`, `http://`, `mailto:`; `rel="noopener noreferrer"` |
| Gambar | tidak diizinkan | `FAQ_IMAGE_NOT_ALLOWED` |
| PDF/embed | tidak diizinkan | `FAQ_EMBED_NOT_ALLOWED` |

**Validasi:**

| Hal | Aturan | Pesan |
| :--- | :--- | :--- |
| Panjang pertanyaan | ≤ 150 karakter | `Pertanyaan maksimal 150 karakter.` |
| Panjang jawaban | ≤ 500 karakter teks polos | `Jawaban maksimal 500 karakter.` |
| HTML berbahaya | script/style/iframe/object/embed dihapus | `Jawaban mengandung konten yang tidak diizinkan.` |
| Link `javascript:` | ditolak | `Tautan pada jawaban tidak valid.` |
| Jawaban kosong setelah sanitasi | ditolak | `Jawaban wajib diisi.` |
| Tag di luar allowlist | dihapus, bukan disimpan | — |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tempel HTML dari Word | Format di-normalisasi ke tag allowlist |
| Tempel gambar | Ditolak dengan pesan; tidak ada upload |
| Link target baru | Otomatis `rel="noopener noreferrer"` |
| Jawaban 501 karakter | 422 sebelum simpan |
| Isi hanya `<script>` | 422 setelah sanitasi kosong |
| Edit menambah tag | Teks polos tetap ≤ 500 |

**Aturan bisnis:** sanitasi dilakukan di server saat simpan dan sekali lagi saat render. Klien tidak boleh menyimpan HTML mentah ke state publik. Link eksternal membuka tab baru; link internal tetap tab sama. Tidak ada gambar, PDF, tabel, atau embed.

**Audit:** `FAQ_CONTENT_SANITIZED` bila sanitizer mengubah input.

**Acceptance criteria:**

- Given bold/italic/list/link, Then tersimpan dan tampil.
- Given `<script>`, Then dihapus dan tidak dieksekusi.
- Given gambar, Then 422.
- Given 501 karakter, Then 422.
- Given link `javascript:`, Then 422.

---

### FR-FAQ-003 — FAQ Public Display

**Aktor:** pengunjung · **Priority:** Must

**Alur utama:**

1. Pengunjung membuka `/faq`.
2. Sistem menampilkan kategori aktif yang memiliki FAQ terbit, diurutkan `sortOrder`.
3. Dalam kategori, FAQ diurutkan `publishedAt DESC`.
4. Setiap kategori berupa accordion; satu FAQ dapat dibuka per kategori.
5. Pengunjung dapat mencari pertanyaan/jawaban.
6. Homepage menampilkan maksimal 5 FAQ unggulan.

**Aturan tampilan:**

| Hal | Aturan |
| :--- | :--- |
| Kategori kosong | Tidak dirender |
| Kategori nonaktif | Tidak dirender |
| FAQ `DRAFT`/`ARCHIVED` | Tidak dirender |
| Accordion | Satu item terbuka per kategori; item lain tertutup |
| Default | Semua tertutup |
| Pencarian | Case-insensitive pada pertanyaan dan teks jawaban |
| Anchor | `#faq-{id}` membuka item terkait |
| Homepage | Maksimal 5 unggulan terbit, urut `featuredOrder` |
| Structured data | `FAQPage` JSON-LD untuk FAQ terbit di `/faq` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tidak ada FAQ | Empty state \"Belum ada FAQ.\" |
| Pencarian tanpa hasil | \"Tidak ada FAQ yang cocok.\" + Reset |
| Kategori hanya 1 FAQ | Tetap accordion |
| Anchor tidak ada | Halaman tetap, tanpa error |
| FAQ diarsipkan | Hilang dari daftar dan sitemap |
| FAQ unggulan diarsipkan | Hilang dari homepage |
| JavaScript mati | Semua jawaban tetap dapat dibaca (accordion memakai `<details>` atau fallback) |

**Aturan bisnis:** hanya FAQ pada kategori aktif. Publikasi terbaru lebih dulu; `faq.publish` mengisi `publishedAt`. FAQ unggulan tidak mengubah urutan kategori. Cache publik divalidasi saat publish/archive/update. Tidak ada halaman detail per FAQ; anchor dalam `/faq`.

**Acceptance criteria:**

- Given 3 kategori, Then urut sesuai `sortOrder`.
- Given 5 FAQ satu kategori, Then hanya satu terbuka.
- Given pencarian, Then cocok pada pertanyaan/jawaban.
- Given unggulan, Then maksimal 5 di homepage.
- Given FAQ arsip, Then hilang.

---

### FR-FAQ-004 — FAQ Revision and Publication

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `faq.publish` · **Priority:** Should

**Alur utama:**

1. Pelaku menerbitkan FAQ `DRAFT`.
2. Sistem memvalidasi kategori aktif, pertanyaan, jawaban, dan unggulan.
3. Status menjadi `PUBLISHED`; `publishedAt` diisi.
4. Sistem menyimpan revisi aksi `PUBLISHED`.
5. Pelaku dapat melihat riwayat dan memulihkan revisi lama.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Publish kategori nonaktif | 422 `FAQ_CATEGORY_INACTIVE` |
| Publish tanpa jawaban | 422 `FAQ_ANSWER_REQUIRED` |
| Publish 6 unggulan | 422 `FAQ_FEATURED_LIMIT` |
| Pulihkan revisi saat `PUBLISHED` | Revisi baru, langsung tampil setelah invalidasi |
| Pulihkan revisi saat `ARCHIVED` | 409 `FAQ_ARCHIVED` |
| Arsip | `ARCHIVED`, `archivedAt`, alasan; hilang publik |
| Dua publish bersamaan | Satu transisi; idempoten |

**Aturan bisnis:** `publishedAt` tidak berubah saat edit. Revisi menyimpan snapshot lengkap. Riwayat tidak dapat dihapus. Arsip terminal. Cache `faq` dan `faq:homepage` divalidasi pada publish/archive/restore.

**Audit:** `FAQ_PUBLISHED`, `FAQ_ARCHIVED`, `FAQ_REVISION_RESTORED`.

**Acceptance criteria:**

- Given draft valid, Then terbit dan tampil.
- Given kategori nonaktif, Then 422.
- Given arsip, Then hilang dari `/faq`.
- Given restore, Then revisi baru dan isi lama tampil.
- Given publish paralel, Then satu `publishedAt`.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `FAQ_NOT_FOUND` | 404 | FAQ tidak ditemukan. |
| `FAQ_CATEGORY_NOT_FOUND` | 404 | Kategori FAQ tidak ditemukan. |
| `FAQ_CATEGORY_IN_USE` | 409 | Kategori masih dipakai FAQ. |
| `FAQ_CATEGORY_INACTIVE` | 422 | Kategori FAQ tidak aktif. |
| `FAQ_SLUG_DUPLICATE` | 409 | Slug kategori sudah dipakai. |
| `FAQ_FEATURED_LIMIT` | 422 | Maksimal 5 FAQ unggulan. |
| `FAQ_FEATURED_REQUIRES_PUBLISHED` | 422 | FAQ harus terbit sebelum dijadikan unggulan. |
| `FAQ_ANSWER_REQUIRED` | 422 | Jawaban FAQ wajib diisi. |
| `FAQ_ANSWER_TOO_LONG` | 422 | Jawaban maksimal 500 karakter. |
| `FAQ_QUESTION_TOO_LONG` | 422 | Pertanyaan maksimal 150 karakter. |
| `FAQ_IMAGE_NOT_ALLOWED` | 422 | Gambar tidak diizinkan pada FAQ. |
| `FAQ_LINK_INVALID` | 422 | Tautan pada jawaban tidak valid. |
| `FAQ_EMBED_NOT_ALLOWED` | 422 | Embed tidak diizinkan pada FAQ. |
| `FAQ_ARCHIVE_REASON_REQUIRED` | 422 | Alasan arsip wajib diisi. |
| `FAQ_ARCHIVED` | 409 | FAQ sudah diarsipkan dan tidak dapat diubah. |
| `FAQ_PUBLISH_PERMISSION_REQUIRED` | 403 | Mengubah FAQ terbit memerlukan izin publikasi. |
| `FAQ_INVALID_TRANSITION` | 409 | Perubahan status tidak diizinkan. |
| `FAQ_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-FAQ-001 | FR-FAQ-001 | `faqs`, `faq_categories`, `faq_revisions` | `/faq`, `/faq/categories` |
| FR-FAQ-002 | FR-FAQ-002, FR-FAQ-004 | `faqs` | `POST/PATCH /faq` |
| FR-FAQ-003 | FR-FAQ-003 | `faqs` | `GET /public/faq` |
| FR-FAQ-004 | FR-FAQ-001, FR-FAQ-003 | `faqs`, `faq_revisions` | `POST /faq/:id/publish`, `archive`, `revisions/:id/restore` |
