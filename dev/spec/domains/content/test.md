# Content — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Pembuatan dan pengubahan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CNT-001 | FR-CNT-001 | Buat konten valid | Kategori aktif | POST konten | 201 `DRAFT`, revisi 1 | P1 |
| TC-CNT-002 | FR-CNT-001 | Slug duplikat | Slug ada | POST slug sama | 409 `CNT_SLUG_DUPLICATE` | P1 |
| TC-CNT-003 | FR-CNT-001 | Kategori nonaktif | Kategori nonaktif | POST | 422 `CNT_CATEGORY_INACTIVE` | P1 |
| TC-CNT-004 | FR-CNT-001 | 11 tag | — | POST 11 tag | 422 `CNT_TAG_LIMIT` | P2 |
| TC-CNT-005 | FR-CNT-001 | Isi < 50 | — | POST body pendek | 422 `VALIDATION_ERROR` | P2 |
| TC-CNT-006 | FR-CNT-002 | Edit draft | `DRAFT` | PATCH judul | 200, revisi 2 | P1 |
| TC-CNT-007 | FR-CNT-002 | Edit terbit oleh KONTEN | `PUBLISHED` | PATCH | 200, publik berubah | P1 |
| TC-CNT-008 | FR-CNT-002 | Edit terbit tanpa izin publish | Role `content.update` saja | PATCH | 403 `CNT_PUBLISH_PERMISSION_REQUIRED` | P1 |
| TC-CNT-009 | FR-CNT-002 | Edit arsip | `ARCHIVED` | PATCH | 409 `CNT_ARCHIVED` | P1 |
| TC-CNT-010 | FR-CNT-002 | Ubah slug setelah terbit | `PUBLISHED` | PATCH slug | 422 `CNT_SLUG_IMMUTABLE` | P1 |
| TC-CNT-011 | FR-CNT-002 | Konkurensi | Dua editor | PATCH paralel | Satu sukses, satu 409 `CNT_STALE_DATA` | P2 |

## 2. Publikasi dan revisi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CNT-020 | FR-CNT-003 | Terbitkan | Draft lengkap | POST publish | `PUBLISHED`, `publishedAt` terisi | P1 |
| TC-CNT-021 | FR-CNT-003 | Terbit tanpa isi | Body kosong | Publish | 422 `CNT_BODY_REQUIRED` | P1 |
| TC-CNT-022 | FR-CNT-003 | Berita tanpa cover | News tanpa media | Publish | 422 `CNT_COVER_REQUIRED` | P1 |
| TC-CNT-023 | FR-CNT-003 | Jadwalkan | Draft lengkap | Schedule +10 menit | `SCHEDULED` | P1 |
| TC-CNT-024 | FR-CNT-003 | Jadwal terlalu dekat | — | Schedule +1 menit | 422 `CNT_SCHEDULE_TOO_SOON` | P1 |
| TC-CNT-025 | FR-CNT-003 | Job menerbitkan | `SCHEDULED` jatuh tempo | Jalankan job | `PUBLISHED`, `publishedAt = scheduledAt` | P1 |
| TC-CNT-026 | FR-CNT-003 | Job paralel | Dua worker | Jalankan bersamaan | Satu transisi, idempoten | P1 |
| TC-CNT-027 | FR-CNT-003 | Batalkan jadwal | `SCHEDULED` | Cancel | `DRAFT` | P2 |
| TC-CNT-028 | FR-CNT-003 | Arsipkan | `PUBLISHED` | Archive + alasan | `ARCHIVED`, publik 410 | P1 |
| TC-CNT-029 | FR-CNT-003 | Arsip tanpa alasan | — | Archive notes kosong | 422 `CNT_ARCHIVE_REASON_REQUIRED` | P1 |
| TC-CNT-030 | FR-CNT-003 | Pulihkan revisi | 3 revisi | Restore revisi 1 | Revisi 4, isi revisi 1 | P1 |
| TC-CNT-031 | FR-CNT-003 | Pulihkan saat arsip | `ARCHIVED` | Restore | 409 `CNT_ARCHIVED` | P2 |
| TC-CNT-032 | FR-CNT-003 | Revisi append-only | Ada revisi | PATCH/DELETE revisi | 405/409 | P1 |
| TC-CNT-033 | FR-CNT-003 | Arsip terminal | `ARCHIVED` | Publish | 409 `CNT_ARCHIVED` | P1 |

## 3. SEO dan publik

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CNT-040 | FR-CNT-004 | Fallback meta | Meta kosong | Buka detail | Meta title = judul, description = excerpt | P1 |
| TC-CNT-041 | FR-CNT-004 | Meta title > 60 | — | PATCH SEO | 422 `CNT_META_TITLE_TOO_LONG` | P2 |
| TC-CNT-042 | FR-CNT-004 | Meta description > 160 | — | PATCH SEO | 422 `CNT_META_DESCRIPTION_TOO_LONG` | P2 |
| TC-CNT-043 | FR-CNT-004 | OG image 1:1 | Media 1:1 | Set OG | 422 `CNT_OG_IMAGE_ASPECT` | P2 |
| TC-CNT-044 | FR-CNT-004 | Draft diakses publik | `DRAFT` | GET slug | 404 | P1 |
| TC-CNT-045 | FR-CNT-004 | Scheduled sebelum waktu | `SCHEDULED` | GET slug | 404 | P1 |
| TC-CNT-046 | FR-CNT-004 | Arsip diakses | `ARCHIVED` | GET slug | 410 `CNT_GONE` | P1 |
| TC-CNT-047 | FR-CNT-004 | Sitemap | Konten terbit | GET sitemap | Hanya news/devotional/page terbit | P2 |
| TC-CNT-048 | FR-CNT-004 | Invalidasi cache | Terbitkan konten | GET publik | Konten baru muncul | P1 |
| TC-CNT-049 | FR-CNT-004 | Publik tanpa login | — | GET list | 200, hanya terbit | P1 |
| TC-CNT-050 | FR-CNT-004 | Rate limit publik | — | 121 request/menit | 429 | P2 |

## 4. Event dan media

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CNT-060 | FR-CNT-005 | Tautkan event | Event aktif | PATCH eventId | 200, tautan tampil | P2 |
| TC-CNT-061 | FR-CNT-005 | Event cancelled | Event `CANCELLED` | PATCH eventId | 422 `CNT_EVENT_CANCELLED` | P2 |
| TC-CNT-062 | FR-CNT-005 | Event dihapus | Konten tertaut | Hapus event | `eventId` null | P2 |
| TC-CNT-063 | FR-CNT-005 | Unggah media | — | POST jpg 1 MB | 201 | P1 |
| TC-CNT-064 | FR-CNT-005 | Media bukan gambar | — | POST PDF | 422 `CNT_MEDIA_TYPE_NOT_ALLOWED` | P1 |
| TC-CNT-065 | FR-CNT-005 | Media > 5 MB | — | POST 6 MB | 422 `UPLOAD_TOO_LARGE` | P1 |
| TC-CNT-066 | FR-CNT-005 | Magic bytes salah | JPEG palsu | POST | 422 `UPLOAD_CONTENT_MISMATCH` | P1 |
| TC-CNT-067 | FR-CNT-005 | Cover 1:1 | Gambar 1:1 | Set cover | 422 `UPLOAD_IMAGE_ASPECT_INVALID` | P1 |
| TC-CNT-068 | FR-CNT-005 | Cover 16:9 | Gambar 16:9 | Set cover | 200 | P1 |
| TC-CNT-069 | FR-CNT-005 | 11 media | 10 media | Upload lagi | 422 `CNT_MEDIA_LIMIT` | P2 |
| TC-CNT-070 | FR-CNT-005 | Hapus cover | Cover + media lain | DELETE | Cover berpindah | P2 |
| TC-CNT-071 | FR-CNT-005 | Hapus media terakhir | Satu media | DELETE | Cover null; publish news ditolak | P2 |
| TC-CNT-072 | FR-CNT-005 | Foto anak tanpa consent | — | Upload | 422 `CNT_CONSENT_REQUIRED` | P1 |

## 5. Kategori, tag, dan UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-CNT-080 | FR-CNT-001 | Kategori duplikat | Nama ada | POST | 409 `CNT_SLUG_DUPLICATE` | P2 |
| TC-CNT-081 | FR-CNT-001 | Nonaktifkan kategori terpakai | Konten draft | PATCH | 409 `CNT_CATEGORY_IN_USE` | P2 |
| TC-CNT-082 | FR-CNT-001 | Tag usage count | Tag dipakai 2 konten | GET tags | `usageCount=2` | P3 |
| TC-CNT-083 | FR-CNT-002 | Pratinjau tersanitasi | Body HTML mentah | Preview | Script tidak dirender | P1 |
| TC-CNT-084 | FR-CNT-004 | XSS judul | — | Simpan `<script>` | Teks di-escape | P1 |
| TC-CNT-085 | FR-CNT-003 | Tombol tanpa permission | Login AG tanpa update | Buka editor | Read-only/banner | P2 |
| TC-CNT-086 | FR-CNT-003 | Modal jadwal | — | Klik Jadwalkan | Date-time WIB, min 5 menit | P2 |
| TC-CNT-087 | FR-CNT-003 | Konfirmasi arsip | — | Klik Arsipkan | Alasan wajib + dialog | P2 |
| TC-CNT-088 | FR-CNT-005 | Lightbox keyboard | Galeri publik | Buka, panah, Esc | Navigasi dan fokus benar | P2 |
| TC-CNT-089 | FR-CNT-004 | Meta OG | Halaman detail | Lihat source | `og:title`, `og:image` ada | P2 |
| TC-CNT-090 | FR-CNT-005 | Mobile grid | 375px | Buka berita | 1 kolom, gambar tidak terpotong | P2 |

## 6. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Pembuatan/pengubahan | TC-CNT-001..011 |
| Publikasi/revisi | TC-CNT-020..033 |
| SEO/publik | TC-CNT-040..050 |
| Event/media | TC-CNT-060..072 |
| Kategori/UI | TC-CNT-080..090 |
