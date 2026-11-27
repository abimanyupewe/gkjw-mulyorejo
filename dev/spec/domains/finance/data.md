# Finance — Data

Skema data domain keuangan. Semua nominal dalam rupiah bulat (`BIGINT`), tanpa desimal. Waktu memakai `timestamptz` dengan zona aplikasi Asia/Jakarta.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/finance` · **Terakhir diperbarui:** 2026-11-27

## 1. Peta tabel

| Tabel | Fungsi | Sumber |
| :--- | :--- | :--- |
| `chart_of_accounts` | Pohon akun akuntansi | SRS FR-FIN-006 |
| `financial_accounts` | Akun kas/bank, opsional milik komisi | SRS FR-FIN-001 |
| `transaction_categories` | Kategori pendapatan/beban | SRS FR-FIN-002 |
| `financial_periods` | Periode bulanan dan status tutup buku | ADR-006 |
| `financial_transactions` | Transaksi pendapatan, beban, koreksi | SRS FR-FIN-002 |
| `transaction_approvals` | Riwayat verifikasi/approval transaksi dan transfer | ADR-015 |
| `journals` | Kepala jurnal double-entry | SRS FR-FIN-007 |
| `journal_lines` | Baris debit/kredit jurnal | SRS FR-FIN-007 |
| `transfers` | Transfer antarkas | SRS FR-FIN-009 |
| `opening_balances` | Saldo awal per akun per periode | SRS FR-FIN-012 |
| `financial_import_batches` | Batch import dan preview | SRS FR-FIN-010 |

Relasi utama:

```text
chart_of_accounts 1 ─── n financial_accounts (coa_account_id)
chart_of_accounts 1 ─── n transaction_categories (coa_account_id)
financial_accounts 1 ─── n financial_transactions
financial_accounts 1 ─── n transfers (from_account_id, to_account_id)
financial_accounts 1 ─── n opening_balances
financial_periods 1 ─── n financial_transactions (lewat transaction_date)
financial_periods 1 ─── n opening_balances
financial_transactions 1 ─── n transaction_approvals
financial_transactions 1 ─── 1 journals (source_type = TRANSACTION)
transfers 1 ─── 1 journals (source_type = TRANSFER)
opening_balances 1 ─── 1 journals (source_type = OPENING_BALANCE)
journals 1 ─── n journal_lines
financial_import_batches 1 ─── n financial_transactions (import_batch_id)
```

## 2. Enum

| Enum | Nilai | Dipakai |
| :--- | :--- | :--- |
| `coa_account_type` | `ASSET`, `LIABILITY`, `EQUITY`, `REVENUE`, `EXPENSE` | `chart_of_accounts.account_type` |
| `coa_normal_balance` | `DEBIT`, `CREDIT` | `chart_of_accounts.normal_balance` |
| `finance_account_type` | `CASH`, `BANK` | `financial_accounts.type` |
| `finance_category_type` | `INCOME`, `EXPENSE` | `transaction_categories.type` |
| `finance_transaction_type` | `INCOME`, `EXPENSE` | `financial_transactions.type` |
| `finance_transaction_kind` | `NORMAL`, `REVERSAL`, `ADJUSTMENT` | `financial_transactions.kind` |
| `finance_transaction_status` | `DRAFT`, `SUBMITTED`, `VERIFIED`, `APPROVED`, `POSTED` | `financial_transactions.status`, `transfers.status` |
| `finance_approval_subject` | `TRANSACTION`, `TRANSFER` | `transaction_approvals.subject_type` |
| `finance_approval_level` | `VERIFICATION`, `APPROVAL` | `transaction_approvals.level` |
| `finance_approval_action` | `VERIFIED`, `APPROVED`, `RETURNED`, `REJECTED` | `transaction_approvals.action` |
| `finance_journal_source` | `TRANSACTION`, `TRANSFER`, `OPENING_BALANCE`, `REVERSAL`, `ADJUSTMENT` | `journals.source_type` |
| `finance_period_status` | `OPEN`, `CLOSED`, `REOPENED` | `financial_periods.status` |
| `finance_opening_balance_status` | `DRAFT`, `VERIFIED`, `POSTED` | `opening_balances.status` |
| `finance_import_status` | `PREVIEWED`, `COMMITTED`, `EXPIRED`, `FAILED` | `financial_import_batches.status` |

Nilai enum disimpan sebagai teks di database (`TEXT` + `CHECK`), bukan tipe enum PostgreSQL, agar penambahan nilai tidak memerlukan migrasi tipe.

## 3. `chart_of_accounts`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `code` | text | no | — | unik, 3–20 |
| `name` | text | no | — | 2–100 |
| `account_type` | text | no | — | `coa_account_type` |
| `normal_balance` | text | no | — | `coa_normal_balance` |
| `parent_id` | uuid | yes | null | FK `chart_of_accounts.id` `ON DELETE RESTRICT` |
| `is_postable` | boolean | no | true | false bila punya anak aktif |
| `is_active` | boolean | no | true | |
| `is_system` | boolean | no | false | akun seed yang tidak boleh dihapus |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |
| `created_by` | uuid | yes | null | FK `users.id` |
| `updated_by` | uuid | yes | null | FK `users.id` |

Constraint dan index:

- `UNIQUE (code)`.
- `CHECK (length(code) BETWEEN 3 AND 20 AND code ~ '^[A-Z0-9-]+$')`.
- `CHECK (normal_balance = CASE WHEN account_type IN ('ASSET','EXPENSE') THEN 'DEBIT' ELSE 'CREDIT' END)`.
- `CHECK (parent_id <> id)`.
- Index `(parent_id)`, `(account_type)`, `(is_active)`.
- Siklus hierarki dicegah service dengan penelusuran induk; trigger `prevent_coa_cycle` sebagai lapis kedua.

Aturan perubahan:

- `account_type`, `normal_balance`, dan `code` tidak dapat diubah bila akun sudah dipakai `journal_lines` (trigger).
- `is_postable` tidak dapat true bila punya anak aktif.
- Akun `is_system` tidak dapat dinonaktifkan.

## 4. `financial_accounts`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `code` | text | no | — | unik, 3–20 |
| `name` | text | no | — | 2–100 |
| `ministry_id` | uuid | yes | null | FK `ministries.id`; null = kas gereja |
| `coa_account_id` | uuid | no | — | FK `chart_of_accounts.id`; wajib aset postable |
| `type` | text | no | — | `finance_account_type` |
| `bank_name` | text | yes | null | wajib bila `BANK` |
| `bank_account_number` | text | yes | null | wajib bila `BANK`, 6–30 digit |
| `is_active` | boolean | no | true | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |
| `created_by` | uuid | yes | null | FK `users.id` |
| `updated_by` | uuid | yes | null | FK `users.id` |

Constraint dan index:

- `UNIQUE (code)`.
- `UNIQUE (coa_account_id)` — satu akun COA kas dipakai satu akun kas.
- `CHECK (type IN ('CASH','BANK'))`.
- `CHECK (type <> 'BANK' OR (bank_name IS NOT NULL AND bank_account_number IS NOT NULL))`.
- `CHECK (bank_account_number IS NULL OR bank_account_number ~ '^[0-9]{6,30}$')`.
- Index `(ministry_id)`, `(is_active)`.

Setiap akun kas memakai akun COA aset leaf yang berbeda. Bila gereja memerlukan beberapa akun kas, buat subakun leaf baru di bawah `1-0000` (misalnya `1-1001`); satu akun COA tidak boleh dipakai dua akun kas.

Tidak ada kolom saldo. Saldo dihitung dari `journal_lines` lewat view `v_financial_account_balances`:

```sql
CREATE VIEW v_financial_account_balances AS
SELECT fa.id AS financial_account_id,
       COALESCE(SUM(jl.debit - jl.credit), 0)::bigint AS balance
FROM financial_accounts fa
LEFT JOIN journal_lines jl ON jl.coa_account_id = fa.coa_account_id
GROUP BY fa.id;
```

Catatan: saldo aset bertambah di debit dan berkurang di kredit. Akun COA yang dipakai harus akun kas/bank, bukan akun induk.

## 5. `transaction_categories`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `code` | text | no | — | unik, 2–30 |
| `name` | text | no | — | 2–100 |
| `type` | text | no | — | `finance_category_type` |
| `coa_account_id` | uuid | no | — | FK `chart_of_accounts.id` |
| `is_active` | boolean | no | true | |
| `sort_order` | integer | no | 0 | 0–999 |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |
| `created_by` | uuid | yes | null | FK `users.id` |
| `updated_by` | uuid | yes | null | FK `users.id` |

Constraint:

- `UNIQUE (code)`.
- `CHECK (code ~ '^[A-Z][A-Z0-9_]{1,29}$')`.
- `CHECK (type IN ('INCOME','EXPENSE'))`.
- `CHECK (sort_order BETWEEN 0 AND 999)`.
- `type` kategori harus cocok dengan `chart_of_accounts.account_type`: `INCOME` → `REVENUE`, `EXPENSE` → `EXPENSE`. Dicek service saat create/update dan trigger `validate_category_coa`.
- `type` tidak dapat diubah bila kategori sudah dipakai transaksi `POSTED`.

## 6. `financial_periods`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `period_year` | smallint | no | — | 2000–2100 |
| `period_month` | smallint | no | — | 1–12 |
| `status` | text | no | `OPEN` | `finance_period_status` |
| `closed_at` | timestamptz | yes | null | |
| `closed_by` | uuid | yes | null | FK `users.id` |
| `reopened_at` | timestamptz | yes | null | |
| `reopened_by` | uuid | yes | null | FK `users.id` |
| `reopen_reason` | text | yes | null | minimal 20 saat reopen |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (period_year, period_month)`.
- `CHECK (period_year BETWEEN 2000 AND 2100)`.
- `CHECK (period_month BETWEEN 1 AND 12)`.
- `CHECK (status IN ('OPEN','CLOSED','REOPENED'))`.
- `CHECK (status <> 'CLOSED' OR (closed_at IS NOT NULL AND closed_by IS NOT NULL))`.
- `CHECK (status <> 'REOPENED' OR (reopened_at IS NOT NULL AND reopened_by IS NOT NULL AND length(reopen_reason) >= 20))`.

Periode dibuat otomatis saat transaksi/transfer/saldo awal pertama pada bulan tersebut dibuat, dengan status `OPEN`. Penutupan mengubah `CLOSED`; reopen mengubah `REOPENED`; penutupan kembali mengubah `CLOSED` dan mempertahankan riwayat di audit log.

## 7. `financial_transactions`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `transaction_number` | text | no | — | unik, `TRX-{YYYY}-{seq:6}` |
| `type` | text | no | — | `finance_transaction_type` |
| `kind` | text | no | `NORMAL` | `finance_transaction_kind` |
| `account_id` | uuid | no | — | FK `financial_accounts.id` `ON DELETE RESTRICT` |
| `category_id` | uuid | no | — | FK `transaction_categories.id` `ON DELETE RESTRICT` |
| `transaction_date` | date | no | — | tanggal transaksi |
| `amount` | bigint | no | — | 1..999999999999 |
| `description` | text | no | — | 5–500 |
| `external_reference` | text | yes | null | maks 100 |
| `notes` | text | yes | null | maks 500 |
| `status` | text | no | `DRAFT` | `finance_transaction_status` |
| `correction_of_id` | uuid | yes | null | FK `financial_transactions.id` |
| `import_batch_id` | uuid | yes | null | FK `financial_import_batches.id` |
| `last_review_note` | text | yes | null | alasan return/reject terakhir |
| `submitted_at` | timestamptz | yes | null | |
| `verified_at` | timestamptz | yes | null | |
| `verified_by` | uuid | yes | null | FK `users.id` |
| `approved_at` | timestamptz | yes | null | |
| `approved_by` | uuid | yes | null | FK `users.id` |
| `posted_at` | timestamptz | yes | null | |
| `posted_by` | uuid | yes | null | FK `users.id` |
| `created_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |
| `deleted_at` | timestamptz | yes | null | soft delete untuk `DRAFT` |

Constraint dan index:

- `UNIQUE (transaction_number)`.
- `UNIQUE (account_id, external_reference) WHERE external_reference IS NOT NULL`.
- `UNIQUE (correction_of_id) WHERE kind = 'REVERSAL'`.
- `CHECK (amount BETWEEN 1 AND 999999999999)`.
- `CHECK (length(description) BETWEEN 5 AND 500)`.
- `CHECK (kind <> 'REVERSAL' OR correction_of_id IS NOT NULL)`.
- `CHECK (kind <> 'ADJUSTMENT' OR correction_of_id IS NOT NULL)`.
- `CHECK (kind = 'NORMAL' OR correction_of_id IS NOT NULL)`.
- `CHECK (status IN ('DRAFT','SUBMITTED','VERIFIED','APPROVED','POSTED'))`.
- `CHECK (status <> 'POSTED' OR (posted_at IS NOT NULL AND posted_by IS NOT NULL))`.
- `CHECK (status NOT IN ('VERIFIED','APPROVED','POSTED') OR verified_at IS NOT NULL)`.
- `CHECK (status <> 'APPROVED' OR (approved_at IS NOT NULL AND approved_by IS NOT NULL))`.
- `CHECK (correction_of_id IS NULL OR correction_of_id <> id)`.
- Index `(account_id, transaction_date DESC)`, `(status)`, `(category_id)`, `(transaction_date)`, `(import_batch_id)`.

Aturan integritas:

- Nomor dibuat saat insert memakai sequence global `financial_transaction_number_seq`; tahun diambil dari `created_at`; gap diperbolehkan dan nomor tidak dipakai ulang.
- `correction_of_id` hanya boleh menunjuk transaksi `POSTED`.
- Reversal harus memiliki nominal sama dengan transaksi asli (dicek service).
- `status` hanya berubah lewat service; trigger `guard_transaction_status` menolak perubahan dari `POSTED` dan menolak update kolom finansial saat status bukan `DRAFT`.
- Hapus hanya boleh saat `DRAFT`; dilakukan sebagai soft delete (`deleted_at`), nomor dan referensi tidak dipakai ulang. Daftar dan detail mengabaikan baris terhapus.

## 8. `transaction_approvals`

Menyimpan riwayat verifikasi dan approval untuk transaksi maupun transfer.

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `subject_type` | text | no | — | `TRANSACTION` / `TRANSFER` |
| `transaction_id` | uuid | yes | null | FK `financial_transactions.id` `ON DELETE RESTRICT` |
| `transfer_id` | uuid | yes | null | FK `transfers.id` `ON DELETE RESTRICT` |
| `level` | text | no | — | `VERIFICATION` / `APPROVAL` |
| `action` | text | no | — | `VERIFIED` / `APPROVED` / `RETURNED` / `REJECTED` |
| `actor_id` | uuid | no | — | FK `users.id` |
| `notes` | text | yes | null | 10–300 untuk return/reject |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK ((subject_type = 'TRANSACTION' AND transaction_id IS NOT NULL AND transfer_id IS NULL) OR (subject_type = 'TRANSFER' AND transfer_id IS NOT NULL AND transaction_id IS NULL))`.
- `CHECK (level IN ('VERIFICATION','APPROVAL'))`.
- `CHECK (action IN ('VERIFIED','APPROVED','RETURNED','REJECTED'))`.
- `CHECK (action NOT IN ('RETURNED','REJECTED') OR length(notes) >= 10)`.
- `CHECK (notes IS NULL OR length(notes) <= 300)`.
- Index `(transaction_id, created_at)`, `(transfer_id, created_at)`, `(actor_id)`.

Tidak ada unique constraint pada `(subject, level)` karena transaksi dapat dikembalikan lalu diverifikasi ulang. Aturan \"satu verifikasi dan satu approval aktif\" ditegakkan oleh status transaksi.

## 9. `journals`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `journal_number` | text | no | — | unik, `JRN-{YYYY}-{seq:6}` |
| `journal_date` | date | no | — | tanggal transaksi/sumber |
| `source_type` | text | no | — | `finance_journal_source` |
| `source_id` | uuid | no | — | id transaksi/transfer/saldo awal |
| `description` | text | no | — | 5–500 |
| `reversal_of_journal_id` | uuid | yes | null | FK `journals.id` |
| `posted_by` | uuid | no | — | FK `users.id` |
| `posted_at` | timestamptz | no | `now()` | |
| `created_at` | timestamptz | no | `now()` | |

Constraint dan index:

- `UNIQUE (journal_number)`.
- `UNIQUE (source_type, source_id)` — mencegah posting ganda.
- `UNIQUE (reversal_of_journal_id) WHERE reversal_of_journal_id IS NOT NULL` — satu reversal per jurnal.
- `CHECK (source_type IN ('TRANSACTION','TRANSFER','OPENING_BALANCE','REVERSAL','ADJUSTMENT'))`.
- Index `(journal_date)`, `(source_type, source_id)`.

Jurnal tidak memiliki endpoint update/delete. Trigger `immutable_journal` menolak `UPDATE` dan `DELETE`.

## 10. `journal_lines`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `journal_id` | uuid | no | — | FK `journals.id` `ON DELETE RESTRICT` |
| `line_no` | smallint | no | — | 1..n |
| `coa_account_id` | uuid | no | — | FK `chart_of_accounts.id` `ON DELETE RESTRICT` |
| `debit` | bigint | no | 0 | ≥ 0 |
| `credit` | bigint | no | 0 | ≥ 0 |
| `memo` | text | yes | null | maks 200 |

Constraint:

- `UNIQUE (journal_id, line_no)`.
- `CHECK (debit >= 0 AND credit >= 0)`.
- `CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))`.
- `CHECK (debit <= 999999999999 AND credit <= 999999999999)`.
- Index `(journal_id)`, `(coa_account_id)`.

Keseimbangan jurnal dicek dengan deferred constraint trigger `assert_journal_balanced` pada akhir transaksi database:

```sql
SELECT journal_id
FROM journal_lines
GROUP BY journal_id
HAVING SUM(debit) <> SUM(credit);
```

Bila ada baris, transaksi database dibatalkan.

## 11. `transfers`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `transfer_number` | text | no | — | unik, `TRF-{YYYY}-{seq:6}` |
| `from_account_id` | uuid | no | — | FK `financial_accounts.id` |
| `to_account_id` | uuid | no | — | FK `financial_accounts.id` |
| `transfer_date` | date | no | — | |
| `amount` | bigint | no | — | 1..999999999999 |
| `description` | text | no | — | 5–500 |
| `status` | text | no | `DRAFT` | `finance_transaction_status` |
| `last_review_note` | text | yes | null | |
| `submitted_at` | timestamptz | yes | null | |
| `verified_at` | timestamptz | yes | null | |
| `verified_by` | uuid | yes | null | FK `users.id` |
| `approved_at` | timestamptz | yes | null | |
| `approved_by` | uuid | yes | null | FK `users.id` |
| `posted_at` | timestamptz | yes | null | |
| `posted_by` | uuid | yes | null | FK `users.id` |
| `created_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (transfer_number)`.
- `CHECK (from_account_id <> to_account_id)`.
- `CHECK (amount BETWEEN 1 AND 999999999999)`.
- `CHECK (status IN ('DRAFT','SUBMITTED','VERIFIED','APPROVED','POSTED'))`.
- `CHECK (status <> 'POSTED' OR (posted_at IS NOT NULL AND posted_by IS NOT NULL))`.
- Index `(from_account_id, transfer_date DESC)`, `(to_account_id, transfer_date DESC)`, `(status)`.

Transfer `POSTED` tidak dapat diubah. Koreksi transfer dilakukan dengan transfer balik (transfer baru arah sebaliknya) yang mengikuti workflow penuh; tidak ada reversal otomatis pada MVP.

## 12. `opening_balances`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `account_id` | uuid | no | — | FK `financial_accounts.id` |
| `period_id` | uuid | no | — | FK `financial_periods.id` |
| `amount` | bigint | no | — | 1..999999999999 |
| `status` | text | no | `DRAFT` | `finance_opening_balance_status` |
| `notes` | text | yes | null | maks 500 |
| `journal_id` | uuid | yes | null | FK `journals.id`, unik |
| `verified_at` | timestamptz | yes | null | |
| `verified_by` | uuid | yes | null | FK `users.id` |
| `posted_at` | timestamptz | yes | null | |
| `posted_by` | uuid | yes | null | FK `users.id` |
| `created_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (account_id, period_id)`.
- `UNIQUE (journal_id) WHERE journal_id IS NOT NULL`.
- `CHECK (amount BETWEEN 1 AND 999999999999)`.
- `CHECK (status IN ('DRAFT','VERIFIED','POSTED'))`.
- `CHECK (status <> 'VERIFIED' OR (verified_at IS NOT NULL AND verified_by IS NOT NULL))`.
- `CHECK (status <> 'POSTED' OR (posted_at IS NOT NULL AND posted_by IS NOT NULL AND journal_id IS NOT NULL))`.

Saldo awal hanya boleh dibuat bila belum ada jurnal `POSTED` untuk akun tersebut dengan tanggal sebelum akhir periode. Dicek service dalam transaksi yang sama saat create.

## 13. `financial_import_batches`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `file_name` | text | no | — | maks 255 |
| `file_type` | text | no | — | `CSV` / `XLSX` |
| `file_size` | integer | no | — | byte, maks 5.242.880 |
| `status` | text | no | `PREVIEWED` | `finance_import_status` |
| `total_rows` | integer | no | 0 | |
| `valid_rows` | integer | no | 0 | |
| `invalid_rows` | integer | no | 0 | |
| `preview_payload` | jsonb | no | — | baris hasil parsing |
| `expires_at` | timestamptz | no | — | `created_at + 30 menit` |
| `committed_at` | timestamptz | yes | null | |
| `created_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (file_type IN ('CSV','XLSX'))`.
- `CHECK (file_size BETWEEN 1 AND 5242880)`.
- `CHECK (total_rows BETWEEN 0 AND 1000)`.
- `CHECK (status IN ('PREVIEWED','COMMITTED','EXPIRED','FAILED'))`.
- Index `(created_by, created_at DESC)`, `(status, expires_at)`.

`preview_payload` berisi array baris:

```json
[
  {
    "row": 2,
    "transactionDate": "2026-11-01",
    "accountCode": "KAS-UMUM",
    "categoryCode": "PERSEMBAHAN",
    "type": "INCOME",
    "amount": 1500000,
    "description": "Persembahan Minggu I",
    "externalReference": "MINGGU-1-2026-11",
    "valid": true,
    "errors": []
  }
]
```

Payload dihapus setelah 7 hari oleh job retensi; metadata batch disimpan 5 tahun.

## 14. View dan fungsi bantu

| Objek | Fungsi |
| :--- | :--- |
| `v_financial_account_balances` | Saldo berjalan per akun kas dari jurnal posted |
| `v_finance_monthly_summary` | Agregat pendapatan, beban, neto per bulan per akun |
| `v_finance_category_summary` | Agregat per kategori per bulan |
| `fn_assert_period_open(date)` | Trigger: menolak insert/update tanggal pada periode `CLOSED` |
| `fn_assert_journal_balanced()` | Deferred constraint trigger keseimbangan jurnal |
| `fn_guard_transaction_status()` | Menolak perubahan status/kolom finansial yang tidak sah |
| `fn_validate_category_coa()` | Memastikan COA kategori sesuai tipe |
| `fn_prevent_coa_cycle()` | Menolak siklus hierarki COA |

## 15. Seed minimum

### Chart of Accounts

| Code | Name | Type | Normal | Parent | Postable | System |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1-0000` | Aset | ASSET | DEBIT | — | false | true |
| `1-1000` | Kas | ASSET | DEBIT | 1-0000 | true | true |
| `1-2000` | Bank | ASSET | DEBIT | 1-0000 | true | true |
| `2-0000` | Liabilitas | LIABILITY | CREDIT | — | false | true |
| `3-0000` | Ekuitas | EQUITY | CREDIT | — | false | true |
| `3-1000` | Saldo Awal | EQUITY | CREDIT | 3-0000 | true | true |
| `4-0000` | Pendapatan | REVENUE | CREDIT | — | false | true |
| `4-1000` | Pendapatan Persembahan | REVENUE | CREDIT | 4-0000 | true | true |
| `4-2000` | Pendapatan Donasi | REVENUE | CREDIT | 4-0000 | true | true |
| `5-0000` | Beban | EXPENSE | DEBIT | — | false | true |
| `5-1000` | Beban Operasional | EXPENSE | DEBIT | 5-0000 | true | true |
| `5-2000` | Beban Pelayanan | EXPENSE | DEBIT | 5-0000 | true | true |

### Kategori transaksi

| Code | Name | Type | COA |
| :--- | :--- | :--- | :--- |
| `PERSEMBAHAN` | Persembahan | INCOME | 4-1000 |
| `DONASI` | Donasi | INCOME | 4-2000 |
| `BAZAR` | Hasil Bazar | INCOME | 4-2000 |
| `OPERASIONAL` | Beban Operasional | EXPENSE | 5-1000 |
| `PELAYANAN` | Beban Pelayanan | EXPENSE | 5-2000 |
| `KEGIATAN` | Beban Kegiatan | EXPENSE | 5-2000 |

Seed idempotent memakai `ON CONFLICT (code) DO NOTHING`; nilai `is_system` mencegah perubahan destruktif. Kategori boleh ditambah/dinonaktifkan gereja.

## 16. Sequence

| Sequence | Format | Catatan |
| :--- | :--- | :--- |
| `financial_transaction_number_seq` | `TRX-{YYYY}-{seq:6}` | global, tahun dari `created_at` |
| `financial_journal_number_seq` | `JRN-{YYYY}-{seq:6}` | global |
| `financial_transfer_number_seq` | `TRF-{YYYY}-{seq:6}` | global |

Gap akibat rollback diperbolehkan. Nomor tidak pernah dipakai ulang dan tidak diubah saat edit.

## 17. Aturan retensi dan audit

| Data | Retensi | Catatan |
| :--- | :--- | :--- |
| Transaksi, jurnal, baris jurnal | permanen | Tidak dihapus; koreksi lewat reversal/adjustment |
| `transaction_approvals` | permanen | Riwayat keputusan |
| `financial_periods` | permanen | Riwayat tutup buku |
| `financial_import_batches` | metadata 5 tahun; payload 7 hari | Payload tidak memuat PII |
| Audit log finance | 5 tahun | Mengikuti kebijakan audit global |

## 18. Catatan migrasi

1. Buat enum/domain check, `chart_of_accounts`, `financial_accounts`, `transaction_categories`, `financial_periods`.
2. Buat `financial_import_batches`.
3. Buat `transfers`.
4. Buat `financial_transactions`.
5. Buat `transaction_approvals` setelah transaksi dan transfer tersedia.
6. Buat `journals`, `journal_lines`, trigger keseimbangan dan immutability.
7. Buat `opening_balances`.
8. Buat sequence dan seed COA/kategori.
9. Buat view saldo dan ringkasan setelah tabel stabil.
10. Index tambahan ditambahkan bersamaan dengan query laporan pada iterasi berikutnya.
