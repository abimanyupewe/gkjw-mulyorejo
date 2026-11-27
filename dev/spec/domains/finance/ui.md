# Finance — UI

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `06-arsitektur/design-system.md`, `04-nfr.md` §Aksesibilitas

## 1. Daftar layar

| Layar | Route | Permission | FR |
| :--- | :--- | :--- | :--- |
| Ringkasan keuangan | `/cms/finance` | `finance.read` | FR-FIN-011 |
| Akun kas | `/cms/finance/accounts` | `finance.read` | FR-FIN-001 |
| Tambah/ubah akun | `/cms/finance/accounts/new`, `/cms/finance/accounts/:id/edit` | `finance.coa.manage` | FR-FIN-001 |
| Chart of Accounts | `/cms/finance/coa` | `finance.read` | FR-FIN-006 |
| Kategori transaksi | `/cms/finance/categories` | `finance.read` | FR-FIN-005 |
| Transaksi | `/cms/finance/transactions` | `finance.read` | FR-FIN-002..004 |
| Tambah/ubah transaksi | `/cms/finance/transactions/new`, `/cms/finance/transactions/:id/edit` | `finance.create` | FR-FIN-002 |
| Detail transaksi | `/cms/finance/transactions/:id` | `finance.read` | FR-FIN-003, FR-FIN-004, FR-FIN-008 |
| Transfer | `/cms/finance/transfers` | `finance.read` | FR-FIN-009 |
| Tambah transfer | `/cms/finance/transfers/new` | `finance.transfer` | FR-FIN-009 |
| Detail transfer | `/cms/finance/transfers/:id` | `finance.read` | FR-FIN-009 |
| Jurnal | `/cms/finance/journals` | `finance.read` | FR-FIN-007 |
| Detail jurnal | `/cms/finance/journals/:id` | `finance.read` | FR-FIN-007 |
| Saldo awal | `/cms/finance/opening-balances` | `finance.read` | FR-FIN-012 |
| Periode | `/cms/finance/periods` | `finance.read` | FR-FIN-013 |
| Import transaksi | `/cms/finance/imports` | `finance.import` | FR-FIN-010 |
| Laporan | `/cms/finance/reports` | `finance.report.read` | FR-FIN-011 |

Semua route berada di route group `(cms)` dan memakai layout CMS. BK hanya melihat menu Keuangan dengan data komisinya; menu COA, Transfer, Periode, dan Import disembunyikan bila permission tidak ada.

## 2. Navigasi dan ringkasan

Sub-navigasi Keuangan:

```text
Ringkasan · Transaksi · Transfer · Jurnal · Saldo Awal · Laporan · | Pengaturan: Akun, COA, Kategori, Periode, Import
```

Ringkasan `/cms/finance`:

1. Judul "Keuangan" dan periode aktif (bulan berjalan).
2. Kartu: Saldo Kas Gereja, Saldo Kas Komisi (agregat sesuai scope), Pendapatan Bulan Ini, Beban Bulan Ini, Neto.
3. Peringatan kuning bila ada transaksi `VERIFIED`/`APPROVED` menunggu posting, atau periode bulan lalu belum ditutup.
4. Tabel "Transaksi Terbaru" 5 baris dengan tautan detail.
5. Tabel "Saldo per Akun" dengan tautan ke laporan.
6. Tombol cepat "Tambah Transaksi" (bila `finance.create`) dan "Tutup Periode" (bila `finance.close`).

Kartu angka memakai `tabular-nums`; nominal negatif merah, positif hijau, nol netral. Jangan memakai warna saja: sertakan label "surplus"/"defisit".

## 3. Akun kas

### Daftar `/cms/finance/accounts`

- Filter: pencarian kode/nama, tipe (`Tunai`/`Bank`), komisi, status.
- Tabel: Kode, Nama, Tipe, Komisi, Saldo, Status, Aksi.
- Badge tipe: `Tunai` netral, `Bank` biru.
- Saldo rata kanan, format `Rp 12.500.000`.
- Aksi: "Lihat" (detail read-only), "Ubah" bila `finance.coa.manage`.
- Tombol "Tambah Akun" di kanan atas.

State: skeleton 5 baris; kosong "Belum ada akun kas." + tombol Tambah; error "Gagal memuat akun kas. Coba lagi."; 403 state tanpa data.

Mobile: kartu dengan kode+nama, tipe, komisi, saldo, badge status; aksi di menu `⋯`.

### Form akun

| Field | Label | Kontrol | Bantuan |
| :--- | :--- | :--- | :--- |
| `code` | Kode akun | Input teks uppercase | 3–20 karakter; tidak dapat diubah setelah ada transaksi |
| `name` | Nama akun | Input teks | Contoh: "Kas Umum", "Bank Komisi Musik" |
| `ministryId` | Komisi | Select opsional | Kosongkan untuk kas gereja |
| `coaAccountId` | Akun COA | Select akun aset postable | Dikelompokkan per induk; satu akun COA hanya untuk satu akun kas |
| `type` | Tipe | Radio `Tunai` / `Bank` | |
| `bankName` | Nama bank | Input teks | Muncul bila `Bank` |
| `bankAccountNumber` | Nomor rekening | Input digit | Muncul bila `Bank`, 6–30 digit |
| `isActive` | Aktif | Switch | |

Pesan inline:

| Kondisi | Pesan |
| :--- | :--- |
| Kode kosong/format salah | `Kode akun 3–20 karakter huruf kapital, angka, atau tanda hubung.` |
| Kode duplikat | `Kode akun sudah dipakai.` |
| Komisi nonaktif | `Komisi tidak aktif.` |
| COA bukan aset postable | `Pilih akun COA aset yang dapat diposting.` |
| Bank tanpa nama/rekening | `Nama bank dan nomor rekening wajib diisi.` |
| Menonaktifkan akun bersaldo | `Akun masih memiliki saldo. Kosongkan saldo terlebih dahulu.` |

Aksi: "Batal", "Simpan". Bila menonaktifkan akun, modal konfirmasi menampilkan saldo dan jumlah transaksi pending.

## 4. Chart of Accounts

Layout dua kolom: pohon COA (kiri, 60%) dan panel detail/form (kanan, 40%).

- Pencarian kode/nama; filter tipe dan status.
- Baris pohon: chevron, kode monospace, nama, badge tipe, badge "Non-posting", badge "Nonaktif".
- Klik baris menampilkan detail di panel kanan: tipe, saldo normal, induk, status, jumlah jurnal.
- Tombol "Tambah Akun" membuka form di panel kanan.
- Aksi "Ubah" hanya untuk `finance.coa.manage`.

Form: kode, nama, tipe, saldo normal (read-only mengikuti tipe), induk (select dengan penelusuran; tidak boleh diri sendiri/descendant), postable, aktif.

Pesan: "Induk harus bertipe sama.", "Hierarki tidak boleh membentuk siklus.", "Akun sudah dipakai jurnal; tipe tidak dapat diubah.", "Akun masih memiliki anak aktif."

Akun sistem menampilkan ikon kunci dan tidak dapat dinonaktifkan.

## 5. Kategori transaksi

Tabel: Kode, Nama, Jenis, COA, Urutan, Status, Aksi. Filter jenis dan status.

Form dalam dialog:

- Kode uppercase, nama, jenis radio `Pendapatan`/`Beban`, COA (difilter sesuai jenis), urutan, aktif.
- Bila jenis diubah, daftar COA direset.
- Peringatan "Jenis tidak dapat diubah setelah kategori dipakai transaksi posted."

Pesan: "Kode kategori sudah dipakai.", "COA harus akun pendapatan/beban yang dapat diposting.", "Kategori masih dipakai transaksi draft."

## 6. Transaksi

### Daftar `/cms/finance/transactions`

Filter bar:

1. Pencarian nomor/deskripsi/referensi.
2. Status multi-select.
3. Jenis (`Pendapatan`/`Beban`).
4. Akun kas.
5. Kategori.
6. Rentang tanggal (`dateFrom`, `dateTo`).
7. Tombol "Terapkan" dan "Reset".

Tabel: Nomor, Tanggal, Jenis, Akun, Kategori, Nominal, Status, Aksi.

- Nomor monospace; tautan ke detail.
- Jenis badge: `Pendapatan` hijau, `Beban` merah, `Reversal`/`Adjustment` ungu dengan teks tambahan.
- Nominal rata kanan; beban diberi tanda `−` secara visual tetapi nilai API tetap positif.
- Status badge:

| Status | Warna | Label |
| :--- | :--- | :--- |
| `DRAFT` | Abu | Draf |
| `SUBMITTED` | Biru | Diajukan |
| `VERIFIED` | Ungu | Terverifikasi |
| `APPROVED` | Hijau | Disetujui |
| `POSTED` | Hijau tua | Posted |

- Baris transaksi koreksi menampilkan ikon panah balik dan tautan ke transaksi asli.

Aksi baris: "Lihat", "Ubah" (`DRAFT` + `finance.create`), "Hapus" (`DRAFT`), "Ajukan" (`DRAFT`), "Verifikasi" (`SUBMITTED` + `finance.verify`), "Approve" (`VERIFIED` + ≥ ambang + `finance.approve`), "Posting" (`VERIFIED` < ambang atau `APPROVED` + `finance.post`).

Bila aksi tidak tersedia karena pemisahan tugas, tombol tetap tampil tetapi `disabled` dengan tooltip: "Anda pembuat transaksi ini." atau "Anda sudah memverifikasi transaksi ini." Jangan menyembunyikan aturan; jelaskan.

State kosong: "Belum ada transaksi." + tombol Tambah. Empty filter: "Tidak ada transaksi yang cocok." + Reset.

Mobile: kartu; nomor dan nominal di baris atas, status di kanan, akun/kategori di bawah, aksi di menu `⋯`.

### Form transaksi

Urutan field:

1. Jenis: segmented control `Pendapatan` / `Beban`.
2. Akun kas: select; BK hanya akun komisinya. Menampilkan saldo saat ini di bawah field.
3. Kategori: select difilter berdasarkan jenis; menampilkan COA tujuan.
4. Tanggal transaksi: date picker; maksimal hari ini; peringatan bila periode tertutup.
5. Nominal: input rupiah dengan pemisah ribuan; hanya digit; tanpa desimal.
6. Deskripsi: textarea 2 baris; 5–500 karakter dengan penghitung.
7. Referensi eksternal: opsional; bantuan "Mencegah duplikasi saat import."
8. Catatan: opsional.

Panel kanan "Pratinjau Jurnal":

```text
Kas Umum (1-1000)            Debit   Rp 1.500.000
Pendapatan Persembahan (4-1000)      Kredit  Rp 1.500.000
```

Pratinjau berubah saat jenis, akun, kategori, dan nominal berubah. Bila data belum lengkap, tampilkan state kosong "Pratinjau muncul setelah akun, kategori, dan nominal diisi."

Aksi bawah: "Batal", "Simpan Draf", "Simpan & Ajukan". "Simpan & Ajukan" memanggil create lalu submit; bila submit gagal, transaksi tetap tersimpan sebagai draf dan tampilkan pesan.

Pesan inline:

| Kondisi | Pesan |
| :--- | :--- |
| Akun kosong | `Akun kas wajib dipilih.` |
| Kategori kosong | `Kategori wajib dipilih.` |
| Tanggal kosong | `Tanggal transaksi wajib diisi.` |
| Tanggal masa depan | `Tanggal transaksi tidak boleh melewati hari ini.` |
| Periode tertutup | `Periode sudah ditutup. Pilih tanggal lain atau hubungi bendahara umum.` |
| Nominal kosong/0 | `Nominal harus lebih dari 0.` |
| Deskripsi < 5 | `Deskripsi wajib diisi (5–500 karakter).` |
| Referensi duplikat | `Nomor referensi sudah dipakai pada akun ini.` |

### Detail transaksi

Header:

- Nomor transaksi monospace dan badge status.
- Nominal besar dengan jenis (`Pendapatan`/`Beban`).
- Tanggal, akun, kategori, deskripsi.
- Badge `Reversal`/`Adjustment` + tautan transaksi asli bila koreksi.
- Tombol aksi sesuai status dan aturan pemisahan tugas.

Body dua kolom:

- Kiri: detail field, catatan, riwayat approval (timeline vertikal: aksi, aktor, waktu, catatan).
- Kanan: panel jurnal (bila posted) atau pratinjau jurnal; panel "Alur Persetujuan" yang menunjukkan langkah dan siapa yang diperlukan.

Bila transaksi dikembalikan, tampilkan alert kuning di atas: "Dikembalikan oleh {nama}: {alasan}" dengan waktu.

Aksi:

| Status | Tombol | Modal |
| :--- | :--- | :--- |
| `DRAFT` | Ubah, Hapus, Ajukan | Hapus: konfirmasi destruktif |
| `SUBMITTED` | Verifikasi, Kembalikan, Tolak | Verifikasi: konfirmasi ringkas; return/reject: textarea alasan wajib |
| `VERIFIED` < ambang | Posting | Konfirmasi berisi pratinjau jurnal dan dampak saldo |
| `VERIFIED` ≥ ambang | Approve, Tolak | Approve: konfirmasi; hanya ketua majelis |
| `APPROVED` | Posting | Konfirmasi |
| `POSTED` | Reversal, Adjustment | Form koreksi |

Modal konfirmasi posting menampilkan:

- Nominal dan akun.
- Saldo akun sebelum dan sesudah.
- Debit/kredit jurnal.
- Peringatan bila saldo menjadi negatif (posting diblokir).

Modal reversal: tanggal koreksi (default hari ini), deskripsi wajib; nominal read-only sama dengan asli. Modal adjustment: field transaksi baru lengkap.

### Aksi verifikasi/approval

- Modal verifikasi: ringkasan transaksi, checkbox "Saya sudah memeriksa bukti dan nominal", catatan opsional.
- Return/reject: textarea alasan (10–300), pilihan alasan cepat ("Nominal tidak sesuai", "Bukti belum lengkap", "Akun salah") yang mengisi textarea dan tetap dapat diedit.
- Tombol "Verifikasi" tidak aktif untuk pembuat; teks bantuan "Pembuat transaksi tidak dapat memverifikasi sendiri."
- Untuk transaksi ≥ Rp 5.000.000, tampilkan callout: "Transaksi ini memerlukan persetujuan ketua majelis setelah verifikasi."

## 7. Transfer

### Daftar

Tabel: Nomor, Tanggal, Dari Akun, Ke Akun, Nominal, Status, Aksi. Filter status, akun, rentang tanggal.

### Form transfer

Field: akun sumber, akun tujuan (tidak boleh sama), tanggal, nominal, deskripsi. Panel kanan menampilkan:

```text
Kas Umum (1-1000)       Kredit  Rp 2.000.000
Kas Musik (1-1001)      Debit   Rp 2.000.000
```

Peringatan: "Transfer tidak dihitung sebagai pendapatan atau beban." Saldo sumber setelah transfer ditampilkan; bila negatif, tombol simpan nonaktif dengan pesan "Saldo kas tidak mencukupi."

### Detail

Sama seperti detail transaksi, dengan tambahan kartu "Dari" dan "Ke". Alur selalu menampilkan langkah approval, termasuk nominal kecil. Aksi posting hanya setelah `APPROVED`.

## 8. Jurnal

### Daftar

Filter rentang tanggal, sumber (`Transaksi`, `Transfer`, `Saldo Awal`, `Reversal`, `Adjustment`), akun kas, pencarian nomor/deskripsi.

Tabel: Nomor, Tanggal, Sumber, Deskripsi, Total Debit, Total Kredit, Posted By, Aksi "Lihat".

### Detail

Header: nomor jurnal, tanggal, badge sumber, deskripsi, aktor dan waktu posting.

Tabel baris: No, Akun COA, Debit, Kredit, Memo. Footer total debit/kredit dengan indikator seimbang (centang hijau) — harus selalu seimbang.

Callout netral: "Jurnal yang sudah diposting tidak dapat diubah. Koreksi dilakukan lewat reversal atau adjustment pada transaksi sumber." Tautan ke transaksi sumber.

Tidak ada tombol edit/hapus.

## 9. Saldo awal

Daftar: Akun, Periode, Nominal, Status, Aksi. Filter akun/periode/status.

Form: akun, periode (hanya `OPEN`/`REOPENED`), nominal, catatan. Bantuan: "Saldo awal tidak dihitung sebagai pendapatan."

Detail menampilkan status workflow dan pratinjau jurnal (debit kas, kredit Saldo Awal). Tombol Verifikasi dan Posting mengikuti permission dan larangan self-verification.

## 10. Periode dan tutup buku

`/cms/finance/periods` menampilkan kartu per bulan dalam satu tahun, dikelompokkan per tahun.

Kartu periode:

- Nama bulan + tahun.
- Badge status: `Buka` (hijau), `Ditutup` (netral), `Dibuka Ulang` (kuning).
- Ringkasan: transaksi posted, pending, pendapatan, beban.
- Tombol "Tutup Periode" bila `OPEN`/`REOPENED` dan `finance.close`.
- Tombol "Buka Ulang" bila `CLOSED` dan `finance.reopen`.

Modal tutup:

1. Ringkasan periode.
2. Daftar transaksi/transfer/saldo awal yang belum posted, bila ada; tombol tutup nonaktif.
3. Checkbox "Saya memahami laporan periode ini akan dikunci."
4. Tombol "Tutup Periode" destruktif-netral.

Modal buka ulang:

- Hanya untuk super_admin.
- Textarea alasan minimal 20 karakter dengan penghitung.
- Peringatan merah: "Membuka ulang periode memungkinkan perubahan laporan yang sudah diserahkan. Tindakan ini tercatat di audit log."
- Tombol "Buka Ulang Periode" memerlukan konfirmasi kedua (ketik nama bulan).

## 11. Import

Wizard tiga langkah:

### Langkah 1 — Unggah

- Dropzone CSV/XLSX, maks 5 MB.
- Tautan "Unduh template CSV" dan "Unduh template XLSX".
- Daftar kolom template ditampilkan dalam tabel.
- Tombol "Unggah dan Pratinjau".

### Langkah 2 — Pratinjau

- Ringkasan: total baris, valid, error, total nominal.
- Tabel baris: No, Tanggal, Akun, Kategori, Jenis, Nominal, Deskripsi, Referensi, Status.
- Baris error diberi latar merah muda dan ikon; sel yang salah digarisbawahi.
- Panel error per baris: kode + pesan.
- Filter "Semua / Valid / Error".
- Tombol "Unduh hasil validasi" (CSV).
- Tombol "Konfirmasi Import" nonaktif bila `invalidRows > 0`; teks bantuan "Perbaiki semua baris error lalu unggah ulang."
- Timer "Preview berlaku 30 menit."

### Langkah 3 — Hasil

- Jumlah transaksi dibuat, tautan ke daftar transaksi dengan filter `importBatchId`.
- Catatan: "Semua transaksi dibuat sebagai draf. Ajukan dan verifikasi secara terpisah."

## 12. Laporan

Filter bar lengket di atas:

- Rentang tanggal (default bulan berjalan).
- Akun kas (multi), komisi (bila `all`), kategori.
- Tombol "Terapkan", "Reset", "Export".

Tab laporan: Ringkasan, Per Akun, Per Kategori, Konsolidasi, Saldo.

- Ringkasan: kartu pendapatan, beban, neto; tabel per jenis; catatan "Menunggu posting: 2 transaksi (Rp 1.750.000)".
- Per Akun: tabel saldo awal, debit, kredit, saldo akhir; total di footer.
- Per Kategori: tabel kategori, jenis, jumlah transaksi, nominal; bar visual proporsional.
- Konsolidasi: kartu total; tabel per akun; bagian "Eliminasi transfer" yang menjelaskan transfer tidak dihitung pendapatan/beban.
- Saldo: tabel seluruh akun per tanggal akhir.

Semua angka rata kanan dan `tabular-nums`. Export memakai dialog pilihan format (`CSV`/`XLSX`) dan menampilkan spinner; setelah selesai, file terunduh.

State kosong: "Tidak ada data pada rentang ini." Export tetap tersedia dengan header saja.

## 13. Komponen bersama

| Komponen | Aturan |
| :--- | :--- |
| `MoneyInput` | Hanya digit, pemisah ribuan titik, tanpa desimal; nilai disimpan integer; `aria-describedby` menampilkan "dalam rupiah" |
| `MoneyText` | Format `Rp 12.500.000`; negatif `−Rp ...`; `tabular-nums` |
| `StatusBadge` | Mapping status finance; selalu ada teks, bukan warna saja |
| `JournalPreview` | Debit/kredit seimbang; total di footer; state kosong bila belum lengkap |
| `WorkflowTimeline` | Aktor, aksi, waktu, catatan; urut kronologis |
| `PeriodBadge` | `Buka`/`Ditutup`/`Dibuka Ulang` |
| `ScopeBanner` | Muncul untuk BK: "Anda melihat data Komisi {nama}." |

## 14. Aksesibilitas

- Semua field punya label eksplisit; pesan error terhubung via `aria-describedby` dan `aria-invalid`.
- Fokus berpindah ke field pertama yang error setelah submit.
- Modal memerangkap fokus, `Esc` menutup kecuali konfirmasi destruktif yang sedang memproses, dan mengembalikan fokus ke pemicu.
- Status async diumumkan lewat `aria-live="polite"`: "Transaksi berhasil diposting."
- Tabel dapat dinavigasi keyboard; tombol aksi punya `aria-label` yang menyebut nomor transaksi.
- Kontras badge memenuhi WCAG AA; status tidak boleh dibedakan hanya dengan warna.
- Nominal dibacakan dengan satuan "rupiah" oleh screen reader melalui teks tersembunyi.
- Grafik/batang kategori memiliki alternatif tabel.
- Form dapat diselesaikan tanpa drag: dropzone import juga berupa tombol "Pilih berkas".

## 15. Mobile dan responsif

- Tabel berubah menjadi kartu di bawah `768px`; kolom prioritas: nomor, nominal, status, tanggal.
- Filter menjadi bottom sheet dengan tombol "Terapkan" lengket.
- Form satu kolom; panel pratinjau jurnal pindah ke bawah form dan dapat dilipat.
- Aksi utama (Simpan/Ajukan/Posting) memakai sticky action bar di bawah.
- Modal menjadi full-screen sheet; tombol tutup di kiri atas.
- Tabel jurnal mempertahankan scroll horizontal dengan kolom nomor dan total sticky; alternatif kartu per baris disediakan.
- Angka tidak pernah terpotong; gunakan `overflow-wrap` hanya untuk deskripsi, bukan nominal.

## 16. Permission-driven UI

| Permission | Efek UI |
| :--- | :--- |
| `finance.read` | Menu Keuangan, daftar, detail, laporan |
| `finance.create` | Tombol Tambah/Ubah/Hapus/Ajukan, form transaksi, saldo awal |
| `finance.verify` | Tombol Verifikasi/Return/Reject |
| `finance.approve` | Tombol Approve pada transaksi ≥ ambang dan transfer |
| `finance.post` | Tombol Posting |
| `finance.transfer` | Menu dan form Transfer |
| `finance.coa.manage` | Menu Akun/COA/Kategori dan aksi ubah |
| `finance.import` | Menu Import |
| `finance.report.read` | Menu Laporan |
| `finance.close` | Tombol Tutup Periode |
| `finance.reopen` | Tombol Buka Ulang (super_admin) |
| `reporting.export` | Tombol Export |

Tombol yang tidak diizinkan tidak dirender, kecuali tombol yang dinonaktifkan karena aturan pemisahan tugas (tetap tampil dengan alasan). Halaman tanpa permission menampilkan state 403 dengan tautan "Kembali ke dashboard".
