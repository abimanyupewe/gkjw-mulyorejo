# Content — Requirement

Pengelolaan berita, pengumuman, renungan, halaman statis, kategori, tag, media, revisi, SEO, dan publikasi ke website.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/content` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan

Konten adalah sumber tunggal untuk halaman editorial website publik. Setiap perubahan menghasilkan revisi append-only; versi yang tampil di publik hanya konten berstatus `PUBLISHED` dengan waktu terbit yang sudah lewat.

Batas domain:

- Media konten disimpan di storage publik (Cloudinary) dan divalidasi mengikuti `06-arsitektur/upload-security.md`.
- Relasi ke event bersifat opsional; konten tidak mengubah data event.
- Pengaturan tampilan situs (navbar, footer, tema) bukan bagian domain ini; lihat `website-config`.
- Penghapusan konten tidak tersedia; konten diarsipkan agar URL dan riwayat tetap dapat diaudit.

## 2. Aktor dan permission

| Aksi | Permission | Role | Scope |
| :--- | :--- | :--- | :--- |
| Melihat konten CMS | `content.read` | AG, KONTEN | `all` |
| Membuat konten dan media | `content.create` | KONTEN | `all` |
| Mengubah konten | `content.update` | KONTEN | `all` |
| Mempublikasikan, menjadwalkan, membatalkan jadwal | `content.publish` | AG, KONTEN | `all` |
| Mengarsipkan dan memulihkan revisi | `content.archive` | AG, KONTEN | `all` |
| Mengelola kategori dan tag | `content.update` | KONTEN | `all` |
| Membaca konten publik | tanpa login | — | hanya konten `PUBLISHED` |

Aturan:

- Mengubah konten yang sudah `PUBLISHED` memerlukan `content.publish` karena perubahan langsung tampil di publik.
- `content.publish` tanpa `content.update` hanya dapat mengubah status, bukan isi.
- Semua aksi tulis dicatat di audit log.

## 3. Tipe dan status

Tipe: `NEWS`, `ANNOUNCEMENT`, `DEVOTIONAL`, `PAGE`.

| Status | Arti | Tampil publik |
| :--- | :--- | :--- |
| `DRAFT` | Sedang disusun | Tidak |
| `SCHEDULED` | Terbit otomatis pada `scheduledAt` | Belum |
| `PUBLISHED` | Terbit | Ya, bila `publishedAt <= now` |
| `ARCHIVED` | Diarsipkan permanen | Tidak |

Transisi:

| Dari | Aksi | Ke | Permission | Syarat |
| :--- | :--- | :--- | :--- | :--- |
| `DRAFT` | Publish | `PUBLISHED` | `content.publish` | Validasi terbit lengkap |
| `DRAFT` | Schedule | `SCHEDULED` | `content.publish` | `scheduledAt` minimal 5 menit ke depan |
| `SCHEDULED` | Publish now | `PUBLISHED` | `content.publish` | — |
| `SCHEDULED` | Cancel schedule | `DRAFT` | `content.publish` | — |
| `SCHEDULED` | Job due | `PUBLISHED` | sistem | `scheduledAt <= now` |
| `PUBLISHED` | Archive | `ARCHIVED` | `content.archive` | — |
| `DRAFT` / `SCHEDULED` | Archive | `ARCHIVED` | `content.archive` | — |
| `PUBLISHED` | Edit | `PUBLISHED` | `content.update` + `content.publish` | Revisi baru, langsung tampil |
| `ARCHIVED` | — | terminal | — | Tidak dapat diubah |

## 4. Functional requirements

### FR-CNT-001 — Content Creation

**Aktor:** pengelola_konten · **Permission:** `content.create` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/content` dan memilih "Tambah Konten".
2. Pelaku memilih tipe, mengisi judul, slug otomatis, kategori, ringkasan, isi, dan opsional event.
3. Pelaku menyimpan sebagai `DRAFT`.
4. Sistem membuat revisi ke-1 dan mencatat `CONTENT_CREATED`.

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `type` | enum | ya | `NEWS`, `ANNOUNCEMENT`, `DEVOTIONAL`, `PAGE` | `Tipe konten wajib dipilih.` |
| `title` | string | ya | 5–150 | `Judul wajib diisi (5–150 karakter).` |
| `slug` | string | ya | 3–120, `^[a-z0-9]+(?:-[a-z0-9]+)*$`, unik | `Slug tidak valid atau sudah dipakai.` |
| `categoryId` | uuid | ya | kategori aktif | `Kategori wajib dipilih.` |
| `excerpt` | string | tidak | maks 300 | `Ringkasan maksimal 300 karakter.` |
| `body` | markdown | ya | 50–50.000 karakter | `Isi konten wajib diisi (minimal 50 karakter).` |
| `eventId` | uuid | tidak | event ada dan tidak `CANCELLED` | `Event tidak valid.` |
| `tagIds` | uuid[] | tidak | maks 10 tag | `Maksimal 10 tag.` |
| `isFeatured` | boolean | tidak | default false | — |

**Aturan bisnis:** slug dibuat dari judul, dapat diedit selama `DRAFT`; setelah terbit slug tidak dapat diubah. Body berupa Markdown; HTML mentah tidak dirender. Kategori harus aktif. Tag disimpan ternormalisasi.

**Audit:** `CONTENT_CREATED`.

**Acceptance criteria:**

- Given data valid, When disimpan, Then `DRAFT` dan revisi ke-1.
- Given slug duplikat, Then 409 `CNT_SLUG_DUPLICATE`.
- Given kategori nonaktif, Then 422 `CNT_CATEGORY_INACTIVE`.
- Given 11 tag, Then 422 `CNT_TAG_LIMIT`.

---

### FR-CNT-002 — Content Status and Editing

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `content.update`, `content.publish` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka detail konten.
2. Sistem menampilkan status, penulis, waktu terbit, dan revisi terakhir.
3. Pelaku mengubah isi; sistem menyimpan revisi baru.
4. Bila konten `PUBLISHED`, perubahan langsung tampil setelah cache invalidated.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Mengubah `PUBLISHED` tanpa `content.publish` | 403 `CNT_PUBLISH_PERMISSION_REQUIRED` |
| Mengubah `ARCHIVED` | 409 `CNT_ARCHIVED` |
| Mengubah slug setelah terbit | 422 `CNT_SLUG_IMMUTABLE` |
| Mengosongkan judul saat sudah terbit | 422 `VALIDATION_ERROR`; konten lama tetap |
| Gagal simpan | Tidak ada revisi baru; konten lama utuh |
| Dua editor bersamaan | Satu sukses; satu 409 `CNT_STALE_DATA` |

**Aturan bisnis:** setiap simpan sukses menghasilkan revisi dengan nomor berurutan. Revisi menyimpan snapshot lengkap, bukan diff. Edit tidak mengubah `publishedAt`. Waktu `updatedAt` berubah.

**Audit:** `CONTENT_UPDATED`, `CONTENT_REVISION_CREATED`.

**Acceptance criteria:**

- Given konten `DRAFT`, When diubah, Then revisi ke-2.
- Given konten `PUBLISHED`, When diubah oleh KONTEN, Then tampil publik setelah invalidasi.
- Given AG tanpa `content.update`, When mengubah isi, Then 403.
- Given `expectedUpdatedAt` lama, Then 409 `CNT_STALE_DATA`.

---

### FR-CNT-003 — Publishing, Scheduling, and Revision History

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `content.publish`, `content.archive` · **Priority:** Must

**Alur utama (publish):**

1. Pelaku memilih "Terbitkan".
2. Sistem memvalidasi kelengkapan terbit: judul, slug, kategori aktif, isi, dan cover bila tipe `NEWS`.
3. Status menjadi `PUBLISHED`, `publishedAt` diisi waktu sekarang.
4. Cache publik untuk konten dan daftar diinvalidasi.

**Alur utama (schedule):**

1. Pelaku memilih "Jadwalkan" dan waktu terbit.
2. Status menjadi `SCHEDULED`.
3. Job setiap menit menerbitkan konten yang jatuh tempo.

**Alur utama (arsip):**

1. Pelaku memilih "Arsipkan" dan mengisi alasan.
2. Status menjadi `ARCHIVED`; konten hilang dari publik.
3. Riwayat dan URL tidak dihapus.

**Alur utama (revisi):**

1. Pelaku membuka panel riwayat revisi.
2. Pelaku memilih revisi dan "Pulihkan".
3. Sistem membuat revisi baru berisi snapshot revisi lama; nomor revisi bertambah.
4. Pemulihan hanya mengembalikan isi, kategori, tag, media, event, dan SEO. Status, `publishedAt`, dan slug tidak diubah.
5. Bila konten `PUBLISHED`, pemulihan memerlukan `content.publish` dan langsung tampil.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Publish tanpa isi | 422 `CNT_BODY_REQUIRED` |
| Publish `NEWS` tanpa cover | 422 `CNT_COVER_REQUIRED` |
| Jadwal < 5 menit | 422 `CNT_SCHEDULE_TOO_SOON` |
| Publish konten `ARCHIVED` | 409 `CNT_ARCHIVED` |
| Arsip tanpa alasan | 422 `CNT_ARCHIVE_REASON_REQUIRED` |
| Job gagal | Status tetap `SCHEDULED`; dicatat di monitoring; job mengulang |
| Dua job menerbitkan bersamaan | Hanya satu transisi berhasil; idempoten |
| Pulihkan revisi yang sama dua kali | Dua revisi baru boleh, masing-masing tercatat |
| Snapshot berstatus `DRAFT` dipulihkan saat konten `PUBLISHED` | Status tetap `PUBLISHED`; hanya isi yang berubah |

**Aturan bisnis:** `publishedAt` tidak berubah saat edit. Saat jadwal jatuh tempo, `publishedAt = scheduledAt` agar waktu publikasi konsisten. Revisi append-only; tidak ada penghapusan revisi. Arsip bersifat terminal.

**Audit:** `CONTENT_PUBLISHED`, `CONTENT_SCHEDULED`, `CONTENT_SCHEDULE_CANCELLED`, `CONTENT_ARCHIVED`, `CONTENT_REVISION_RESTORED`.

**Acceptance criteria:**

- Given konten lengkap, When publish, Then `PUBLISHED` dan tampil di `/berita`.
- Given jadwal 10 menit lagi, When job berjalan, Then terbit pada waktunya.
- Given arsip, Then URL publik 404 dan sitemap diperbarui.
- Given revisi lama dipulihkan, Then isi lama kembali sebagai revisi baru.
- Given `NEWS` tanpa cover, Then 422.

---

### FR-CNT-004 — SEO and Public Delivery

**Aktor:** pengelola_konten · **Permission:** `content.update`, `content.publish` · **Priority:** Must

**Alur utama:**

1. Pelaku mengisi metadata SEO pada tab "SEO".
2. Sistem menyimpan meta title, meta description, OG title, OG description, dan OG image.
3. Halaman publik memakai metadata tersebut; bila kosong, sistem memakai nilai fallback.
4. Sitemap dan metadata Open Graph dihasilkan dari konten `PUBLISHED`.

**Validasi:**

| Field | Aturan | Fallback |
| :--- | :--- | :--- |
| `metaTitle` | maks 60 | `title` dipotong 60 |
| `metaDescription` | maks 160 | `excerpt` dipotong 160 |
| `ogTitle` | maks 70 | `metaTitle` |
| `ogDescription` | maks 200 | `metaDescription` |
| `ogImage` | media 16:9 atau null | cover konten |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Meta title > 60 | 422 `CNT_META_TITLE_TOO_LONG` |
| Meta description > 160 | 422 `CNT_META_DESCRIPTION_TOO_LONG` |
| OG image bukan 16:9 | 422 `CNT_OG_IMAGE_ASPECT` |
| Konten `DRAFT` diakses publik | 404 |
| Konten `SCHEDULED` diakses sebelum waktu | 404 |
| Slug tidak ada | 404 |
| Konten `ARCHIVED` | 410 `CNT_GONE` |

**Aturan bisnis:** slug unik global. Satu URL hanya untuk satu konten. Canonical memakai `NEXT_PUBLIC_APP_URL` + path. Sitemap memuat `NEWS`, `DEVOTIONAL`, dan `PAGE` yang terbit; `ANNOUNCEMENT` hanya di homepage dan tidak masuk sitemap. Cache publik memakai tag `content` dan `content:{slug}`; publish/update/archive menginvalidasi tag.

**Audit:** `CONTENT_SEO_UPDATED`, `CONTENT_PUBLIC_VIEWED` tidak dicatat per view.

**Acceptance criteria:**

- Given meta kosong, When halaman dibuka, Then fallback dipakai.
- Given meta > batas, Then 422.
- Given slug berubah sebelum terbit, Then URL baru berlaku.
- Given konten terarsip, Then 410.
- Given sitemap, Then hanya konten terbit yang muncul.

---

### FR-CNT-005 — Event Integration and Media

**Aktor:** pengelola_konten · **Permission:** `content.create`, `content.update` · **Priority:** Should

**Alur utama (event):**

1. Pelaku memilih event pada form konten.
2. Sistem menyimpan relasi dan menampilkan tautan "Lihat Event".
3. Halaman publik konten menampilkan kartu event ringkas bila event masih aktif.

**Alur utama (media):**

1. Pelaku mengunggah gambar pada editor.
2. Sistem memvalidasi tipe, ukuran, dimensi, dan rasio.
3. Satu gambar ditandai cover; gambar lain menjadi galeri media di bawah isi.
4. Pelaku dapat mengubah alt text, caption, urutan, atau menghapus media.

**Validasi media:**

| Hal | Aturan | Pesan |
| :--- | :--- | :--- |
| Tipe | jpg, jpeg, png, webp | `Tipe gambar tidak didukung.` |
| Ukuran | maks 5 MB | `Ukuran gambar maksimal 5 MB.` |
| Dimensi | 300×300 s.d. 6000×6000 | `Dimensi gambar tidak valid.` |
| Cover | 16:9, toleransi 1% | `Gambar cover harus 16:9.` |
| Alt text | wajib, 5–150 | `Alt text wajib diisi.` |
| Jumlah media | maks 10 per konten | `Maksimal 10 media per konten.` |
| Magic bytes | harus cocok | `Isi berkas tidak sesuai tipe.` |
| Persetujuan anak | wajib bila foto memuat anak | `Persetujuan foto anak wajib dicentang.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Event `CANCELLED` | 422 `CNT_EVENT_CANCELLED` |
| Event dihapus | `eventId` menjadi null (`SET NULL`) |
| Media bukan gambar | 422 `CNT_MEDIA_TYPE_NOT_ALLOWED` |
| Hapus cover saat ada media lain | Sistem memilih media berikutnya sebagai cover |
| Hapus media terakhir | Cover menjadi null; publish `NEWS` ditolak sampai ada cover |
| Media dipakai konten lain | Tidak mungkin; media milik satu konten |

**Aturan bisnis:** media konten bersifat publik dan di-re-encode; EXIF dihapus. Foto anak memerlukan `consentConfirmed = true` sebelum unggah. Tidak ada inline image di body pada MVP; media ditampilkan sebagai galeri setelah isi. Event hanya referensi; status event dibaca dari domain events.

**Audit:** `CONTENT_EVENT_LINKED`, `CONTENT_MEDIA_UPLOADED`, `CONTENT_MEDIA_DELETED`, `CONTENT_COVER_CHANGED`.

**Acceptance criteria:**

- Given event aktif dipilih, Then tautan event muncul.
- Given event `CANCELLED`, Then 422.
- Given cover 1:1, Then 422 `UPLOAD_IMAGE_ASPECT_INVALID`.
- Given media dihapus, Then file publik dihapus dan urutan dirapikan.
- Given 11 media, Then 422.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `CNT_NOT_FOUND` | 404 | Konten tidak ditemukan. |
| `CNT_SLUG_DUPLICATE` | 409 | Slug sudah dipakai konten lain. |
| `CNT_SLUG_IMMUTABLE` | 422 | Slug tidak dapat diubah setelah konten terbit. |
| `CNT_CATEGORY_INACTIVE` | 422 | Kategori tidak aktif. |
| `CNT_CATEGORY_IN_USE` | 409 | Kategori masih dipakai konten. |
| `CNT_TAG_LIMIT` | 422 | Maksimal 10 tag per konten. |
| `CNT_BODY_REQUIRED` | 422 | Isi konten wajib diisi sebelum terbit. |
| `CNT_COVER_REQUIRED` | 422 | Berita wajib memiliki gambar cover. |
| `CNT_SCHEDULE_TOO_SOON` | 422 | Jadwal terbit minimal 5 menit dari sekarang. |
| `CNT_ARCHIVE_REASON_REQUIRED` | 422 | Alasan arsip wajib diisi. |
| `CNT_ARCHIVED` | 409 | Konten sudah diarsipkan dan tidak dapat diubah. |
| `CNT_PUBLISH_PERMISSION_REQUIRED` | 403 | Mengubah konten terbit memerlukan izin publikasi. |
| `CNT_INVALID_TRANSITION` | 409 | Perubahan status tidak diizinkan. |
| `CNT_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |
| `CNT_META_TITLE_TOO_LONG` | 422 | Meta title maksimal 60 karakter. |
| `CNT_META_DESCRIPTION_TOO_LONG` | 422 | Meta description maksimal 160 karakter. |
| `CNT_OG_IMAGE_ASPECT` | 422 | Gambar Open Graph harus 16:9. |
| `CNT_EVENT_CANCELLED` | 422 | Event sudah dibatalkan. |
| `CNT_MEDIA_TYPE_NOT_ALLOWED` | 422 | Tipe media tidak didukung. |
| `CNT_MEDIA_LIMIT` | 422 | Maksimal 10 media per konten. |
| `CNT_CONSENT_REQUIRED` | 422 | Persetujuan foto anak wajib dicentang. |
| `CNT_GONE` | 410 | Konten sudah tidak tersedia. |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-CNT-001 | FR-CNT-001 | `content`, `content_revisions` | `POST /content` |
| FR-CNT-002 | FR-CNT-002 | `content_revisions` | `PATCH /content/:id` |
| FR-CNT-003 | FR-CNT-003 | `content`, `content_revisions` | `POST /content/:id/publish`, `schedule`, `archive`, `revisions/:revisionId/restore` |
| FR-CNT-004 | FR-CNT-004 | `content` | `GET /public/content/:slug`, `/sitemap.xml` |
| FR-CNT-005 | FR-CNT-001, FR-CNT-005 | `content_media` | `POST /content/:id/media` |
