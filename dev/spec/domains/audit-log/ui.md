# Audit Log — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Daftar audit | `/cms/audit-logs` | `audit_log.read` | FR-AUD-001..005 |
| Detail audit | drawer dari daftar | `audit_log.read` | FR-AUD-003, 005 |
| Riwayat akses | `/cms/audit-logs/accesses` | `audit_log.read` | FR-AUD-007 |
| Export | dialog dari daftar | `audit_log.export` | FR-AUD-006 |

Halaman hanya-baca. Tidak ada tombol tambah, ubah, atau hapus.

## 2. Daftar audit

### Header

- Judul \"Audit Log\" + deskripsi satu baris.
- Badge \"Hanya baca\".
- Tombol \"Export\" (bila berizin).
- Tautan \"Riwayat Akses\".

### Filter

| Field | Kontrol | Catatan |
| :--- | :--- | :--- |
| Rentang tanggal | Date range | default 7 hari; maks 1 tahun |
| Aktor | Search user | opsional |
| Action | Searchable select | kode action |
| Modul | Select | auth, members, finance, dst. |
| Entitas | Input tipe + id | opsional |
| Outcome | Select | Sukses/Gagal |
| Request ID | Input | opsional |

Tombol \"Terapkan\" dan \"Reset\". Filter aktif sebagai chip.

### Tabel

Kolom: Waktu, Aktor, Action, Modul, Entitas, Outcome, Deskripsi.

- Waktu WIB, `<time>`.
- Aktor: nama + role kecil; \"Sistem\" untuk sistem.
- Action ditampilkan sebagai label ramah + kode monospace.
- Entitas: tipe + id.
- Outcome badge hijau/merah dengan teks.
- Klik baris membuka drawer.
- Pagination 20.
- Loading skeleton 8 baris.
- Empty: \"Tidak ada aktivitas pada rentang ini.\"
- Error: banner \"Gagal memuat audit log. Coba lagi.\"

## 3. Detail audit

Drawer kanan 520 px (mobile full-screen).

Bagian:

1. Ringkasan: action, waktu, aktor, role, outcome, request id.
2. Entitas: tipe + id + tautan ke halaman entitas bila route dikenal.
3. Perubahan: tabel Field, Sebelum, Sesudah.
4. Metadata: key-value; nilai sensitif tetap tidak ada.
5. Teknis: IP hash (potong 12 karakter + tombol salin), user agent.

Perubahan:

| Field | Sebelum | Sesudah |
| :--- | :--- | :--- |
| `status` | `Aktif` | `Meninggal` |
| `nik` | `••••••••` | `••••••••` |

- Field sensitif menampilkan badge \"Disamarkan\" dan nilai `••••••••`, bukan `null`.
- Perubahan kosong: \"Tidak ada perubahan field.\"
- Nilai panjang dipotong 200 karakter + \"Lihat detail\" (tetap tidak untuk sensitif).
- Diff tidak memakai warna saja; teks \"Sebelum\"/\"Sesudah\".
- Tombol \"Tutup\"; `Esc` menutup; fokus kembali ke baris.

## 4. Export

Dialog:

- Ringkasan filter + perkiraan jumlah baris.
- Format radio: CSV, XLSX.
- Peringatan bila > 10.000: \"Persempit filter. Export maksimal 10.000 baris.\"
- Tombol \"Export\".
- Setelah sukses, unduhan langsung; toast \"Export audit diunduh.\"
- Gagal: pesan + kode.

Pesan:

| Kondisi | Pesan |
| :--- | :--- |
| > 10.000 | `Export audit melebihi 10.000 baris. Persempit filter.` |
| Rentang > 1 tahun | `Rentang audit maksimal satu tahun.` |
| Format kosong | `Pilih format export.` |
| Gagal | `Export audit gagal. Coba lagi.` |

## 5. Riwayat akses

Tabel: Waktu, Aktor, Tipe, Baris, Format, Filter hash.

- Badge `Lihat`/`Export`.
- Filter tipe/tanggal/aktor.
- Filter hash ditampilkan 12 karakter + salin.
- Tidak ada aksi.
- Empty: \"Belum ada akses audit tercatat.\"
- Catatan: \"Halaman ini tidak mencatat akses baru.\"

## 6. State dan responsif

| State | Tampilan |
| :--- | :--- |
| Loading | Skeleton tabel |
| Empty | Pesan + reset filter |
| Error | Banner + coba lagi |
| 403 | Halaman akses ditolak |
| Rentang invalid | Error field |
| Export besar | Peringatan sebelum kirim |
| Immutable | Tidak ada kontrol edit |

Mobile: filter drawer; tabel menjadi kartu; drawer detail full-screen; diff menjadi blok bertumpuk; target sentuh 44 px.

## 7. Aksesibilitas

- Tabel memiliki caption dan `scope`.
- Drawer memerangkap fokus; `Esc` menutup.
- Badge outcome memiliki teks.
- Diff tidak hanya warna; label eksplisit.
- Nilai tersamar diumumkan sebagai \"disamarkan\".
- Tombol salin memiliki `aria-label` dan konfirmasi.
- Kontras minimal 4,5:1.
- Waktu memakai `<time datetime>`.
- Pagination dapat dioperasikan keyboard.

## 8. Permission-driven UI

| Permission | Efek |
| :--- | :--- |
| `audit_log.read` | Menu Audit Log + Riwayat Akses |
| `audit_log.export` | Tombol Export |

Tanpa permission, menu disembunyikan; akses langsung 403.
