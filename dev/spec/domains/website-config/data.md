# Website Configuration — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/website-config` · **Terakhir diperbarui:** 2026-11-27

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `navigation_items` | Menu header dan tautan footer, maksimal dua level |
| `announcement_bars` | Pengumuman di atas header dengan periode |
| `seasonal_themes` | Tema musiman terjadwal/manual |
| `website_settings` | Identitas, kontak, sosial, logo, dan metadata situs (singleton) |

Tidak ada tabel halaman. Tautan navigasi hanya menunjuk URL.

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `navigation_location` | `HEADER`, `FOOTER` |
| `navigation_link_type` | `INTERNAL`, `EXTERNAL` |
| `navigation_target` | `SELF`, `BLANK` |
| `social_platform` | `FACEBOOK`, `INSTAGRAM`, `YOUTUBE`, `TIKTOK`, `WHATSAPP`, `X` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `navigation_items`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `location` | text | no | `HEADER` | `HEADER`/`FOOTER` |
| `parent_id` | uuid | yes | null | FK self `ON DELETE CASCADE` |
| `group_label` | text | yes | null | wajib untuk footer |
| `group_order` | smallint | no | 0 | 0–9 |
| `label` | text | no | — | 1–50 |
| `link_type` | text | no | — | `INTERNAL`/`EXTERNAL` |
| `url` | text | no | — | maks 500 |
| `target` | text | no | `SELF` | `SELF`/`BLANK` |
| `sort_order` | integer | no | 0 | 0–999 |
| `is_active` | boolean | no | true | |
| `created_by` | uuid | no | — | FK `users.id` |
| `updated_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (location IN ('HEADER','FOOTER'))`.
- `CHECK (link_type IN ('INTERNAL','EXTERNAL'))`.
- `CHECK (target IN ('SELF','BLANK'))`.
- `CHECK (char_length(label) BETWEEN 1 AND 50)`.
- `CHECK (char_length(url) BETWEEN 1 AND 500)`.
- `CHECK ((link_type = 'INTERNAL' AND url LIKE '/%' AND url NOT LIKE '//%') OR (link_type = 'EXTERNAL' AND url LIKE 'https://%'))`.
- `CHECK (location <> 'HEADER' OR group_label IS NULL)`.
- `CHECK (location <> 'FOOTER' OR (group_label IS NOT NULL AND char_length(group_label) BETWEEN 1 AND 40))`.
- `CHECK (sort_order BETWEEN 0 AND 999)`.
- `CHECK (group_order BETWEEN 0 AND 9)`.
- `CHECK (parent_id IS NULL OR parent_id <> id)`.

Aturan depth:

- Trigger `navigation_depth_guard` memastikan `parent_id` menunjuk item dengan `parent_id IS NULL` dan `location` sama.
- Level maksimal 2; level 3 ditolak.
- Header: maksimal 7 item top-level dan 12 item total, dihitung `is_active` maupun tidak; service memvalidasi sebelum insert/update.
- Footer: maksimal 4 `group_label` unik dan 8 item per grup; service memvalidasi.
- Hapus induk menghapus anak melalui `CASCADE`; API mewajibkan `confirm=true` bila anak ada.

Index:

- `(location, parent_id, sort_order)`.
- `(location, is_active, sort_order)`.
- `lower(label)` per lokasi untuk pencarian CMS.
- `UNIQUE NULLS NOT DISTINCT (location, parent_id, lower(label))` bila PostgreSQL ≥ 15; jika tidak, unique index parsial terpisah untuk `parent_id IS NULL` dan `IS NOT NULL`.

## 4. `announcement_bars`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `message` | text | no | — | 5–200 |
| `link_label` | text | yes | null | maks 40 |
| `link_url` | text | yes | null | maks 500 |
| `link_type` | text | yes | null | `INTERNAL`/`EXTERNAL` |
| `starts_at` | timestamptz | no | `now()` | |
| `ends_at` | timestamptz | yes | null | null = tanpa batas |
| `is_active` | boolean | no | true | |
| `sort_order` | integer | no | 0 | 0–999 |
| `created_by` | uuid | no | — | FK `users.id` |
| `updated_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (char_length(message) BETWEEN 5 AND 200)`.
- `CHECK (ends_at IS NULL OR ends_at > starts_at)`.
- `CHECK ((link_label IS NULL AND link_url IS NULL) OR (link_label IS NOT NULL AND link_url IS NOT NULL))`.
- `CHECK (link_url IS NULL OR (link_type = 'INTERNAL' AND link_url LIKE '/%' AND link_url NOT LIKE '//%') OR (link_type = 'EXTERNAL' AND link_url LIKE 'https://%'))`.
- `CHECK (sort_order BETWEEN 0 AND 999)`.

Index:

- `(is_active, starts_at, ends_at, sort_order)`.
- `(ends_at) WHERE is_active` — job pembersihan status (opsional).

Aturan:

- Aktif publik bila `is_active AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())`.
- Maksimal 5 baris `is_active = true`; trigger `announcement_active_limit` menolak baris ke-6. Mengaktifkan baris saat sudah 5 → 422.
- Pesan disimpan sebagai teks polos; HTML di-escape saat render.
- Tidak ada soft delete; hapus permanen dengan audit.

## 5. `seasonal_themes`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `name` | text | no | — | 3–60 |
| `slug` | text | no | — | unik, 3–60 |
| `description` | text | yes | null | maks 200 |
| `primary_color` | text | no | — | `#RRGGBB` |
| `accent_color` | text | no | — | `#RRGGBB` |
| `surface_color` | text | no | — | `#RRGGBB` |
| `hero_image_url` | text | yes | null | https |
| `hero_alt_text` | text | yes | null | 5–150; wajib bila ada gambar |
| `starts_at` | timestamptz | yes | null | wajib bila `is_enabled` |
| `ends_at` | timestamptz | yes | null | wajib bila `is_enabled` |
| `is_enabled` | boolean | no | false | ikut jadwal otomatis |
| `force_active` | boolean | no | false | aktivasi manual |
| `activated_at` | timestamptz | yes | null | |
| `activated_by` | uuid | yes | null | FK `users.id` |
| `created_by` | uuid | no | — | FK `users.id` |
| `updated_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (slug)`.
- `CHECK (char_length(name) BETWEEN 3 AND 60)`.
- `CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) BETWEEN 3 AND 60)`.
- `CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$')`, idem accent/surface.
- `CHECK (is_enabled = false OR (starts_at IS NOT NULL AND ends_at IS NOT NULL AND ends_at > starts_at))`.
- `CHECK (hero_image_url IS NULL OR (hero_image_url LIKE 'https://%' AND char_length(hero_alt_text) BETWEEN 5 AND 150))`.
- `UNIQUE (force_active) WHERE force_active` — maksimal satu tema manual.
- `EXCLUDE USING gist (tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (is_enabled AND starts_at IS NOT NULL AND ends_at IS NOT NULL)` — periode terjadwal tidak boleh tumpang tindih. Butuh extension `btree_gist`.

Index: `(is_enabled, starts_at, ends_at)`, `(force_active) WHERE force_active`.

Aturan:

- Resolusi tema: `force_active = true` → tema `is_enabled` yang berlaku sekarang → default.
- Mengaktifkan manual: dalam satu transaksi, `UPDATE seasonal_themes SET force_active = false WHERE force_active = true`, lalu set target `force_active = true`, `activated_at = now()`, `activated_by = actor`. Unique partial index menjaga balapan.
- Menonaktifkan manual: `force_active = false`, `activated_at = null`, `activated_by = null`.
- Tema yang periodenya berakhir tetap tersimpan; resolver tidak memilihnya.
- Hapus tema yang `force_active` ditolak; nonaktifkan dahulu.
- Tidak ada soft delete; audit menyimpan snapshot.
- Warna primary divalidasi kontras ≥ 4,5:1 terhadap putih di service.

## 6. `website_settings`

Singleton. `id` selalu 1.

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | smallint | no | 1 | PK, `CHECK (id = 1)` |
| `church_name` | text | no | — | 3–120 |
| `tagline` | text | yes | null | maks 120 |
| `description` | text | yes | null | maks 500 |
| `logo_url` | text | yes | null | https |
| `logo_alt_text` | text | yes | null | maks 120 |
| `favicon_url` | text | yes | null | https |
| `address` | text | yes | null | maks 300 |
| `phone` | text | yes | null | maks 20 |
| `whatsapp` | text | yes | null | maks 15 |
| `email` | text | yes | null | maks 120 |
| `map_url` | text | yes | null | https |
| `social_links` | jsonb | no | `'[]'` | array objek |
| `footer_about` | text | yes | null | maks 300 |
| `footer_copyright` | text | yes | null | maks 120 |
| `meta_title` | text | yes | null | maks 60 |
| `meta_description` | text | yes | null | maks 160 |
| `og_image_url` | text | yes | null | https |
| `timezone` | text | no | `Asia/Jakarta` | |
| `updated_by` | uuid | yes | null | FK `users.id` |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (id = 1)`.
- `CHECK (char_length(church_name) BETWEEN 3 AND 120)`.
- `CHECK (social_links IS NULL OR jsonb_typeof(social_links) = 'array')`.
- `CHECK (timezone = 'Asia/Jakarta')`.
- `CHECK (email IS NULL OR email ~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$')`.
- `CHECK (logo_url IS NULL OR logo_url LIKE 'https://%')`; idem favicon/og/map.
- `CHECK (phone IS NULL OR char_length(phone) BETWEEN 7 AND 20)`.

Format `social_links`:

```json
[
  { "platform": "INSTAGRAM", "url": "https://instagram.com/gkjwmulyorejo" },
  { "platform": "YOUTUBE", "url": "https://youtube.com/@gkjwmulyorejo" }
]
```

Validasi service: maksimal 6, platform unik dan termasuk enum, URL `https://`, tidak ada field lain.

Trigger `website_settings_updated_at` memperbarui `updated_at`.

## 7. Resolusi konfigurasi publik

```text
Header  = navigation_items location=HEADER, is_active, parent aktif, urut sort_order
Footer  = group_label unik, urut group_order; item urut sort_order
Announcement = is_active && starts_at <= now && (ends_at IS NULL || ends_at > now), urut sort_order
Theme   = force_active || (is_enabled && now within [starts_at, ends_at)) || default
```

Cache publik:

| Tag | Invalidasi |
| :--- | :--- |
| `site:config` | settings, navigasi, footer |
| `site:announcements` | pengumuman |
| `site:theme` | tema |
| `site:all` | semua di atas |

## 8. Seed

| Tabel | Nilai |
| :--- | :--- |
| `website_settings` | id=1, nama `GKJW Jemaat Mulyorejo`, tagline, alamat, telepon, email, timezone |
| `navigation_items` HEADER | Beranda `/`; Tentang (Profil, Sejarah, Visi & Misi); Ibadah `/ibadah`; Pelayanan `/pelayanan`; Berita `/berita`; Galeri `/galeri`; Kontak `/kontak` |
| `navigation_items` FOOTER | Grup \"Tentang\": Profil, Sejarah; Grup \"Pelayanan\": Ibadah, Komisi; Grup \"Kontak\": Kontak, Lokasi |
| `announcement_bars` | kosong |
| `seasonal_themes` | kosong; tema default memakai token design system |

Seed idempotent; jangan menimpa settings yang sudah diubah pada production.

## 9. Migrasi

1. Extension `btree_gist` untuk exclusion tema.
2. `website_settings` + trigger.
3. `navigation_items` + trigger depth.
4. `announcement_bars` + trigger batas aktif.
5. `seasonal_themes` + exclusion + unique force active.
6. Seed default.
