# Website Configuration — Requirement

Pengelolaan navbar, footer, announcement bar, tema musiman, dan pengaturan identitas website publik.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/website-config` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan

Domain ini mengatur kerangka website publik yang dipakai semua halaman: navigasi header, footer, pengumuman, tema musiman, dan identitas gereja. Perubahan berlaku global setelah cache publik diinvalidasi.

Batas domain:

- Konten halaman, berita, galeri, dan FAQ tidak diatur di sini.
- Navigasi hanya menyimpan label dan tautan; halaman tujuan tetap milik domain masing-masing.
- Tema musiman hanya mengubah token warna dan hero; tidak mengubah layout.
- Logo, favicon, gambar OG, dan hero tema memakai aturan upload gambar publik.
- Pengaturan bersifat singleton; tidak ada multi-site.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Melihat konfigurasi | `website_config.read` | AG, KONTEN |
| Mengelola navigasi, footer, pengumuman, tema, pengaturan | `website_config.manage` | AG, KONTEN |
| Melihat website publik | tanpa login | — |

Semua mutasi dicatat di audit log. Tidak ada approval berlapis; perubahan langsung berlaku setelah disimpan.

## 3. Functional requirements

### FR-WEB-001 — Navbar Management

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `website_config.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka tab \"Navigasi\".
2. Pelaku menambah item: label, tipe tautan (internal/eksternal), URL, target tab, induk, urutan.
3. Pelaku mengubah urutan dengan drag-and-drop atau tombol naik/turun.
4. Sistem menyimpan dan menginvalidasi cache navigasi.
5. Pratinjau header desktop/mobile diperbarui.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `label` | 1–50 | `Label menu wajib diisi (1–50 karakter).` |
| `linkType` | `INTERNAL`, `EXTERNAL` | `Tipe tautan tidak valid.` |
| `url` internal | diawali `/`, bukan `//`, tanpa spasi, maks 300 | `URL internal harus diawali /.` |
| `url` eksternal | hanya `https://`, maks 500 | `URL eksternal harus menggunakan https://.` |
| `target` | `SELF`, `BLANK` | `Target tab tidak valid.` |
| `parentId` | item level 1; maksimal 2 level | `Submenu maksimal dua level.` |
| `sortOrder` | 0–999 | `Urutan harus 0–999.` |
| Top-level header | maksimal 7 | `Maksimal 7 menu utama pada header.` |
| Total header | maksimal 12 | `Maksimal 12 item navigasi header.` |
| Footer | maksimal 4 grup, 8 tautan per grup | `Batas grup/tautan footer tercapai.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Induk berada di level 2 | 422 `WEB_NAV_DEPTH` |
| Induk milik lokasi berbeda | 422 `WEB_NAV_PARENT_INVALID` |
| URL `javascript:` atau `//evil.com` | 422 `WEB_NAV_URL_INVALID` |
| Item eksternal target `SELF` | Diizinkan, tetapi UI menyarankan `BLANK` |
| Hapus item berisi submenu | Konfirmasi; submenu ikut terhapus dalam transaksi |
| Hapus item tanpa konfirmasi | 409 `WEB_CONFIRM_REQUIRED` |
| Dua item urutan sama | Diizinkan; diurutkan berdasarkan `createdAt` |
| Item nonaktif memiliki anak aktif | Anak tidak tampil bila induk nonaktif |

**Aturan bisnis:** maksimal dua level. Item nonaktif dan seluruh turunannya tidak dirender publik. URL internal tidak boleh menunjuk ke route CMS. Label unik per lokasi+induk. Perubahan urutan memakai endpoint reorder atomik. Menghapus item tidak menghapus halaman tujuan.

**Audit:** `NAVIGATION_CREATED`, `NAVIGATION_UPDATED`, `NAVIGATION_DELETED`, `NAVIGATION_REORDERED`.

**Acceptance criteria:** item internal/eksternal dapat dibuat; drag-and-drop tersimpan; 8 menu utama ditolak; submenu level 3 ditolak; item nonaktif hilang dari publik.

---

### FR-WEB-002 — Footer Management

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `website_config.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka tab \"Footer\".
2. Pelaku mengisi teks tentang gereja, copyright, dan tautan sosial.
3. Pelaku membuat grup footer (misalnya \"Tentang\", \"Pelayanan\", \"Kontak\") dan tautan di dalamnya.
4. Sistem menyimpan dan menampilkan pratinjau footer.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `footerAbout` | 0–300 | `Teks footer maksimal 300 karakter.` |
| `footerCopyright` | 0–120; token `{year}` | `Teks copyright maksimal 120 karakter.` |
| `groupLabel` | 1–40 | `Nama grup footer wajib diisi.` |
| Grup | maks 4 | `Maksimal 4 grup footer.` |
| Tautan per grup | maks 8 | `Maksimal 8 tautan per grup.` |
| Sosial | maks 6 platform unik | `Maksimal 6 tautan sosial.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Grup kosong | Tidak dirender publik |
| Semua tautan nonaktif | Grup disembunyikan |
| `{year}` tidak ada | Tahun berjalan otomatis ditambahkan di akhir? Tidak; teks apa adanya |
| URL sosial bukan https | 422 `WEB_SOCIAL_URL_INVALID` |
| Platform duplikat | 422 `WEB_SOCIAL_DUPLICATE` |

**Aturan bisnis:** footer memakai `navigation_items` dengan `location = FOOTER` dan `group_label`. Footer tentang, copyright, dan sosial berada di `website_settings`. Copyright default `© {year} GKJW Jemaat Mulyorejo`. Tautan sosial memakai ikon resmi dengan label aksesibel.

**Audit:** `FOOTER_UPDATED`, `NAVIGATION_*` untuk tautan footer.

**Acceptance criteria:** grup dan tautan dapat diatur; grup kosong hilang; `{year}` diganti tahun berjalan; 5 grup ditolak; sosial duplikat ditolak.

---

### FR-WEB-003 — Announcement Bar

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `website_config.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuat pengumuman: pesan, tautan opsional, periode, status aktif, urutan.
2. Sistem menyimpan; pengumuman aktif dalam periode tampil di atas header.
3. Bila lebih dari satu, pengumuman bergiliran setiap 6 detik.
4. Pengunjung dapat menutup bar untuk sesi tersebut.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `message` | 5–200 | `Pesan pengumuman wajib diisi (5–200 karakter).` |
| `linkLabel` | 0–40 | `Label tautan maksimal 40 karakter.` |
| `linkUrl` | internal/eksternal valid; wajib bila label diisi | `URL tautan tidak valid.` |
| `startsAt` | opsional; default sekarang | — |
| `endsAt` | opsional; harus > `startsAt` | `Waktu selesai harus setelah waktu mulai.` |
| Aktif bersamaan | maks 5 | `Maksimal 5 pengumuman aktif bersamaan.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tidak ada yang aktif | Bar tidak dirender; tidak ada ruang kosong |
| Pengumuman kedaluwarsa | Otomatis tidak tampil; status tetap aktif sampai dinonaktifkan |
| 6 pengumuman aktif | 422 `WEB_ANNOUNCEMENT_LIMIT` |
| Link label tanpa URL | 422 `WEB_ANNOUNCEMENT_LINK_REQUIRED` |
| Pesan mengandung HTML | Di-escape sebagai teks |
| Pengunjung menutup bar | Disimpan di `sessionStorage` per id; muncul lagi di sesi baru |
| `prefers-reduced-motion` | Tidak bergiliran otomatis; tampil statis item pertama + navigasi |

**Aturan bisnis:** pengumuman tidak memblokir konten. Warna bar mengikuti token tema (primary/accent) dengan kontras teks minimal 4,5:1. Maksimal 5 aktif mencegah clutter. Tidak ada targeting per halaman pada MVP.

**Audit:** `ANNOUNCEMENT_CREATED`, `ANNOUNCEMENT_UPDATED`, `ANNOUNCEMENT_ACTIVATED`, `ANNOUNCEMENT_DEACTIVATED`, `ANNOUNCEMENT_DELETED`.

**Acceptance criteria:** pengumuman aktif tampil; periode dihormati; 6 aktif ditolak; dismiss bertahan selama sesi; reduced motion menonaktifkan rotasi.

---

### FR-WEB-004 — Seasonal Theme

**Aktor:** pengelola_konten, admin_gereja · **Permission:** `website_config.manage` · **Priority:** Should

**Alur utama (terjadwal):**

1. Pelaku membuat tema: nama, slug, warna primary/accent/surface, hero 16:9, periode.
2. Pelaku mengaktifkan mode terjadwal.
3. Sistem menolak periode yang tumpang tindih dengan tema terjadwal lain.
4. Pada periode berlaku, tema otomatis dipakai website publik.

**Alur utama (manual):**

1. Pelaku memilih \"Aktifkan Sekarang\".
2. Sistem menonaktifkan tema manual lain dan menandai tema ini `forceActive`.
3. Tema berlaku sampai dinonaktifkan, meskipun di luar periode.
4. Pelaku dapat menonaktifkan; tema terjadwal kembali berlaku bila dalam periode.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `name` | 3–60 | `Nama tema wajib diisi (3–60 karakter).` |
| `slug` | 3–60, unik, kebab-case | `Slug tema tidak valid atau sudah dipakai.` |
| `primaryColor` | hex `#RRGGBB`; kontras dengan putih ≥ 4,5:1 | `Warna primary tidak memenuhi kontras minimum.` |
| `accentColor` | hex `#RRGGBB` | `Warna accent tidak valid.` |
| `surfaceColor` | hex `#RRGGBB` | `Warna surface tidak valid.` |
| `heroImage` | 16:9, 1600×900 s.d. 3840×2160, maks 5 MB | `Gambar hero harus 16:9.` |
| `startsAt`, `endsAt` | wajib untuk terjadwal; `endsAt > startsAt` | `Periode tema tidak valid.` |
| Periode | tidak boleh tumpang tindih dengan tema terjadwal lain | `Periode bertabrakan dengan tema lain.` |
| Tema aktif manual | hanya satu; mengaktifkan tema baru menonaktifkan yang lama | — |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tema terjadwal tumpang tindih | 409 `WEB_THEME_OVERLAP` |
| Aktifkan manual tema lain | Tema manual lama otomatis nonaktif dalam transaksi |
| Hapus tema yang aktif | 409 `WEB_THEME_ACTIVE`; nonaktifkan dahulu |
| Tema berakhir | Otomatis kembali ke tema default |
| Dua tema manual bersamaan | Ditolak oleh unique partial index |
| Hero gagal diunggah | Tema tetap tersimpan tanpa hero; error ditampilkan |
| Warna primary terlalu terang | 422 `WEB_THEME_CONTRAST` |

**Aturan bisnis:** hanya satu tema efektif. Urutan resolusi: `forceActive` → tema terjadwal yang berlaku → default. Tema hanya mengubah CSS variables `--color-primary`, `--color-accent`, `--color-surface`, dan hero homepage. Tema tidak mengubah navbar/footer layout. Tema manual menampilkan badge kecil \"Tema khusus\" di CMS, bukan di publik. Cache tema divalidasi saat aktivasi/perubahan.

**Audit:** `THEME_CREATED`, `THEME_UPDATED`, `THEME_SCHEDULED`, `THEME_ACTIVATED`, `THEME_DEACTIVATED`, `THEME_DELETED`.

**Acceptance criteria:** tema terjadwal berlaku pada periode; overlap ditolak; manual override menang; hanya satu manual aktif; tema berakhir kembali default; kontras rendah ditolak.

---

### FR-WEB-005 — Church Website Settings

**Aktor:** admin_gereja, pengelola_konten · **Permission:** `website_config.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka tab \"Pengaturan\".
2. Pelaku mengisi profil gereja, kontak, sosial, logo/favicon, metadata, dan footer.
3. Pelaku mengunggah logo/favicon/OG image.
4. Sistem memvalidasi dan menyimpan singleton.
5. Website publik memakai nilai baru setelah cache invalidated.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `churchName` | 3–120 | `Nama gereja wajib diisi (3–120 karakter).` |
| `tagline` | 0–120 | `Tagline maksimal 120 karakter.` |
| `description` | 0–500 | `Deskripsi maksimal 500 karakter.` |
| `address` | 10–300 | `Alamat wajib diisi (10–300 karakter).` |
| `phone` | 7–20, angka/`+`/`-`/spasi | `Nomor telepon tidak valid.` |
| `whatsapp` | 9–15 digit, diawali 62 | `Nomor WhatsApp tidak valid.` |
| `email` | email valid, maks 120 | `Email tidak valid.` |
| `mapUrl` | https, domain peta diizinkan | `URL peta tidak valid.` |
| `logo` | jpg/png/webp, maks 5 MB, min 200×200 | `Logo tidak valid.` |
| `favicon` | png, 512×512, maks 1 MB | `Favicon harus PNG 512×512.` |
| `ogImage` | 16:9, 1200×630 s.d. 2400×1260, maks 5 MB | `Gambar OG harus 16:9.` |
| `metaTitle` | 0–60 | `Meta title maksimal 60 karakter.` |
| `metaDescription` | 0–160 | `Meta description maksimal 160 karakter.` |
| `socialLinks` | maks 6, platform unik, https | `Tautan sosial tidak valid.` |
| `timezone` | `Asia/Jakarta` | `Zona waktu tidak didukung.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Baris settings belum ada | Seed membuat id=1 saat migrasi; GET mengembalikan default |
| Dua admin menyimpan bersamaan | Satu sukses; satu 409 `WEB_STALE_DATA` |
| Upload logo gagal | Field lain tetap dapat disimpan; logo lama dipertahankan |
| Hapus logo | Diizinkan; publik memakai inisial gereja |
| Email kosong | Diizinkan; tautan email disembunyikan |
| Sosial > 6 | 422 `WEB_SOCIAL_LIMIT` |
| Meta kosong | Fallback ke nama/tagline/deskripsi |

**Aturan bisnis:** hanya satu baris settings. Logo dan favicon disimpan di storage publik dengan nama generated. `{year}` pada copyright diganti saat render. Metadata fallback: `metaTitle = churchName`, `metaDescription = tagline || description`. `ogImage` fallback ke hero tema aktif atau logo. Semua tautan sosial dibuka di tab baru dengan `rel=\"noopener noreferrer\"`.

**Audit:** `WEBSITE_SETTINGS_UPDATED`, `WEBSITE_LOGO_UPDATED`, `WEBSITE_FAVICON_UPDATED`, `WEBSITE_OG_IMAGE_UPDATED`.

**Acceptance criteria:** settings tersimpan; logo/favicon tampil; meta fallback benar; sosial > 6 ditolak; `{year}` benar; perubahan tampil setelah invalidasi.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `WEB_NAV_DEPTH` | 422 | Submenu maksimal dua level. |
| `WEB_NAV_PARENT_INVALID` | 422 | Induk menu tidak valid. |
| `WEB_NAV_LIMIT` | 422 | Batas item navigasi tercapai. |
| `WEB_NAV_URL_INVALID` | 422 | URL menu tidak valid. |
| `WEB_CONFIRM_REQUIRED` | 409 | Konfirmasi diperlukan untuk menghapus item beserta submenu. |
| `WEB_ANNOUNCEMENT_LIMIT` | 422 | Maksimal 5 pengumuman aktif bersamaan. |
| `WEB_ANNOUNCEMENT_PERIOD` | 422 | Periode pengumuman tidak valid. |
| `WEB_ANNOUNCEMENT_LINK_REQUIRED` | 422 | URL wajib diisi bila label tautan diisi. |
| `WEB_THEME_OVERLAP` | 409 | Periode bertabrakan dengan tema lain. |
| `WEB_THEME_PERIOD` | 422 | Periode tema tidak valid. |
| `WEB_THEME_CONTRAST` | 422 | Warna primary tidak memenuhi kontras minimum. |
| `WEB_THEME_ACTIVE` | 409 | Tema sedang aktif; nonaktifkan sebelum menghapus. |
| `WEB_SOCIAL_LIMIT` | 422 | Maksimal 6 tautan sosial. |
| `WEB_SOCIAL_DUPLICATE` | 422 | Platform sosial duplikat. |
| `WEB_SOCIAL_URL_INVALID` | 422 | URL sosial harus https. |
| `WEB_META_TITLE_TOO_LONG` | 422 | Meta title maksimal 60 karakter. |
| `WEB_META_DESCRIPTION_TOO_LONG` | 422 | Meta description maksimal 160 karakter. |
| `WEB_NAV_NOT_FOUND` | 404 | Item navigasi tidak ditemukan. |
| `WEB_ANNOUNCEMENT_NOT_FOUND` | 404 | Pengumuman tidak ditemukan. |
| `WEB_THEME_NOT_FOUND` | 404 | Tema tidak ditemukan. |
| `WEB_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |
| `UPLOAD_*` | 422 | Validasi file |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-WEB-001 | FR-WEB-001 | `navigation_items` | `/website-config/navigation` |
| FR-WEB-002 | FR-WEB-002, FR-WEB-005 | `navigation_items`, `website_settings` | `/website-config/footer` |
| FR-WEB-003 | FR-WEB-003 | `announcement_bars` | `/website-config/announcements` |
| FR-WEB-004 | FR-WEB-004 | `seasonal_themes` | `/website-config/themes` |
| FR-WEB-005 | FR-WEB-005 | `website_settings` | `/website-config/settings` |
