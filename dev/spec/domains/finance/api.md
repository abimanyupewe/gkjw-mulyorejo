# Finance — API

Kontrak endpoint domain keuangan. Mengikuti `06-arsitektur/api-conventions.md`; semua path di bawah ini relatif terhadap `/api/v1`.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/finance` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan endpoint

| Method | Path | Permission | Keterangan |
| :--- | :--- | :--- | :--- |
| GET | `/finance/financial-accounts` | `finance.read` | Daftar akun kas |
| POST | `/finance/financial-accounts` | `finance.coa.manage` | Buat akun kas |
| GET | `/finance/financial-accounts/:id` | `finance.read` | Detail akun dan saldo |
| PATCH | `/finance/financial-accounts/:id` | `finance.coa.manage` | Ubah akun |
| GET | `/finance/chart-of-accounts` | `finance.read` | Pohon COA |
| POST | `/finance/chart-of-accounts` | `finance.coa.manage` | Buat akun COA |
| PATCH | `/finance/chart-of-accounts/:id` | `finance.coa.manage` | Ubah akun COA |
| GET | `/finance/transaction-categories` | `finance.read` | Daftar kategori |
| POST | `/finance/transaction-categories` | `finance.coa.manage` | Buat kategori |
| PATCH | `/finance/transaction-categories/:id` | `finance.coa.manage` | Ubah kategori |
| GET | `/finance/transactions` | `finance.read` | Daftar transaksi |
| POST | `/finance/transactions` | `finance.create` | Buat transaksi `DRAFT` |
| GET | `/finance/transactions/:id` | `finance.read` | Detail transaksi |
| PATCH | `/finance/transactions/:id` | `finance.create` | Ubah transaksi `DRAFT` |
| DELETE | `/finance/transactions/:id` | `finance.create` | Hapus transaksi `DRAFT` |
| POST | `/finance/transactions/:id/submit` | `finance.create` | `DRAFT → SUBMITTED` |
| POST | `/finance/transactions/:id/verify` | `finance.verify` | Verifikasi/return/reject |
| POST | `/finance/transactions/:id/approve` | `finance.approve` | Approval kedua |
| POST | `/finance/transactions/:id/post` | `finance.post` | Posting ke jurnal |
| POST | `/finance/transactions/:id/reversal` | `finance.create` | Buat transaksi reversal |
| POST | `/finance/transactions/:id/adjustment` | `finance.create` | Buat transaksi adjustment |
| GET | `/finance/transfers` | `finance.read` | Daftar transfer |
| POST | `/finance/transfers` | `finance.transfer` | Buat transfer |
| GET | `/finance/transfers/:id` | `finance.read` | Detail transfer |
| PATCH | `/finance/transfers/:id` | `finance.transfer` | Ubah transfer `DRAFT` |
| DELETE | `/finance/transfers/:id` | `finance.transfer` | Hapus transfer `DRAFT` |
| POST | `/finance/transfers/:id/submit` | `finance.transfer` | Ajukan transfer |
| POST | `/finance/transfers/:id/verify` | `finance.verify` | Verifikasi transfer |
| POST | `/finance/transfers/:id/approve` | `finance.approve` | Approval transfer |
| POST | `/finance/transfers/:id/post` | `finance.post` | Posting transfer |
| GET | `/finance/journals` | `finance.read` | Daftar jurnal |
| GET | `/finance/journals/:id` | `finance.read` | Detail jurnal dan baris |
| GET | `/finance/opening-balances` | `finance.read` | Daftar saldo awal |
| POST | `/finance/opening-balances` | `finance.create` | Buat saldo awal |
| GET | `/finance/opening-balances/:id` | `finance.read` | Detail saldo awal |
| PATCH | `/finance/opening-balances/:id` | `finance.create` | Ubah saldo awal `DRAFT` |
| POST | `/finance/opening-balances/:id/verify` | `finance.verify` | Verifikasi saldo awal |
| POST | `/finance/opening-balances/:id/post` | `finance.post` | Posting saldo awal |
| GET | `/finance/periods` | `finance.read` | Daftar periode |
| GET | `/finance/periods/:id` | `finance.read` | Ringkasan periode |
| POST | `/finance/periods/:id/close` | `finance.close` | Tutup periode |
| POST | `/finance/periods/:id/reopen` | `finance.reopen` | Buka ulang periode |
| POST | `/finance/imports` | `finance.import` | Unggah dan preview import |
| GET | `/finance/imports/:id` | `finance.import` | Detail batch import |
| POST | `/finance/imports/:id/commit` | `finance.import` | Konfirmasi import |
| GET | `/finance/reports/summary` | `finance.report.read` | Ringkasan pendapatan/beban |
| GET | `/finance/reports/by-account` | `finance.report.read` | Mutasi per akun |
| GET | `/finance/reports/by-category` | `finance.report.read` | Agregat per kategori |
| GET | `/finance/reports/consolidated` | `finance.report.read` | Laporan konsolidasi |
| GET | `/finance/reports/balances` | `finance.report.read` | Saldo seluruh akun |
| GET | `/finance/reports/export` | `finance.report.read` + `reporting.export` | Export CSV/XLSX |

Catatan umum:

- Semua endpoint CMS memerlukan session. Data scope BK (`commission`) diterapkan di use case, bukan hanya di query.
- Nominal dikirim sebagai integer rupiah. Nilai maksimum `999999999999` masih aman sebagai JSON number.
- `expectedUpdatedAt` wajib pada `PATCH` dan pada aksi status yang menyertakan perubahan data. Bila tidak cocok → 409 `FIN_STALE_DATA`.
- `Idempotency-Key` wajib pada `POST /finance/transactions` dan `POST /finance/transfers`; dianjurkan pada `POST /finance/opening-balances` dan `POST /finance/imports/:id/commit`.
- Error bisnis memakai `error.code` berprefix `FIN_`; error format memakai `VALIDATION_ERROR`. `details` diisi untuk validasi dan konflik.

## 2. Akun kas

### GET `/finance/financial-accounts`

Query:

| Param | Tipe | Default | Catatan |
| :--- | :--- | :--- | :--- |
| `ministryId` | uuid | — | BK selalu dipaksa ke komisinya |
| `type` | `CASH,BANK` | — | multi-nilai |
| `isActive` | boolean | — | |
| `search` | string | — | cocokkan `code` atau `name` |
| `sort` | enum | `code` | `code`, `name`, `balance`, `createdAt` |
| `order` | `asc,desc` | `asc` | |
| `page`, `limit` | integer | 1, 20 | maks 100 |

Respons `200`:

```json
{
  "data": [
    {
      "id": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
      "code": "KAS-UMUM",
      "name": "Kas Umum",
      "ministry": null,
      "type": "CASH",
      "coaAccount": { "id": "0193f2c4-0000-7000-8000-000000000001", "code": "1-1000", "name": "Kas" },
      "bankName": null,
      "bankAccountNumberMasked": null,
      "isActive": true,
      "balance": 12500000,
      "updatedAt": "2026-11-27T09:30:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

`bankAccountNumberMasked` hanya menampilkan 4 digit terakhir. Nomor lengkap tidak pernah dikirim pada list; pada detail hanya untuk pemegang `finance.coa.manage`.

### POST `/finance/financial-accounts`

Body:

```json
{
  "code": "KAS-MUSIK",
  "name": "Kas Komisi Musik",
  "ministryId": "0193f2c4-1111-7000-8000-000000000001",
  "coaAccountId": "0193f2c4-0000-7000-8000-000000000002",
  "type": "BANK",
  "bankName": "BCA",
  "bankAccountNumber": "1234567890",
  "isActive": true
}
```

Respons `201` dengan objek akun dan `balance: 0`. Error: 403 `FIN_SCOPE_DENIED` (BK tidak boleh membuat akun), 409 `FIN_ACCOUNT_CODE_DUPLICATE`, 422 `FIN_MINISTRY_INACTIVE`, `FIN_COA_NOT_POSTABLE`, `FIN_BANK_DETAIL_REQUIRED`.

### GET `/finance/financial-accounts/:id`

Respons `200` berisi objek akun, `balance`, `coaAccount`, dan `ministry`. BK di luar scope → 403 `FIN_SCOPE_DENIED`; id tidak ada → 404 `FIN_ACCOUNT_NOT_FOUND`.

### PATCH `/finance/financial-accounts/:id`

Body parsial: `name`, `ministryId`, `coaAccountId`, `type`, `bankName`, `bankAccountNumber`, `isActive`, `expectedUpdatedAt`.

Aturan:

- `code` tidak dapat diubah setelah ada transaksi → 422 `FIN_ACCOUNT_CODE_IMMUTABLE`.
- Menonaktifkan akun bersaldo ≠ 0 → 409 `FIN_ACCOUNT_HAS_BALANCE`.
- Menonaktifkan akun dengan transaksi belum posted → 409 `FIN_ACCOUNT_HAS_PENDING`.
- Respons `200` objek terbaru.

## 3. Chart of Accounts

### GET `/finance/chart-of-accounts`

Query: `accountType`, `isActive`, `search`, `tree` (boolean, default true), `page`, `limit` (dipakai bila `tree=false`).

Respons `200` (tree):

```json
{
  "data": [
    {
      "id": "0193f2c4-0000-7000-8000-000000000001",
      "code": "1-0000",
      "name": "Aset",
      "accountType": "ASSET",
      "normalBalance": "DEBIT",
      "isPostable": false,
      "isActive": true,
      "isSystem": true,
      "children": [
        {
          "id": "0193f2c4-0000-7000-8000-000000000002",
          "code": "1-1000",
          "name": "Kas",
          "accountType": "ASSET",
          "normalBalance": "DEBIT",
          "isPostable": true,
          "isActive": true,
          "isSystem": true,
          "children": []
        }
      ]
    }
  ]
}
```

### POST `/finance/chart-of-accounts`

Body:

```json
{
  "code": "4-3000",
  "name": "Pendapatan Khusus",
  "accountType": "REVENUE",
  "normalBalance": "CREDIT",
  "parentId": "0193f2c4-0000-7000-8000-000000000010",
  "isPostable": true,
  "isActive": true
}
```

Respons `201`. Error: 409 `FIN_COA_CODE_DUPLICATE`, 422 `FIN_COA_PARENT_TYPE_MISMATCH`, `FIN_COA_CYCLE`, `FIN_COA_NOT_POSTABLE` (bila induk non-postable diberi anak).

### PATCH `/finance/chart-of-accounts/:id`

Body parsial: `name`, `parentId`, `isPostable`, `isActive`, `expectedUpdatedAt`. `code`, `accountType`, dan `normalBalance` hanya dapat diubah bila belum dipakai jurnal; bila dipakai → 422 `FIN_COA_IMMUTABLE`.

Menonaktifkan akun dengan jurnal posted → 409 `FIN_COA_IN_USE`; dengan anak aktif → 409 `FIN_COA_HAS_CHILDREN`.

## 4. Kategori transaksi

### GET `/finance/transaction-categories`

Query: `type` (`INCOME,EXPENSE`), `isActive`, `search`, `sort` (`sortOrder`,`name`,`code`), `page`, `limit`.

Respons `200`:

```json
{
  "data": [
    {
      "id": "0193f2c4-2222-7000-8000-000000000001",
      "code": "PERSEMBAHAN",
      "name": "Persembahan",
      "type": "INCOME",
      "coaAccount": { "id": "0193f2c4-0000-7000-8000-000000000003", "code": "4-1000", "name": "Pendapatan Persembahan" },
      "isActive": true,
      "sortOrder": 10,
      "updatedAt": "2026-11-27T09:30:00+07:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

### POST `/finance/transaction-categories`

Body: `code`, `name`, `type`, `coaAccountId`, `isActive`, `sortOrder`.

Error: 409 `FIN_CATEGORY_CODE_DUPLICATE`; 422 `FIN_COA_TYPE_MISMATCH`.

### PATCH `/finance/transaction-categories/:id`

Body parsial: `name`, `coaAccountId`, `isActive`, `sortOrder`, `expectedUpdatedAt`. Perubahan `type` setelah dipakai transaksi posted → 422 `FIN_CATEGORY_TYPE_IMMUTABLE`. Menonaktifkan kategori yang dipakai transaksi draft → 409 `FIN_CATEGORY_IN_USE`.

## 5. Transaksi

### Objek transaksi

```json
{
  "id": "0193f2c4-3333-7000-8000-000000000001",
  "transactionNumber": "TRX-2026-000041",
  "type": "INCOME",
  "kind": "NORMAL",
  "status": "VERIFIED",
  "transactionDate": "2026-11-24",
  "amount": 1500000,
  "description": "Persembahan Minggu IV",
  "externalReference": "MINGGU-4-2026-11",
  "notes": null,
  "account": { "id": "0193f2c4-5a6b-7c8d-9e0f-112233445566", "code": "KAS-UMUM", "name": "Kas Umum" },
  "category": { "id": "0193f2c4-2222-7000-8000-000000000001", "code": "PERSEMBAHAN", "name": "Persembahan" },
  "correctionOfId": null,
  "importBatchId": null,
  "lastReviewNote": null,
  "submittedAt": "2026-11-24T10:00:00+07:00",
  "verifiedAt": "2026-11-24T10:15:00+07:00",
  "verifiedBy": { "id": "0193f2c4-4444-7000-8000-000000000001", "fullName": "Bendahara Umum" },
  "approvedAt": null,
  "approvedBy": null,
  "postedAt": null,
  "postedBy": null,
  "createdBy": { "id": "0193f2c4-4444-7000-8000-000000000002", "fullName": "Bendahara Komisi" },
  "createdAt": "2026-11-24T09:50:00+07:00",
  "updatedAt": "2026-11-24T10:15:00+07:00"
}
```

### GET `/finance/transactions`

Query: `status` (multi), `type`, `kind`, `accountId`, `categoryId`, `dateFrom`, `dateTo`, `search` (nomor/deskripsi/referensi), `sort` (`transactionDate`,`amount`,`transactionNumber`,`createdAt`), `order`, `page`, `limit`.

Respons `200` koleksi objek transaksi ringkas (tanpa `approvals`). BK difilter ke akun komisinya. Transaksi yang sudah di-soft-delete tidak ditampilkan dan `GET /:id` mengembalikan 404.

### POST `/finance/transactions`

Header: `Idempotency-Key` wajib.

Body:

```json
{
  "type": "INCOME",
  "accountId": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
  "categoryId": "0193f2c4-2222-7000-8000-000000000001",
  "transactionDate": "2026-11-24",
  "amount": 1500000,
  "description": "Persembahan Minggu IV",
  "externalReference": "MINGGU-4-2026-11",
  "notes": "Dihitung bersama majelis"
}
```

Respons `201` transaksi `DRAFT` dengan `transactionNumber`.

Error: 403 `FIN_SCOPE_DENIED`; 409 `FIN_PERIOD_CLOSED`, `FIN_REFERENCE_DUPLICATE`; 422 `FIN_ACCOUNT_INACTIVE`, `FIN_CATEGORY_INACTIVE`, `FIN_CATEGORY_TYPE_MISMATCH`, `FIN_DATE_FUTURE`, `FIN_AMOUNT_INVALID`, `VALIDATION_ERROR`.

### GET `/finance/transactions/:id`

Respons `200` objek lengkap dengan `approvals`, `journal` (null bila belum posted), dan `correctionOf` ringkas bila koreksi.

```json
{
  "data": {
    "...": "objek transaksi",
    "approvals": [
      {
        "id": "0193f2c4-5555-7000-8000-000000000001",
        "level": "VERIFICATION",
        "action": "VERIFIED",
        "actor": { "id": "0193f2c4-4444-7000-8000-000000000001", "fullName": "Bendahara Umum" },
        "notes": null,
        "createdAt": "2026-11-24T10:15:00+07:00"
      }
    ],
    "journal": null
  }
}
```

### PATCH `/finance/transactions/:id`

Body parsial: `type`, `accountId`, `categoryId`, `transactionDate`, `amount`, `description`, `externalReference`, `notes`, `expectedUpdatedAt`. Hanya `DRAFT`; selain itu 409 `FIN_TRANSACTION_LOCKED`.

### DELETE `/finance/transactions/:id`

Hanya `DRAFT`; respons `204`. Selain `DRAFT` → 409 `FIN_TRANSACTION_LOCKED`. Audit menyimpan snapshot sebelum hapus.

### POST `/finance/transactions/:id/submit`

Body: `{ "expectedUpdatedAt": "..." }`. Respons `200` objek dengan `status: SUBMITTED`. Error: 409 `FIN_PERIOD_CLOSED`, `FIN_INVALID_TRANSITION`.

### POST `/finance/transactions/:id/verify`

Body:

```json
{
  "decision": "VERIFIED",
  "notes": null,
  "expectedUpdatedAt": "2026-11-24T10:05:00+07:00"
}
```

`decision`: `VERIFIED`, `RETURNED`, atau `REJECTED`. `notes` wajib 10–300 untuk `RETURNED`/`REJECTED`.

Respons `200` objek terbaru. `VERIFIED` mempertahankan status `VERIFIED`; `RETURNED`/`REJECTED` menjadi `DRAFT` dengan `lastReviewNote`.

Error: 403 `FIN_SELF_VERIFICATION`; 409 `FIN_INVALID_TRANSITION`; 422 `FIN_REVIEW_REASON_REQUIRED`.

### POST `/finance/transactions/:id/approve`

Body: `{ "decision": "APPROVED", "notes": null, "expectedUpdatedAt": "..." }`.

Hanya untuk transaksi ≥ Rp 5.000.000 yang berstatus `VERIFIED`. Approver harus `ketua_majelis`.

Error: 403 `FIN_SELF_APPROVAL`, `FIN_APPROVER_NOT_AUTHORIZED`; 409 `FIN_INVALID_TRANSITION`; 422 `FIN_APPROVAL_NOT_REQUIRED`.

### POST `/finance/transactions/:id/post`

Body: `{ "expectedUpdatedAt": "..." }`.

Syarat: `VERIFIED` dengan nominal < Rp 5.000.000, atau `APPROVED`. Respons `200` objek `POSTED` dengan `journal`.

Error: 409 `FIN_APPROVAL_REQUIRED`, `FIN_PERIOD_CLOSED`, `FIN_ALREADY_POSTED`, `FIN_INSUFFICIENT_BALANCE`, `FIN_INVALID_TRANSITION`; 500 `FIN_JOURNAL_UNBALANCED` (rollback penuh).

### POST `/finance/transactions/:id/reversal`

Membuat transaksi reversal `DRAFT`, bukan langsung posting.

Body:

```json
{
  "transactionDate": "2026-11-27",
  "description": "Reversal transaksi salah input",
  "notes": "Nominal seharusnya Rp 150.000"
}
```

Respons `201` objek transaksi baru dengan `kind: "REVERSAL"`, `amount` sama, `correctionOfId` = id asli.

Error: 409 `FIN_REVERSAL_NOT_ALLOWED`, `FIN_REVERSAL_EXISTS`, `FIN_PERIOD_CLOSED`; 422 `FIN_REVERSAL_AMOUNT_MISMATCH`.

### POST `/finance/transactions/:id/adjustment`

Body:

```json
{
  "type": "EXPENSE",
  "accountId": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
  "categoryId": "0193f2c4-2222-7000-8000-000000000005",
  "transactionDate": "2026-11-27",
  "amount": 250000,
  "description": "Koreksi beban kegiatan",
  "notes": "Selisih nota"
}
```

Respons `201` objek `DRAFT` dengan `kind: "ADJUSTMENT"` dan `correctionOfId`. Error: 422 `FIN_CORRECTION_REFERENCE_REQUIRED` bila id asli bukan transaksi posted.

## 6. Transfer

### GET `/finance/transfers`

Query: `status`, `accountId` (sumber atau tujuan), `dateFrom`, `dateTo`, `search`, `page`, `limit`. Hanya BU/AG/KM/super_admin; BK tidak memiliki `finance.transfer` dan tidak melihat transfer antarkomisi.

### POST `/finance/transfers`

Header: `Idempotency-Key` wajib.

Body:

```json
{
  "fromAccountId": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
  "toAccountId": "0193f2c4-5a6b-7c8d-9e0f-112233445577",
  "transferDate": "2026-11-27",
  "amount": 2000000,
  "description": "Transfer kas umum ke kas musik"
}
```

Respons `201` objek `DRAFT` dengan `transferNumber`.

Error: 422 `FIN_TRANSFER_SAME_ACCOUNT`, `FIN_ACCOUNT_INACTIVE`, `FIN_AMOUNT_INVALID`; 409 `FIN_PERIOD_CLOSED`, `FIN_INSUFFICIENT_BALANCE`.

### Aksi transfer

`GET /finance/transfers/:id`, `PATCH /finance/transfers/:id` (DRAFT), `DELETE /finance/transfers/:id` (DRAFT), dan:

| Endpoint | Body | Hasil |
| :--- | :--- | :--- |
| `POST /finance/transfers/:id/submit` | `expectedUpdatedAt` | `SUBMITTED` |
| `POST /finance/transfers/:id/verify` | `decision`, `notes`, `expectedUpdatedAt` | `VERIFIED` atau `DRAFT` |
| `POST /finance/transfers/:id/approve` | `decision`, `notes`, `expectedUpdatedAt` | `APPROVED` atau `DRAFT` |
| `POST /finance/transfers/:id/post` | `expectedUpdatedAt` | `POSTED` + jurnal |

Transfer selalu memerlukan approval; posting sebelum `APPROVED` → 409 `FIN_APPROVAL_REQUIRED`. Karena hanya BU yang dapat membuat transfer, verifikasi dilakukan AG; approver adalah KM dan tidak boleh pembuat atau pemverifikasi → 403 `FIN_SELF_APPROVAL`. Bila verifikasi dilakukan pejabat lain, AG dapat menjadi approver selama bukan pembuat dan bukan pemverifikasi. Transfer `POSTED` tidak dapat diubah → 409 `FIN_TRANSFER_LOCKED`.

## 7. Jurnal

### GET `/finance/journals`

Query: `dateFrom`, `dateTo`, `sourceType`, `accountId` (akun kas terkait), `search` (nomor/deskripsi), `page`, `limit`.

Respons `200` koleksi ringkas: `id`, `journalNumber`, `journalDate`, `sourceType`, `sourceId`, `description`, `totalDebit`, `totalCredit`, `postedAt`.

### GET `/finance/journals/:id`

Respons `200`:

```json
{
  "data": {
    "id": "0193f2c4-6666-7000-8000-000000000001",
    "journalNumber": "JRN-2026-000088",
    "journalDate": "2026-11-24",
    "sourceType": "TRANSACTION",
    "sourceId": "0193f2c4-3333-7000-8000-000000000001",
    "description": "Persembahan Minggu IV",
    "reversalOfJournalId": null,
    "postedBy": { "id": "0193f2c4-4444-7000-8000-000000000001", "fullName": "Bendahara Umum" },
    "postedAt": "2026-11-24T11:00:00+07:00",
    "lines": [
      {
        "lineNo": 1,
        "coaAccount": { "id": "0193f2c4-0000-7000-8000-000000000002", "code": "1-1000", "name": "Kas" },
        "debit": 1500000,
        "credit": 0,
        "memo": "Kas umum"
      },
      {
        "lineNo": 2,
        "coaAccount": { "id": "0193f2c4-0000-7000-8000-000000000003", "code": "4-1000", "name": "Pendapatan Persembahan" },
        "debit": 0,
        "credit": 1500000,
        "memo": "Persembahan"
      }
    ]
  }
}
```

Tidak ada `POST`, `PATCH`, atau `DELETE` untuk jurnal. Upaya langsung ke path tersebut → 405.

## 8. Saldo awal

### GET `/finance/opening-balances`

Query: `accountId`, `periodId`, `status`, `page`, `limit`.

### POST `/finance/opening-balances`

Body:

```json
{
  "accountId": "0193f2c4-5a6b-7c8d-9e0f-112233445566",
  "periodId": "0193f2c4-7777-7000-8000-000000000001",
  "amount": 2000000,
  "notes": "Saldo awal kas umum per November 2026"
}
```

Respons `201` status `DRAFT`. Error: 409 `FIN_OPENING_BALANCE_EXISTS`, `FIN_OPENING_BALANCE_LOCKED`, `FIN_PERIOD_CLOSED`; 422 `FIN_AMOUNT_INVALID`.

### Aksi saldo awal

| Endpoint | Body | Hasil |
| :--- | :--- | :--- |
| `PATCH /finance/opening-balances/:id` | `amount`, `notes`, `expectedUpdatedAt` | `DRAFT` terbaru |
| `POST /finance/opening-balances/:id/verify` | `expectedUpdatedAt` | `VERIFIED` |
| `POST /finance/opening-balances/:id/post` | `expectedUpdatedAt` | `POSTED` + jurnal |

Verifikator tidak boleh pembuat → 403 `FIN_SELF_VERIFICATION`. Posting sebelum verified → 409 `FIN_INVALID_TRANSITION`.

## 9. Periode

### GET `/finance/periods`

Query: `year`, `status`, `page`, `limit`. Respons berisi `id`, `periodYear`, `periodMonth`, `status`, `closedAt`, `reopenedAt`.

### GET `/finance/periods/:id`

Respons `200` ringkasan:

```json
{
  "data": {
    "id": "0193f2c4-7777-7000-8000-000000000001",
    "periodYear": 2026,
    "periodMonth": 11,
    "status": "OPEN",
    "closedAt": null,
    "reopenedAt": null,
    "summary": {
      "postedTransactions": 42,
      "pendingTransactions": 2,
      "postedTransfers": 1,
      "pendingTransfers": 0,
      "postedOpeningBalances": 2,
      "totalIncome": 18500000,
      "totalExpense": 7300000
    }
  }
}
```

### POST `/finance/periods/:id/close`

Body: `{ "expectedUpdatedAt": "..." }`. Respons `200` status `CLOSED`.

Error: 409 `FIN_PERIOD_HAS_PENDING`, `FIN_PERIOD_ALREADY_CLOSED`; 422 `FIN_PERIOD_FUTURE`.

### POST `/finance/periods/:id/reopen`

Body:

```json
{
  "reason": "Koreksi transaksi persembahan tanggal 12 November",
  "expectedUpdatedAt": "..."
}
```

Respons `200` status `REOPENED`. Hanya `super_admin`; selain itu 403 `FIN_REOPEN_FORBIDDEN`. Alasan < 20 karakter → 422 `FIN_REOPEN_REASON_REQUIRED`.

## 10. Import

### POST `/finance/imports`

`Content-Type: multipart/form-data`; field `file` (CSV/XLSX, maks 5 MB, maks 1.000 baris).

Respons `201`:

```json
{
  "data": {
    "id": "0193f2c4-8888-7000-8000-000000000001",
    "fileName": "transaksi-november.xlsx",
    "fileType": "XLSX",
    "status": "PREVIEWED",
    "totalRows": 3,
    "validRows": 2,
    "invalidRows": 1,
    "expiresAt": "2026-11-27T10:30:00+07:00",
    "rows": [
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
      },
      {
        "row": 3,
        "transactionDate": "2026-11-02",
        "accountCode": "KAS-MUSIK",
        "categoryCode": "PERSEMBAHAN",
        "type": "INCOME",
        "amount": 500000,
        "description": "Persembahan musik",
        "externalReference": "MUSIK-2026-11",
        "valid": false,
        "errors": [{ "code": "FIN_SCOPE_DENIED", "message": "Anda tidak memiliki akses ke akun komisi ini." }]
      }
    ]
  }
}
```

Error: 422 `FIN_IMPORT_TYPE_NOT_ALLOWED`, `FIN_IMPORT_TOO_LARGE`, `FIN_IMPORT_TOO_MANY_ROWS`, `FIN_IMPORT_HEADER_INVALID`.

### POST `/finance/imports/:id/commit`

Body: `{ "expectedUpdatedAt": "..." }`. Respons `200`:

```json
{
  "data": {
    "id": "0193f2c4-8888-7000-8000-000000000001",
    "status": "COMMITTED",
    "createdTransactions": 2,
    "transactionIds": ["...", "..."]
  }
}
```

Semua baris valid dibuat sebagai `DRAFT`; baris error tidak dibuat dan commit ditolak 422 `FIN_IMPORT_HAS_ERRORS` bila masih ada. Commit ganda → 409 `FIN_IMPORT_ALREADY_COMMITTED`; preview kedaluwarsa → 409 `FIN_IMPORT_PREVIEW_EXPIRED`.

## 11. Laporan

Semua laporan hanya memakai jurnal `POSTED`. Parameter umum: `dateFrom`, `dateTo` (wajib, maks 5 tahun), `accountId`, `ministryId`, `categoryId`. BK dipaksa ke komisinya.

### GET `/finance/reports/summary`

```json
{
  "data": {
    "dateFrom": "2026-11-01",
    "dateTo": "2026-11-30",
    "totalIncome": 18500000,
    "totalExpense": 7300000,
    "net": 11200000,
    "transactionCount": 42,
    "pendingPosting": { "count": 2, "amount": 1750000 },
    "byType": [
      { "type": "INCOME", "amount": 18500000 },
      { "type": "EXPENSE", "amount": 7300000 }
    ]
  }
}
```

`pendingPosting` bersifat informasi dan tidak masuk total.

### GET `/finance/reports/by-account`

Query tambahan: `accountId`. Respons:

```json
{
  "data": [
    {
      "account": { "id": "...", "code": "KAS-UMUM", "name": "Kas Umum" },
      "openingBalance": 2000000,
      "debit": 18500000,
      "credit": 7300000,
      "closingBalance": 13200000
    }
  ]
}
```

### GET `/finance/reports/by-category`

Respons: daftar kategori dengan `type`, `totalAmount`, `transactionCount`, diurutkan nominal menurun.

### GET `/finance/reports/consolidated`

Respons: total pendapatan, beban, neto, saldo per akun, dan `eliminations` berisi total transfer yang dikeluarkan dari pendapatan/beban. Transfer tidak muncul sebagai pendapatan atau beban (BR-019).

### GET `/finance/reports/balances`

Respons: saldo seluruh akun per `dateTo`, termasuk akun tanpa mutasi (saldo 0).

### GET `/finance/reports/export`

Query: `report` (`summary`,`by-account`,`by-category`,`consolidated`,`balances`), `format` (`csv`,`xlsx`), plus filter laporan.

- `Content-Type`: `text/csv; charset=utf-8` atau `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- `Content-Disposition: attachment; filename="laporan-keuangan-2026-11.csv"`.
- Baris > 50.000 → 422 `FIN_EXPORT_TOO_LARGE`.
- Wajib `reporting.export`; tanpa itu → 403 `FORBIDDEN`.

## 12. Pemetaan error ke HTTP

| HTTP | Kode | Contoh |
| :--- | :--- | :--- |
| 400 | `VALIDATION_ERROR` | Query tidak dikenal, tipe data salah |
| 401 | `UNAUTHENTICATED` | Session tidak ada |
| 403 | `FORBIDDEN`, `FIN_SCOPE_DENIED`, `FIN_SELF_VERIFICATION`, `FIN_SELF_APPROVAL`, `FIN_APPROVER_NOT_AUTHORIZED`, `FIN_REOPEN_FORBIDDEN` | Pelanggaran akses/pemisahan tugas |
| 404 | `FIN_ACCOUNT_NOT_FOUND`, `FIN_COA_NOT_FOUND`, `FIN_CATEGORY_NOT_FOUND`, `FIN_TRANSACTION_NOT_FOUND` | Resource tidak ada |
| 409 | `FIN_*_DUPLICATE`, `FIN_PERIOD_CLOSED`, `FIN_PERIOD_HAS_PENDING`, `FIN_INVALID_TRANSITION`, `FIN_ALREADY_POSTED`, `FIN_TRANSACTION_LOCKED`, `FIN_JOURNAL_LOCKED`, `FIN_INSUFFICIENT_BALANCE`, `FIN_REVERSAL_EXISTS`, `FIN_OPENING_BALANCE_EXISTS`, `FIN_IMPORT_ALREADY_COMMITTED`, `FIN_STALE_DATA` | Konflik status/duplikat/versi |
| 422 | `FIN_AMOUNT_INVALID`, `FIN_DATE_FUTURE`, `FIN_COA_NOT_POSTABLE`, `FIN_CATEGORY_TYPE_MISMATCH`, `FIN_REVIEW_REASON_REQUIRED`, `FIN_APPROVAL_NOT_REQUIRED`, `FIN_PERIOD_FUTURE`, `FIN_REOPEN_REASON_REQUIRED`, `FIN_EXPORT_TOO_LARGE`, `FIN_IMPORT_*` | Input valid format, ditolak aturan bisnis |
| 429 | `RATE_LIMITED` | Batas endpoint import/report |
| 500 | `INTERNAL_ERROR`, `FIN_JOURNAL_UNBALANCED` | Kegagalan sistem; transaksi database rollback |

## 13. Rate limit

| Endpoint | Batas | Catatan |
| :--- | :--- | :--- |
| Mutasi transaksi/transfer | 60/menit per akun | Ditambah idempotency |
| `POST /finance/imports` | 10/jam per akun | Parsing berkas mahal |
| `POST /finance/imports/:id/commit` | 20/jam per akun | |
| Laporan/export | 60/menit per akun | Export > 50.000 baris ditolak |
| Endpoint baca lain | 300/menit per akun | |

## 14. Contoh alur lengkap

```text
1. BK  POST /finance/transactions                  → 201 DRAFT
2. BK  POST /finance/transactions/:id/submit       → 200 SUBMITTED
3. BU  POST /finance/transactions/:id/verify       → 200 VERIFIED
4. BU  POST /finance/transactions/:id/post         → 200 POSTED + JRN
5. BU  GET  /finance/transactions/:id              → detail + journal
```

Untuk transaksi ≥ Rp 5.000.000, langkah 3 diverifikasi `admin_gereja` bila pembuat BU, lalu langkah tambahan:

```text
4. KM  POST /finance/transactions/:id/approve      → 200 APPROVED
5. BU  POST /finance/transactions/:id/post         → 200 POSTED
```
