# Notifications — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Lonceng notifikasi | header CMS | `notifications.read` | FR-NOT-001 |
| Daftar notifikasi | `/cms/notifications` | `notifications.read` | FR-NOT-001 |
| Preferensi | `/cms/notifications/preferences` | `notifications.read` | FR-NOT-001, FR-NOT-006 |
| Kirim manual | `/cms/notifications/send` | `notifications.send` | FR-NOT-007 |
| Template | `/cms/notifications/templates` | `notifications.template.manage` | FR-NOT-004 |
| Editor template | `/cms/notifications/templates/:id` | `notifications.template.manage` | FR-NOT-004 |
| Rule | `/cms/notifications/rules` | `notifications.rules.manage` | FR-NOT-005 |
| Delivery log | `/cms/notifications/delivery` | `notifications.template.manage` | FR-NOT-002 |

## 2. Lonceng

- Ikon lonceng di header kanan, sebelah avatar.
- Badge angka belum dibaca, maks `99+`.
- Klik membuka panel dropdown 360 px (mobile full-screen).
- Panel memuat 5 notifikasi terbaru, tombol "Tandai semua dibaca", dan "Lihat semua".
- Setiap item: ikon berdasarkan event, judul, cuplikan 2 baris, waktu relatif, titik biru bila belum dibaca.
- Notifikasi `CRITICAL` memakai ikon peringatan dan border kiri merah.
- Klik item menandai dibaca dan membuka `linkUrl` bila ada.
- Polling ringan setiap 60 detik saat tab aktif; berhenti saat tab tidak aktif.
- `aria-live="polite"` untuk jumlah belum dibaca; tidak mengumumkan setiap polling.
- Escape menutup panel; fokus kembali ke lonceng.

## 3. Daftar notifikasi

- Judul "Notifikasi" + jumlah belum dibaca.
- Filter: semua/belum dibaca, event type.
- Tombol "Tandai semua dibaca".
- Baris: ikon, judul, isi (maks 2 baris), waktu, status baca.
- Klik membuka detail drawer; link internal/eksternal.
- Pagination 20.
- Empty: "Belum ada notifikasi."
- Empty filter: "Tidak ada notifikasi yang cocok." + Reset.
- Mobile: kartu; badge tetap.

## 4. Preferensi

Tabel per event opsional:

| Kolom | Isi |
| :--- | :--- |
| Event | Nama event yang dapat dibaca |
| In-app | Toggle |
| Email | Toggle |
| Kelas | Badge `Opsional` |

Notifikasi wajib ditampilkan terpisah di atas dengan badge `Wajib` dan toggle nonaktif + bantuan "Notifikasi wajib tidak dapat dimatikan."

Aksi:
- Toggle langsung menyimpan dengan optimistic update; gagal → rollback + toast.
- Tombol "Simpan" tetap tersedia untuk perubahan batch.
- Perubahan belum disimpan memicu peringatan saat meninggalkan halaman.
- Sukses: toast "Preferensi disimpan."

Pesan: `Preferensi tidak berlaku untuk notifikasi wajib.`, `Gagal menyimpan preferensi. Coba lagi.`

## 5. Kirim manual

Form:

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Judul | Input | 3–150 |
| Isi | Textarea | 10–2.000, penghitung |
| Tautan | Input | opsional; internal/eksternal |
| Kanal | Checkbox | In-app, Email; minimal satu |
| Penerima | Radio | Semua CMS / Role / Pengguna |
| Role | Multi-select | bila Role |
| Pengguna | Search multi-select | bila Pengguna; maks 50 |

Panel kanan menampilkan ringkasan penerima dan peringatan bila > 100. Tombol "Kirim Notifikasi" membuka dialog konfirmasi; untuk > 100 penerima, input teks `KIRIM`.

Setelah sukses: halaman hasil dengan jumlah penerima, kanal, dan tautan ke delivery log. Email queued ditandai "Dalam antrean".

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| Judul kosong | `Judul notifikasi wajib diisi (3–150 karakter).` |
| Isi < 10 | `Isi notifikasi wajib diisi (10–2.000 karakter).` |
| Tautan invalid | `Tautan notifikasi tidak valid.` |
| Kanal kosong | `Pilih minimal satu kanal.` |
| Role kosong | `Pilih minimal satu role.` |
| Pengguna kosong | `Pilih minimal satu pengguna.` |
| > 500 penerima | `Maksimal 500 penerima per notifikasi.` |
| Duplikat | `Notifikasi serupa baru saja dikirim.` |

## 6. Template

### Daftar

Tabel: Kode, Nama, Kanal, Subjek, Status, Wajib, Diperbarui, Aksi.
Filter kanal/status/pencarian.
Tombol "Tambah Template".

### Editor

Dua kolom: form (60%) dan preview (40%).

- Kode read-only saat edit.
- Kanal read-only saat edit (buat template baru untuk kanal lain).
- Subjek hanya untuk email.
- Body textarea 12 baris; variabel dapat disisipkan lewat menu chip.
- Penghitung 5.000 karakter.
- Preview memakai data contoh; tombol "Kirim Test" membuka input email (default email aktor).
- Riwayat revisi di drawer kanan: nomor, aktor, waktu, tombol lihat/pulihkan.
- Template mandatory: toggle aktif nonaktif dan diberi bantuan.

Pesan: `Kode template tidak valid atau sudah dipakai.`, `Subjek template wajib diisi (3–150 karakter).`, `Isi template wajib diisi (10–5.000 karakter).`, `Variabel template tidak dikenal.`, `Template notifikasi wajib tidak dapat dinonaktifkan.`

## 7. Rule

Tabel: Event, Kelas, Kanal, Penerima, Status, Diperbarui, Aksi.

Editor drawer:
- Event read-only.
- Kanal checkbox.
- Tipe penerima radio.
- Role/user selector sesuai tipe.
- Kondisi JSON opsional dengan editor key-value sederhana; validasi 1 KB.
- Rule mandatory read-only dengan badge `Wajib`.

Pesan: `Pilih minimal satu kanal.`, `Pilih minimal satu role.`, `Pilih minimal satu pengguna.`, `Rule notifikasi wajib tidak dapat diubah.`, `Rule untuk event ini sudah ada.`

## 8. Delivery log

Tabel: Waktu, Event, Kanal, Penerima (nama + domain email tersamar), Status, Percobaan, Error, Aksi.

- Status badge: `Menunggu`, `Terkirim`, `Gagal`, `Dilewati`.
- Filter status/kanal/event/tanggal.
- Detail drawer: error code, waktu percobaan, provider id (bila ada).
- Tidak ada tombol kirim ulang manual pada MVP; retry otomatis.
- Export CSV tidak disediakan pada MVP.

## 9. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading panel | Skeleton 3 baris |
| Loading daftar | Skeleton 6 baris |
| Empty | Pesan + aksi |
| Error | "Gagal memuat notifikasi. Coba lagi." |
| Polling gagal | Tetap menampilkan data terakhir; tanpa toast berulang |
| 403 | Halaman akses ditolak |
| Email gagal | Badge gagal + detail error |

Mobile: panel full-screen; tabel menjadi kartu; editor template satu kolom; preview di bawah form; target sentuh 44 px.

## 10. Aksesibilitas

- Lonceng memiliki `aria-label` yang menyebut jumlah belum dibaca.
- Badge tidak hanya warna; teks angka disertakan.
- Item notifikasi adalah tombol/tautan, bukan `div` klik.
- Drawer memerangkap fokus; `Esc` menutup; fokus kembali ke pemicu.
- Toggle memiliki label dan status `aria-checked`.
- Toast error `role="alert"`.
- Waktu memakai `<time datetime>`.
- Reduced motion menonaktifkan animasi panel.
- Kontras badge dan teks minimal 4,5:1.

## 11. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `notifications.read` | Lonceng, daftar, preferensi |
| `notifications.send` | Menu Kirim Manual |
| `notifications.template.manage` | Menu Template dan Delivery Log |
| `notifications.rules.manage` | Menu Rule |

Tanpa permission terkait, menu disembunyikan; akses langsung menghasilkan 403.
