# Finance — Requirement

Pengelolaan kas komisi dan kas gereja: akun, kategori transaksi, Chart of Accounts, transaksi, verifikasi, approval, posting jurnal, transfer, import, saldo awal, laporan, dan tutup buku.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/finance` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan

Domain ini menjaga integritas keuangan gereja dengan pembukuan double-entry. Setiap transaksi yang diposting menghasilkan jurnal seimbang; jurnal yang sudah diposting tidak dapat diubah. Koreksi dilakukan dengan reversal atau adjustment yang mereferensikan transaksi asli.

Batas domain:

- Identitas komisi dan status aktifnya berasal dari domain `ministries`. Akun kas komisi hanya boleh dibuat untuk komisi aktif.
- Laporan konsolidasi lintas modul disajikan domain `reporting`; domain ini menyediakan data dan agregat keuangan.
- Riwayat verifikasi dan approval disimpan di `transaction_approvals`; transisi submit/posting dan perubahan lain disimpan di audit log global.
- Tidak ada integrasi payment gateway, pajak, atau multi-currency pada MVP. Mata uang tunggal IDR tanpa desimal.
- Status transaksi mengikuti ADR-015, tutup buku mengikuti ADR-006.

## 2. Aktor, permission, dan data scope

| Aksi | Permission | Role bawaan | Scope |
| :--- | :--- | :--- | :--- |
| Melihat akun, transaksi, jurnal, laporan | `finance.read` | admin_gereja, ketua_majelis, bendahara_umum, bendahara_komisi | `all`; BK `commission` |
| Membuat transaksi dan saldo awal | `finance.create` | bendahara_umum, bendahara_komisi | BU `all`; BK `commission` |
| Memverifikasi transaksi | `finance.verify` | admin_gereja, bendahara_umum | `all` |
| Approval kedua transaksi ≥ Rp 5.000.000 | `finance.approve` | admin_gereja, ketua_majelis | `all` |
| Posting transaksi dan saldo awal | `finance.post` | bendahara_umum | `all` |
| Transfer antarkas | `finance.transfer` | bendahara_umum | `all` |
| Mengelola Chart of Accounts | `finance.coa.manage` | bendahara_umum | `all` |
| Import transaksi | `finance.import` | bendahara_umum, bendahara_komisi | BU `all`; BK `commission` |
| Laporan keuangan | `finance.report.read` | admin_gereja, ketua_majelis, bendahara_umum, bendahara_komisi | `all`; BK `commission` |
| Menutup periode | `finance.close` | bendahara_umum | `all` |
| Membuka ulang periode | `finance.reopen` | super_admin | `all` |

Aturan tambahan:

- BK hanya dapat melihat dan membuat transaksi pada akun kas komisi yang tercatat di `user_scopes`. Percobaan akses akun komisi lain → 403 `FIN_SCOPE_DENIED`.
- `admin_gereja` tidak membuat transaksi; tugasnya memverifikasi transaksi yang dibuat `bendahara_umum` (ADR-015 butir 4).
- `super_admin` memiliki semua permission tetapi tetap tunduk pada larangan pembuat menjadi verifikator.

## 3. Status transaksi

Status kanonik: `DRAFT`, `SUBMITTED`, `VERIFIED`, `APPROVED`, `POSTED`.

| Status | Arti |
| :--- | :--- |
| `DRAFT` | Dibuat, masih dapat diubah atau dihapus |
| `SUBMITTED` | Diajukan untuk verifikasi |
| `VERIFIED` | Lolos verifikasi; siap posting (nominal < ambang) atau menunggu approval |
| `APPROVED` | Lolos approval kedua; siap posting (nominal ≥ ambang) |
| `POSTED` | Sudah membentuk jurnal; tidak dapat diubah |

Pemetaan status SRS FR-FIN-004:

| SRS | Status kanonik |
| :--- | :--- |
| `DRAFT` | `DRAFT` |
| `PENDING_VERIFICATION` | `SUBMITTED` |
| `REVISION_REQUIRED` | Tidak menjadi status; tindakan `RETURNED` mengembalikan ke `DRAFT` |
| `REJECTED` | Tidak menjadi status; tindakan `REJECTED` mengembalikan ke `DRAFT` |
| `APPROVED` | `VERIFIED` + `APPROVED` (approval kedua bila perlu) |

Aturan transisi:

| Dari | Aksi | Ke | Permission | Syarat |
| :--- | :--- | :--- | :--- | :--- |
| `DRAFT` | Submit | `SUBMITTED` | `finance.create` | Periode terbuka, akun dan kategori aktif |
| `SUBMITTED` | Verify | `VERIFIED` | `finance.verify` | Pelaku ≠ pembuat |
| `SUBMITTED` | Return / Reject | `DRAFT` | `finance.verify` | Alasan 10–300 karakter |
| `VERIFIED` | Approve | `APPROVED` | `finance.approve` | Nominal ≥ Rp 5.000.000; pelaku ≠ pembuat dan ≠ pemverifikasi |
| `VERIFIED` | Reject | `DRAFT` | `finance.approve` | Alasan wajib |
| `VERIFIED` | Post | `POSTED` | `finance.post` | Nominal < Rp 5.000.000 |
| `APPROVED` | Post | `POSTED` | `finance.post` | Nominal ≥ Rp 5.000.000 |
| `POSTED` | — | terminal | — | Koreksi lewat reversal/adjustment |

Transaksi berstatus `POSTED` tidak pernah kembali ke status sebelumnya.

## 4. Functional requirements

### FR-FIN-001 — Financial Account

**Aktor:** bendahara_umum · **Permission:** `finance.coa.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/finance/accounts`.
2. Sistem menampilkan daftar akun kas: kode, nama, tipe, komisi, saldo berjalan, status.
3. Pelaku menambah akun: kode, nama, komisi (opsional), tipe `CASH`/`BANK`, COA kas, data bank, status.
4. Sistem memvalidasi dan menyimpan; saldo awal 0.
5. Sistem mencatat `FINANCE_ACCOUNT_CREATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode akun duplikat | HTTP 409 `FIN_ACCOUNT_CODE_DUPLICATE` |
| Kode diubah setelah ada transaksi | HTTP 422 `FIN_ACCOUNT_CODE_IMMUTABLE` |
| Komisi nonaktif | HTTP 422 `FIN_MINISTRY_INACTIVE` |
| COA bukan akun aset postable | HTTP 422 `FIN_COA_NOT_POSTABLE` |
| Tipe `BANK` tanpa nama bank atau nomor rekening | HTTP 422 `FIN_BANK_DETAIL_REQUIRED` |
| Menonaktifkan akun bersaldo ≠ 0 | HTTP 409 `FIN_ACCOUNT_HAS_BALANCE` |
| Menonaktifkan akun dengan transaksi belum posted | HTTP 409 `FIN_ACCOUNT_HAS_PENDING` |
| Menghapus akun | Tidak tersedia |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 3–20, `^[A-Z0-9-]{3,20}$`, unik | `Kode akun 3–20 karakter huruf kapital, angka, atau tanda hubung.` / `Kode akun sudah dipakai.` |
| `name` | string | ya | 2–100 | `Nama akun wajib diisi.` |
| `ministryId` | uuid | tidak | komisi aktif bila diisi | `Komisi tidak aktif.` |
| `coaAccountId` | uuid | ya | COA aset postable | `Akun COA tidak valid.` |
| `type` | enum | ya | `CASH`, `BANK` | `Tipe akun wajib dipilih.` |
| `bankName` | string | kondisional | wajib bila `BANK`, maks 100 | `Nama bank wajib diisi untuk akun bank.` |
| `bankAccountNumber` | string | kondisional | wajib bila `BANK`, 6–30 digit | `Nomor rekening wajib diisi.` |
| `isActive` | boolean | tidak | default true | — |

**Aturan bisnis:** saldo tidak disimpan sebagai kolom yang dapat diedit; saldo dihitung dari jurnal posted. Akun tanpa komisi adalah kas gereja (umum). Satu komisi boleh punya lebih dari satu akun (kas dan bank).

**Audit event:** `FINANCE_ACCOUNT_CREATED`, `FINANCE_ACCOUNT_UPDATED`, `FINANCE_ACCOUNT_DEACTIVATED`.

**Acceptance criteria:**

- Given komisi aktif, When akun kas komisi dibuat dengan COA aset, Then akun aktif dengan saldo 0.
- Given akun punya transaksi posted, When dinonaktifkan, Then 409.
- Given tipe BANK tanpa nomor rekening, Then 422.
- Given akun tanpa komisi, When transaksi dibuat, Then dianggap kas gereja.

---

### FR-FIN-002 — Transaction

**Aktor:** bendahara_umum, bendahara_komisi · **Permission:** `finance.create` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/finance/transactions` dan memilih "Tambah Transaksi".
2. Pelaku memilih jenis (`INCOME`/`EXPENSE`), akun kas, kategori, tanggal, nominal, deskripsi, dan referensi.
3. Sistem memvalidasi scope, periode, akun, kategori, dan nominal.
4. Sistem membuat nomor transaksi `TRX-{YYYY}-{seq:6}` dan menyimpan `DRAFT`.
5. Sistem mencatat `FINANCE_TRANSACTION_CREATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Akun di luar scope BK | HTTP 403 `FIN_SCOPE_DENIED` |
| Akun/kategori nonaktif | HTTP 422 `FIN_ACCOUNT_INACTIVE` / `FIN_CATEGORY_INACTIVE` |
| Tipe kategori tidak sesuai jenis transaksi | HTTP 422 `FIN_CATEGORY_TYPE_MISMATCH` |
| Tanggal di masa depan | HTTP 422 `FIN_DATE_FUTURE` |
| Tanggal di periode tertutup | HTTP 409 `FIN_PERIOD_CLOSED` |
| Nominal ≤ 0 atau > 999.999.999.999 | HTTP 422 `FIN_AMOUNT_INVALID` |
| `externalReference` sudah dipakai pada akun yang sama | HTTP 409 `FIN_REFERENCE_DUPLICATE` |
| Mengubah transaksi bukan `DRAFT` | HTTP 409 `FIN_TRANSACTION_LOCKED` |
| Menghapus transaksi bukan `DRAFT` | HTTP 409 `FIN_TRANSACTION_LOCKED` |
| Menghapus transaksi `DRAFT` | Diizinkan secara soft delete; nomor tidak dipakai ulang |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `type` | enum | ya | `INCOME`, `EXPENSE` | `Jenis transaksi wajib dipilih.` |
| `accountId` | uuid | ya | akun aktif, dalam scope | `Akun kas wajib dipilih.` |
| `categoryId` | uuid | ya | kategori aktif, tipe sesuai | `Kategori wajib dipilih.` |
| `transactionDate` | date | ya | 2000-01-01 s.d. hari ini; periode tidak `CLOSED` | `Tanggal transaksi tidak valid.` / `Periode sudah ditutup.` |
| `amount` | integer | ya | 1–999.999.999.999 IDR | `Nominal harus lebih dari 0.` |
| `description` | string | ya | 5–500 | `Deskripsi wajib diisi (5–500 karakter).` |
| `externalReference` | string | tidak | maks 100, unik per akun | `Nomor referensi sudah dipakai pada akun ini.` |
| `notes` | string | tidak | maks 500 | `Catatan maksimal 500 karakter.` |

**Aturan bisnis:** nominal dalam rupiah bulat. Kategori menentukan akun COA pendapatan/beban untuk jurnal. `externalReference` dipakai mencegah duplikasi import. Nomor transaksi tidak dapat diubah dan tidak dipakai ulang.

**Audit event:** `FINANCE_TRANSACTION_CREATED`, `FINANCE_TRANSACTION_UPDATED`, `FINANCE_TRANSACTION_DELETED`.

**Acceptance criteria:**

- Given akun dan kategori valid, When transaksi dibuat, Then `DRAFT` dengan nomor unik.
- Given BK memilih akun komisi lain, Then 403.
- Given periode tertutup, Then 409.
- Given transaksi `SUBMITTED`, When diubah, Then 409.
- Given dua transaksi dengan referensi sama pada akun sama, Then 409.

---

### FR-FIN-003 — Verification and Approval

**Aktor:** admin_gereja, bendahara_umum, ketua_majelis · **Permission:** `finance.verify`, `finance.approve` · **Priority:** Must

**Alur utama:**

1. Pembuat mengajukan transaksi: `DRAFT → SUBMITTED`.
2. Verifikator memeriksa kelengkapan dan kebenaran; bila setuju, `SUBMITTED → VERIFIED`.
3. Bila nominal < Rp 5.000.000, transaksi siap diposting.
4. Bila nominal ≥ Rp 5.000.000, ketua majelis menyetujui: `VERIFIED → APPROVED`.
5. Setiap aksi menyimpan aktor, waktu, catatan, dan status lama/baru.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Pembuat mencoba verifikasi | HTTP 403 `FIN_SELF_VERIFICATION` |
| Approver sama dengan pembuat atau pemverifikasi | HTTP 403 `FIN_SELF_APPROVAL` |
| Approval untuk nominal < ambang | HTTP 422 `FIN_APPROVAL_NOT_REQUIRED` |
| Posting transaksi ≥ ambang yang belum `APPROVED` | HTTP 409 `FIN_APPROVAL_REQUIRED` |
| Verifikasi transaksi yang bukan `SUBMITTED` | HTTP 409 `FIN_INVALID_TRANSITION` |
| Return/reject tanpa alasan | HTTP 422 `FIN_REVIEW_REASON_REQUIRED` |
| Approver bukan `ketua_majelis` untuk transaksi ≥ ambang | HTTP 403 `FIN_APPROVER_NOT_AUTHORIZED` |
| Transaksi ≥ ambang dibuat saat ketua majelis tidak aktif | Tetap dapat diajukan; approval tertahan sampai approver tersedia |

**Aturan bisnis:** ADR-015. Ambang `FINANCE_APPROVAL_THRESHOLD = 5.000.000` (bruto). Bila BU membuat transaksi, verifikator adalah admin_gereja. Bila BK membuat, verifikator default adalah BU; admin_gereja dapat menggantikan selama bukan pembuat. Satu orang tidak boleh menempati dua peran dalam rantai yang sama (`creator`, `verifier`, `approver`).

**Audit event:** `FINANCE_TRANSACTION_SUBMITTED`, `FINANCE_TRANSACTION_VERIFIED`, `FINANCE_TRANSACTION_RETURNED`, `FINANCE_TRANSACTION_REJECTED`, `FINANCE_TRANSACTION_APPROVED`.

**Acceptance criteria:**

- Given BU membuat transaksi, When BU mencoba verifikasi, Then 403.
- Given transaksi Rp 4.999.999, When diverifikasi, Then langsung dapat diposting tanpa approval.
- Given transaksi Rp 5.000.000, When diposting sebelum approval, Then 409.
- Given approval oleh admin_gereja untuk transaksi ≥ ambang, Then 403.
- Given alasan return kosong, Then 422.

---

### FR-FIN-004 — Approved Transaction Integrity and Correction

**Aktor:** bendahara_umum · **Permission:** `finance.create` · **Priority:** Must

**Alur utama (reversal):**

1. Pelaku membuka transaksi `POSTED` dan memilih "Reversal".
2. Sistem membuat transaksi koreksi bertipe `REVERSAL` dengan nominal sama, referensi ke transaksi asli, dan deskripsi wajib.
3. Koreksi mengikuti workflow normal (submit, verifikasi, approval bila perlu, posting).
4. Saat diposting, jurnal reversal membalik debit/kredit jurnal asli.
5. Sistem mencatat `FINANCE_REVERSAL_POSTED`.

**Alur utama (adjustment):**

1. Pelaku membuat transaksi `ADJUSTMENT` yang mereferensikan transaksi asli.
2. Nominal boleh berbeda; kategori dan akun dipilih pelaku.
3. Workflow dan posting sama seperti transaksi normal.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Reversal untuk transaksi belum `POSTED` | HTTP 409 `FIN_REVERSAL_NOT_ALLOWED` |
| Reversal kedua untuk transaksi yang sama | HTTP 409 `FIN_REVERSAL_EXISTS` |
| Reversal dengan nominal berbeda dari asli | HTTP 422 `FIN_REVERSAL_AMOUNT_MISMATCH` |
| Mengubah transaksi `POSTED` | HTTP 409 `FIN_TRANSACTION_LOCKED` |
| Mengubah jurnal `POSTED` | HTTP 409 `FIN_JOURNAL_LOCKED` |
| Adjustment tanpa referensi transaksi asli | HTTP 422 `FIN_CORRECTION_REFERENCE_REQUIRED` |
| Koreksi bertanggal di periode tertutup | HTTP 409 `FIN_PERIOD_CLOSED` |

**Aturan bisnis:** BR-017, BR-018. Transaksi asli tidak pernah diubah atau dihapus. Reversal hanya satu kali; adjustment boleh lebih dari satu. Laporan menghitung transaksi asli dan koreksi secara neto pada periode koreksi.

**Audit event:** `FINANCE_REVERSAL_CREATED`, `FINANCE_ADJUSTMENT_CREATED`, `FINANCE_REVERSAL_POSTED`.

**Acceptance criteria:**

- Given transaksi posted Rp 1.000.000, When reversal diposting, Then saldo kembali dan laporan neto 0.
- Given reversal kedua, Then 409.
- Given adjustment Rp 250.000, Then laporan berubah sesuai nominal adjustment.
- Given transaksi posted diedit langsung, Then 409.

---

### FR-FIN-005 — Transaction Category

**Aktor:** bendahara_umum · **Permission:** `finance.coa.manage` · **Priority:** Must

**Alur utama:** pelaku mengelola kategori transaksi: kode, nama, jenis `INCOME`/`EXPENSE`, COA pendapatan/beban, status, urutan.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode duplikat | HTTP 409 `FIN_CATEGORY_CODE_DUPLICATE` |
| COA bukan pendapatan/beban postable | HTTP 422 `FIN_COA_TYPE_MISMATCH` |
| Jenis diubah setelah dipakai transaksi posted | HTTP 422 `FIN_CATEGORY_TYPE_IMMUTABLE` |
| Menonaktifkan kategori yang dipakai transaksi `DRAFT` | HTTP 409 `FIN_CATEGORY_IN_USE` |
| Menghapus kategori | Tidak tersedia |

**Validasi:** kode 2–30 `^[A-Z][A-Z0-9_]{1,29}$`; nama 2–100; `coaAccountId` wajib; urutan 0–999.

**Aturan:** kategori tidak menentukan akun kas; hanya menentukan akun pendapatan/beban pada jurnal. Satu COA boleh dipakai beberapa kategori.

**Audit event:** `FINANCE_CATEGORY_CREATED`, `FINANCE_CATEGORY_UPDATED`, `FINANCE_CATEGORY_DEACTIVATED`.

**Acceptance criteria:**

- Given kategori pendapatan dengan COA 4-1000, When transaksi pendapatan dibuat, Then jurnal mengkredit 4-1000.
- Given kategori beban dengan COA pendapatan, Then 422.
- Given kategori dipakai transaksi draft, When dinonaktifkan, Then 409.

---

### FR-FIN-006 — Chart of Accounts

**Aktor:** bendahara_umum · **Permission:** `finance.coa.manage` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/finance/coa`.
2. Sistem menampilkan pohon akun: kode, nama, tipe, saldo normal, status postable.
3. Pelaku menambah akun dengan kode, nama, tipe, induk, saldo normal, dan opsi postable.
4. Sistem memvalidasi hierarki dan menyimpan.
5. Sistem mencatat `FINANCE_COA_CREATED`.

**Tipe akun:** `ASSET`, `LIABILITY`, `EQUITY`, `REVENUE`, `EXPENSE`.
**Saldo normal:** `DEBIT` untuk aset/beban, `CREDIT` untuk liabilitas/ekuitas/pendapatan.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode duplikat | HTTP 409 `FIN_COA_CODE_DUPLICATE` |
| Induk berbeda tipe | HTTP 422 `FIN_COA_PARENT_TYPE_MISMATCH` |
| Siklus hierarki | HTTP 422 `FIN_COA_CYCLE` |
| Mengubah tipe/saldo normal akun yang sudah dipakai jurnal | HTTP 422 `FIN_COA_IMMUTABLE` |
| Menonaktifkan akun dengan jurnal posted | HTTP 409 `FIN_COA_IN_USE` |
| Menonaktifkan akun dengan anak aktif | HTTP 409 `FIN_COA_HAS_CHILDREN` |
| Posting ke akun non-postable | HTTP 422 `FIN_COA_NOT_POSTABLE` |
| Menghapus akun | Tidak tersedia |

**Validasi:** kode 3–20 unik; nama 2–100; induk opsional; `isPostable` default true untuk akun baru tanpa anak; akun dengan anak otomatis non-postable.

**Aturan bisnis:** struktur COA dapat dikonfigurasi tetapi tipe dan saldo normal tidak dapat diubah setelah dipakai. Seed minimal: `1-1000 Kas`, `1-2000 Bank`, `3-1000 Saldo Awal`, `4-1000 Pendapatan Persembahan`, `4-2000 Pendapatan Donasi`, `5-1000 Beban Operasional`, `5-2000 Beban Pelayanan`.

**Audit event:** `FINANCE_COA_CREATED`, `FINANCE_COA_UPDATED`, `FINANCE_COA_DEACTIVATED`.

**Acceptance criteria:**

- Given akun induk aset, When membuat anak aset, Then hierarki tersimpan.
- Given induk pendapatan, When membuat anak bertipe beban, Then 422.
- Given akun dipakai jurnal, When mengubah tipe, Then 422.
- Given akun non-postable, When posting, Then 422.

---

### FR-FIN-007 — Financial Journals

**Aktor:** sistem, bendahara_umum (baca) · **Permission:** `finance.read` · **Priority:** Must

**Alur utama:**

1. Posting transaksi membuat satu jurnal dengan dua baris: debit dan kredit.
2. Jurnal menyimpan nomor `JRN-{YYYY}-{seq:6}`, tanggal, sumber, deskripsi, aktor posting.
3. Total debit harus sama dengan total kredit.
4. Jurnal posted tidak dapat diubah atau dihapus.

**Aturan jurnal per sumber:**

| Sumber | Debit | Kredit |
| :--- | :--- | :--- |
| Transaksi `INCOME` | COA kas akun | COA kategori pendapatan |
| Transaksi `EXPENSE` | COA kategori beban | COA kas akun |
| Transfer | COA kas tujuan | COA kas sumber |
| Saldo awal | COA kas akun | COA `3-1000` Saldo Awal |
| Reversal | kebalikan jurnal asli | kebalikan jurnal asli |
| Adjustment | sesuai kategori dan akun | sesuai kategori dan akun |

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Jurnal tidak seimbang | Transaksi posting gagal, HTTP 500 `FIN_JOURNAL_UNBALANCED`; tidak ada data tersimpan |
| Edit/hapus jurnal | HTTP 409 `FIN_JOURNAL_LOCKED` |
| Jurnal dengan akun non-postable | HTTP 422 `FIN_COA_NOT_POSTABLE` |
| Nominal baris ≤ 0 pada kedua sisi | HTTP 422 `FIN_JOURNAL_LINE_INVALID` |

**Validasi baris jurnal:** tepat satu sisi debit atau kredit > 0; nominal bulat > 0; COA aktif dan postable; total debit = total kredit.

**Aturan bisnis:** jurnal adalah catatan akuntansi final. Tidak ada endpoint create jurnal manual. Jurnal hanya dibuat oleh service posting.

**Audit event:** `FINANCE_JOURNAL_POSTED` (dengan `journalId` dan `sourceType`).

**Acceptance criteria:**

- Given transaksi pendapatan Rp 100.000, When diposting, Then jurnal debit kas 100.000 dan kredit pendapatan 100.000.
- Given jurnal posted, When edit, Then 409.
- Given total debit ≠ kredit, Then posting gagal dan status transaksi tetap.
- Given reversal, Then jurnal baru membalik sisi debit/kredit.

---

### FR-FIN-008 — Financial Posting

**Aktor:** bendahara_umum · **Permission:** `finance.post` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka transaksi `VERIFIED` (< ambang) atau `APPROVED` (≥ ambang).
2. Pelaku memilih "Posting".
3. Sistem memvalidasi status, periode, akun, COA, dan saldo.
4. Sistem membuat jurnal seimbang dan mengubah status menjadi `POSTED` dalam satu transaksi database.
5. Sistem mencatat `FINANCE_TRANSACTION_POSTED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Status belum memenuhi syarat posting | HTTP 409 `FIN_INVALID_TRANSITION` |
| Periode transaksi `CLOSED` | HTTP 409 `FIN_PERIOD_CLOSED` |
| Akun nonaktif | HTTP 422 `FIN_ACCOUNT_INACTIVE` |
| Posting ganda | HTTP 409 `FIN_ALREADY_POSTED` |
| Saldo kas menjadi negatif | HTTP 409 `FIN_INSUFFICIENT_BALANCE` |
| Jurnal gagal seimbang | Rollback penuh |
| Posting paralel | Satu berhasil, satu 409 `FIN_ALREADY_POSTED` |

**Aturan bisnis:** saldo kas tidak boleh negatif. Posting idempoten per transaksi (`unique journal source_type + source_id`). Posting tidak mengubah nominal atau tanggal. Poster tidak harus berbeda dari verifikator, tetapi tetap tercatat.

**Audit event:** `FINANCE_TRANSACTION_POSTED`.

**Acceptance criteria:**

- Given transaksi verified < ambang, When diposting, Then `POSTED` + jurnal.
- Given posting ganda, Then 409.
- Given pengeluaran melebihi saldo, Then 409 dan tidak ada jurnal.
- Given periode ditutup setelah verifikasi, Then posting ditolak.
- Given posting gagal, Then status dan jurnal tidak berubah.

---

### FR-FIN-009 — Inter-Account Transfer

**Aktor:** bendahara_umum · **Permission:** `finance.transfer` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/finance/transfers` dan memilih "Transfer".
2. Pelaku memilih akun sumber, akun tujuan, tanggal, nominal, deskripsi.
3. Sistem menyimpan `DRAFT` dengan status alur yang sama seperti transaksi.
4. Transfer wajib diverifikasi dan disetujui approver lain yang bukan pembuat.
5. Setelah posting, jurnal debit kas tujuan dan kredit kas sumber dibuat.
6. Transfer tidak dihitung sebagai pendapatan atau beban.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Akun sumber = tujuan | HTTP 422 `FIN_TRANSFER_SAME_ACCOUNT` |
| Akun nonaktif | HTTP 422 `FIN_ACCOUNT_INACTIVE` |
| Saldo sumber tidak cukup | HTTP 409 `FIN_INSUFFICIENT_BALANCE` |
| Transfer tanpa approval | HTTP 409 `FIN_APPROVAL_REQUIRED` |
| Nominal ≤ 0 | HTTP 422 `FIN_AMOUNT_INVALID` |
| Periode tertutup | HTTP 409 `FIN_PERIOD_CLOSED` |
| Mengubah transfer `POSTED` | HTTP 409 `FIN_TRANSFER_LOCKED` |

**Validasi:** `fromAccountId` ≠ `toAccountId`; keduanya aktif; nominal 1–999.999.999.999; tanggal tidak di masa depan; deskripsi 5–500.

**Aturan bisnis:** BR-019. Transfer selalu melalui `VERIFIED → APPROVED → POSTED`, tanpa memandang nominal. Karena hanya `bendahara_umum` yang dapat membuat transfer, verifikasi dilakukan `admin_gereja`; approver adalah `ketua_majelis` dan tidak boleh pembuat atau pemverifikasi. Bila verifikasi dilakukan pejabat lain, `admin_gereja` dapat menjadi approver selama bukan pembuat dan bukan pemverifikasi.

**Audit event:** `FINANCE_TRANSFER_CREATED`, `FINANCE_TRANSFER_VERIFIED`, `FINANCE_TRANSFER_APPROVED`, `FINANCE_TRANSFER_POSTED`.

**Acceptance criteria:**

- Given dua akun berbeda dan saldo cukup, When transfer diposting, Then saldo sumber berkurang dan tujuan bertambah.
- Given laporan pendapatan, Then transfer tidak muncul sebagai pendapatan atau beban.
- Given transfer tanpa approval, Then 409.
- Given akun sama, Then 422.

---

### FR-FIN-010 — Financial Import

**Aktor:** bendahara_umum, bendahara_komisi · **Permission:** `finance.import` · **Priority:** Should

**Alur utama:**

1. Pelaku mengunduh template CSV/XLSX.
2. Pelaku mengunggah berkas maksimal 5 MB dan 1.000 baris.
3. Sistem memvalidasi header, tipe berkas, dan setiap baris.
4. Sistem menampilkan preview: baris valid, baris error beserta alasan, total nominal.
5. Pelaku mengonfirmasi; sistem membuat transaksi `DRAFT` untuk seluruh baris.
6. Sistem mencatat `FINANCE_IMPORT_COMMITTED` dengan jumlah baris.

**Kolom template:** `transaction_date`, `account_code`, `category_code`, `type`, `amount`, `description`, `external_reference`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Tipe berkas tidak didukung | HTTP 422 `FIN_IMPORT_TYPE_NOT_ALLOWED` |
| Ukuran > 5 MB | HTTP 422 `FIN_IMPORT_TOO_LARGE` |
| Baris > 1.000 | HTTP 422 `FIN_IMPORT_TOO_MANY_ROWS` |
| Header tidak sesuai template | HTTP 422 `FIN_IMPORT_HEADER_INVALID` |
| Ada baris error saat commit | HTTP 422 `FIN_IMPORT_HAS_ERRORS` dengan daftar baris |
| Akun di luar scope BK | Baris ditandai error `FIN_SCOPE_DENIED` |
| `external_reference` duplikat | Baris error `FIN_REFERENCE_DUPLICATE` |
| Tanggal di periode tertutup | Baris error `FIN_PERIOD_CLOSED` |
| Preview kedaluwarsa (> 30 menit) | HTTP 409 `FIN_IMPORT_PREVIEW_EXPIRED` |
| Commit dua kali | 409 `FIN_IMPORT_ALREADY_COMMITTED` |
| Import mencoba membuat approved/posted | Tidak mungkin; semua hasil `DRAFT` |

**Aturan bisnis:** import tidak melewati workflow. Tidak ada perubahan pada transaksi approved/posted. Commit bersifat all-or-nothing: seluruh baris valid dibuat, atau tidak ada. Baris dengan peringatan (bukan error) tetap dibuat dan ditandai di respons.

**Audit event:** `FINANCE_IMPORT_PREVIEWED`, `FINANCE_IMPORT_COMMITTED`, `FINANCE_IMPORT_FAILED`.

**Acceptance criteria:**

- Given 10 baris valid, When commit, Then 10 transaksi `DRAFT` dibuat.
- Given 1 baris error, When commit, Then 422 dan tidak ada transaksi dibuat.
- Given referensi duplikat, Then baris error tanpa menghentikan preview.
- Given commit ulang, Then 409.
- Given BK mengimpor akun komisi lain, Then baris error.

---

### FR-FIN-011 — Financial Reports

**Aktor:** admin_gereja, ketua_majelis, bendahara_umum, bendahara_komisi · **Permission:** `finance.report.read`; export juga `reporting.export` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/finance/reports`.
2. Pelaku memilih jenis laporan: ringkasan, per akun, per kategori, konsolidasi, atau saldo.
3. Pelaku memilih rentang tanggal, akun, komisi, dan kategori.
4. Sistem menghitung dari jurnal `POSTED` saja.
5. Pelaku dapat mengekspor CSV/XLSX.

**Definisi laporan:**

| Laporan | Isi | Catatan |
| :--- | :--- | :--- |
| Ringkasan | total pendapatan, beban, neto, jumlah transaksi | Transfer dan saldo awal tidak dihitung |
| Per akun | saldo awal, mutasi debit/kredit, saldo akhir per akun kas | Saldo akhir dari jurnal posted |
| Per kategori | total per kategori pendapatan/beban | Hanya transaksi normal, reversal/adjustment neto |
| Konsolidasi | gabungan kas gereja dan seluruh komisi | Transfer antarkas dieliminasi (BR-019) |
| Saldo | saldo berjalan seluruh akun | Bisa per komisi untuk BK |

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Rentang > 5 tahun | HTTP 422 `FIN_REPORT_RANGE_TOO_LONG` |
| Tanggal akhir < mulai | HTTP 422 `VALIDATION_ERROR` |
| BK memilih komisi lain | HTTP 403 `FIN_SCOPE_DENIED` |
| Export tanpa `reporting.export` | HTTP 403 |
| Data kosong | Tampilkan state kosong; export tetap header |
| Export > 50.000 baris | HTTP 422 `FIN_EXPORT_TOO_LARGE` |

**Aturan bisnis:** BR-020. Laporan keuangan hanya memakai transaksi `POSTED` (yang berarti sudah `APPROVED`). Transaksi `VERIFIED`/`APPROVED` yang belum posted tidak dihitung, tetapi jumlahnya ditampilkan sebagai "menunggu posting". Transfer tidak masuk pendapatan/beban konsolidasi. Saldo awal masuk saldo akun, bukan pendapatan. Koreksi dihitung pada tanggal koreksi.

**Audit event:** `FINANCE_REPORT_EXPORTED`.

**Acceptance criteria:**

- Given 3 transaksi posted, When laporan ringkasan, Then total sesuai.
- Given transfer posted Rp 1.000.000, Then pendapatan dan beban tidak berubah.
- Given transaksi verified belum posted, Then tidak dihitung.
- Given BK, Then hanya data komisinya.
- Given export, Then berkas sesuai filter.

---

### FR-FIN-012 — Opening Balance

**Aktor:** bendahara_umum · **Permission:** `finance.create`, `finance.verify`, `finance.post` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka "Saldo Awal" pada akun kas.
2. Pelaku memilih periode, mengisi nominal, dan catatan.
3. Sistem menyimpan `DRAFT`; satu saldo awal per akun per periode.
4. Verifikator memverifikasi; status `VERIFIED`.
5. Bendahara umum memposting; sistem membuat jurnal debit kas dan kredit COA `3-1000` Saldo Awal.
6. Status `POSTED`; saldo awal muncul di laporan.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Saldo awal ganda untuk akun dan periode | HTTP 409 `FIN_OPENING_BALANCE_EXISTS` |
| Periode tertutup | HTTP 409 `FIN_PERIOD_CLOSED` |
| Sudah ada jurnal posted pada akun sebelum periode | HTTP 409 `FIN_OPENING_BALANCE_LOCKED` |
| Nominal negatif | HTTP 422 `FIN_AMOUNT_INVALID` |
| Verifikator = pembuat | HTTP 403 `FIN_SELF_VERIFICATION` |
| Mengubah saldo awal posted | HTTP 409 `FIN_OPENING_BALANCE_LOCKED` |
| Posting sebelum verified | HTTP 409 `FIN_INVALID_TRANSITION` |

**Validasi:** `accountId` aktif; `periodId` periode `OPEN`/`REOPENED`; `amount` 1–999.999.999.999; `notes` maks 500.

**Aturan bisnis:** saldo awal hanya untuk akun yang belum memiliki jurnal posted pada periode tersebut. Saldo awal tidak dihitung sebagai pendapatan.

**Audit event:** `FINANCE_OPENING_BALANCE_CREATED`, `FINANCE_OPENING_BALANCE_VERIFIED`, `FINANCE_OPENING_BALANCE_POSTED`.

**Acceptance criteria:**

- Given akun baru, When saldo awal Rp 2.000.000 diposting, Then saldo akun 2.000.000 dan ekuitas bertambah.
- Given saldo awal ganda, Then 409.
- Given jurnal posted sudah ada, Then 409.
- Given posting sebelum verifikasi, Then 409.

---

### FR-FIN-013 — Period Closing

**Aktor:** bendahara_umum (tutup), super_admin (buka ulang) · **Permission:** `finance.close`, `finance.reopen` · **Priority:** Must

**Alur utama (tutup):**

1. Pelaku membuka `/cms/finance/periods`.
2. Pelaku memilih bulan yang akan ditutup dan memeriksa ringkasan: jumlah transaksi posted, pending, saldo akhir.
3. Pelaku mengonfirmasi penutupan.
4. Sistem memvalidasi tidak ada transaksi/transfer/saldo awal non-`POSTED` pada periode itu.
5. Status periode menjadi `CLOSED`; tanggal tutup dan aktor tersimpan.
6. Sistem mencatat `FINANCE_PERIOD_CLOSED`.

**Alur utama (buka ulang):**

1. `super_admin` membuka periode `CLOSED`.
2. Mengisi alasan minimal 20 karakter.
3. Status menjadi `REOPENED`; transaksi baru bertanggal periode itu diizinkan sementara.
4. Setelah koreksi, periode harus ditutup kembali menjadi `CLOSED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Menutup periode yang masih punya transaksi `DRAFT`/`SUBMITTED`/`VERIFIED`/`APPROVED` | HTTP 409 `FIN_PERIOD_HAS_PENDING` |
| Menutup periode mendatang | HTTP 422 `FIN_PERIOD_FUTURE` |
| Menutup periode yang sudah `CLOSED` | HTTP 409 `FIN_PERIOD_ALREADY_CLOSED` |
| Buka ulang oleh selain super_admin | HTTP 403 `FIN_REOPEN_FORBIDDEN` |
| Alasan < 20 karakter | HTTP 422 `FIN_REOPEN_REASON_REQUIRED` |
| Membuka periode yang belum `CLOSED` | HTTP 409 `FIN_INVALID_TRANSITION` |
| Transaksi baru di periode `CLOSED` | HTTP 409 `FIN_PERIOD_CLOSED` |
| Backdating ke periode `CLOSED` | HTTP 409 `FIN_PERIOD_CLOSED` (validasi aplikasi + trigger) |
| Menghapus periode | Tidak tersedia |

**Aturan bisnis:** ADR-006. Penutupan tidak mengubah atau menghapus jurnal. Koreksi untuk periode tertutup dibuat di periode berjalan. Reopen tercatat dengan nilai status sebelum/sesudah. Laporan versi lama ditandai oleh domain `reporting`, bukan dihapus.

**Audit event:** `FINANCE_PERIOD_CLOSED`, `FINANCE_PERIOD_REOPENED`.

**Acceptance criteria:**

- Given semua transaksi periode posted, When ditutup, Then status `CLOSED`.
- Given ada transaksi draft, Then 409.
- Given reopen oleh BU, Then 403.
- Given reopen dengan alasan 25 karakter, Then `REOPENED`.
- Given periode `CLOSED`, When membuat transaksi bertanggal di dalamnya, Then 409.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `FIN_ACCOUNT_NOT_FOUND` | 404 | Akun kas tidak ditemukan. |
| `FIN_ACCOUNT_CODE_DUPLICATE` | 409 | Kode akun sudah dipakai. |
| `FIN_ACCOUNT_CODE_IMMUTABLE` | 422 | Kode akun tidak dapat diubah setelah ada transaksi. |
| `FIN_ACCOUNT_INACTIVE` | 422 | Akun kas tidak aktif. |
| `FIN_ACCOUNT_HAS_BALANCE` | 409 | Akun masih memiliki saldo. |
| `FIN_ACCOUNT_HAS_PENDING` | 409 | Akun masih memiliki transaksi belum posted. |
| `FIN_MINISTRY_INACTIVE` | 422 | Komisi tidak aktif. |
| `FIN_BANK_DETAIL_REQUIRED` | 422 | Data bank wajib diisi untuk akun bank. |
| `FIN_COA_NOT_FOUND` | 404 | Akun COA tidak ditemukan. |
| `FIN_COA_CODE_DUPLICATE` | 409 | Kode COA sudah dipakai. |
| `FIN_COA_PARENT_TYPE_MISMATCH` | 422 | Induk COA harus bertipe sama. |
| `FIN_COA_CYCLE` | 422 | Hierarki COA tidak boleh membentuk siklus. |
| `FIN_COA_IMMUTABLE` | 422 | Tipe akun tidak dapat diubah setelah dipakai. |
| `FIN_COA_IN_USE` | 409 | Akun COA sudah dipakai jurnal. |
| `FIN_COA_HAS_CHILDREN` | 409 | Akun COA masih memiliki anak aktif. |
| `FIN_COA_NOT_POSTABLE` | 422 | Akun COA tidak dapat dipakai posting. |
| `FIN_COA_TYPE_MISMATCH` | 422 | COA tidak sesuai jenis kategori. |
| `FIN_CATEGORY_NOT_FOUND` | 404 | Kategori transaksi tidak ditemukan. |
| `FIN_CATEGORY_CODE_DUPLICATE` | 409 | Kode kategori sudah dipakai. |
| `FIN_CATEGORY_INACTIVE` | 422 | Kategori transaksi tidak aktif. |
| `FIN_CATEGORY_TYPE_MISMATCH` | 422 | Jenis kategori tidak sesuai jenis transaksi. |
| `FIN_CATEGORY_TYPE_IMMUTABLE` | 422 | Jenis kategori tidak dapat diubah. |
| `FIN_CATEGORY_IN_USE` | 409 | Kategori masih dipakai transaksi draft. |
| `FIN_TRANSACTION_NOT_FOUND` | 404 | Transaksi tidak ditemukan. |
| `FIN_TRANSACTION_LOCKED` | 409 | Transaksi tidak dapat diubah pada status ini. |
| `FIN_INVALID_TRANSITION` | 409 | Perubahan status tidak diizinkan. |
| `FIN_DATE_FUTURE` | 422 | Tanggal transaksi tidak boleh melewati hari ini. |
| `FIN_AMOUNT_INVALID` | 422 | Nominal harus lebih dari 0. |
| `FIN_REFERENCE_DUPLICATE` | 409 | Nomor referensi sudah dipakai pada akun ini. |
| `FIN_SCOPE_DENIED` | 403 | Anda tidak memiliki akses ke akun komisi ini. |
| `FIN_SELF_VERIFICATION` | 403 | Pembuat transaksi tidak dapat memverifikasi sendiri. |
| `FIN_SELF_APPROVAL` | 403 | Approver harus berbeda dari pembuat dan pemverifikasi. |
| `FIN_APPROVER_NOT_AUTHORIZED` | 403 | Approval transaksi ini harus dilakukan ketua majelis. |
| `FIN_APPROVAL_NOT_REQUIRED` | 422 | Transaksi ini tidak memerlukan approval kedua. |
| `FIN_APPROVAL_REQUIRED` | 409 | Transaksi memerlukan approval sebelum posting. |
| `FIN_REVIEW_REASON_REQUIRED` | 422 | Alasan verifikasi wajib diisi. |
| `FIN_REVERSAL_NOT_ALLOWED` | 409 | Reversal hanya untuk transaksi posted. |
| `FIN_REVERSAL_EXISTS` | 409 | Reversal untuk transaksi ini sudah ada. |
| `FIN_REVERSAL_AMOUNT_MISMATCH` | 422 | Nominal reversal harus sama dengan transaksi asli. |
| `FIN_CORRECTION_REFERENCE_REQUIRED` | 422 | Koreksi wajib mereferensikan transaksi asli. |
| `FIN_JOURNAL_LOCKED` | 409 | Jurnal posted tidak dapat diubah. |
| `FIN_JOURNAL_UNBALANCED` | 500 | Jurnal tidak seimbang. |
| `FIN_JOURNAL_LINE_INVALID` | 422 | Baris jurnal tidak valid. |
| `FIN_ALREADY_POSTED` | 409 | Transaksi sudah diposting. |
| `FIN_INSUFFICIENT_BALANCE` | 409 | Saldo kas tidak mencukupi. |
| `FIN_TRANSFER_SAME_ACCOUNT` | 422 | Akun sumber dan tujuan tidak boleh sama. |
| `FIN_TRANSFER_LOCKED` | 409 | Transfer tidak dapat diubah pada status ini. |
| `FIN_PERIOD_CLOSED` | 409 | Periode keuangan sudah ditutup. |
| `FIN_PERIOD_HAS_PENDING` | 409 | Periode masih memiliki transaksi yang belum posted. |
| `FIN_PERIOD_FUTURE` | 422 | Periode mendatang tidak dapat ditutup. |
| `FIN_PERIOD_ALREADY_CLOSED` | 409 | Periode sudah ditutup. |
| `FIN_REOPEN_FORBIDDEN` | 403 | Hanya super admin yang dapat membuka ulang periode. |
| `FIN_REOPEN_REASON_REQUIRED` | 422 | Alasan buka ulang minimal 20 karakter. |
| `FIN_OPENING_BALANCE_EXISTS` | 409 | Saldo awal untuk akun dan periode ini sudah ada. |
| `FIN_OPENING_BALANCE_LOCKED` | 409 | Saldo awal tidak dapat diubah. |
| `FIN_IMPORT_TYPE_NOT_ALLOWED` | 422 | Tipe berkas import tidak didukung. |
| `FIN_IMPORT_TOO_LARGE` | 422 | Ukuran berkas import maksimal 5 MB. |
| `FIN_IMPORT_TOO_MANY_ROWS` | 422 | Import maksimal 1.000 baris. |
| `FIN_IMPORT_HEADER_INVALID` | 422 | Header berkas tidak sesuai template. |
| `FIN_IMPORT_HAS_ERRORS` | 422 | Masih ada baris error pada import. |
| `FIN_IMPORT_PREVIEW_EXPIRED` | 409 | Preview import sudah kedaluwarsa. |
| `FIN_IMPORT_ALREADY_COMMITTED` | 409 | Import ini sudah dikonfirmasi. |
| `FIN_REPORT_RANGE_TOO_LONG` | 422 | Rentang laporan maksimal 5 tahun. |
| `FIN_EXPORT_TOO_LARGE` | 422 | Hasil export melebihi 50.000 baris. |
| `FIN_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-FIN-001 | FR-FIN-001 | `financial_accounts` | `GET/POST/PATCH /finance/financial-accounts` |
| FR-FIN-002 | FR-FIN-002 | `financial_transactions` | `GET/POST/PATCH /finance/transactions` |
| FR-FIN-003 | FR-FIN-003, FR-FIN-004 | `transaction_approvals` | `POST /finance/transactions/:id/submit`, `verify`, `approve` |
| FR-FIN-004 | FR-FIN-005 | `financial_transactions`, `journals` | `POST /finance/transactions/:id/reversal`, `adjustment` |
| FR-FIN-005 | FR-FIN-002 | `transaction_categories` | `GET/POST/PATCH /finance/transaction-categories` |
| FR-FIN-006 | FR-FIN-006 | `chart_of_accounts` | `GET/POST/PATCH /finance/chart-of-accounts` |
| FR-FIN-007 | FR-FIN-007 | `journals`, `journal_lines` | `GET /finance/journals` |
| FR-FIN-008 | FR-FIN-008 | `journals` | `POST /finance/transactions/:id/post` |
| FR-FIN-009 | FR-FIN-009 | `transfers` | `GET/POST /finance/transfers` |
| FR-FIN-010 | FR-FIN-010 | `financial_import_batches` | `POST /finance/imports`, `POST /finance/imports/:id/commit` |
| FR-FIN-011 | FR-FIN-011 | `journals`, `journal_lines` | `GET /finance/reports/*` |
| FR-FIN-012 | FR-FIN-012 | `opening_balances` | `POST /finance/opening-balances` |
| FR-FIN-013 | ADR-006 (ekstensi) | `financial_periods` | `POST /finance/periods/:id/close`, `reopen` |
