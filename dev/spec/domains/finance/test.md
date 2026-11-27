# Finance — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

Prioritas: P1 = wajib sebelum rilis, P2 = penting, P3 = penyempurnaan.

## 1. Akun kas

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-001 | FR-FIN-001 | Buat akun tunai gereja | Login BU, COA `1-1000` ada | POST akun tanpa `ministryId` | 201, saldo 0, `isActive` true | P1 |
| TC-FIN-002 | FR-FIN-001 | Buat akun bank komisi | Komisi aktif | POST tipe `BANK` + data bank | 201, terhubung komisi | P1 |
| TC-FIN-003 | FR-FIN-001 | Kode duplikat | `KAS-UMUM` ada | POST kode sama | 409 `FIN_ACCOUNT_CODE_DUPLICATE` | P1 |
| TC-FIN-004 | FR-FIN-001 | Format kode salah | — | POST `kas umum` | 422 `VALIDATION_ERROR` | P2 |
| TC-FIN-005 | FR-FIN-001 | Bank tanpa nomor rekening | — | POST `BANK` tanpa nomor | 422 `FIN_BANK_DETAIL_REQUIRED` | P1 |
| TC-FIN-006 | FR-FIN-001 | COA non-postable | Pilih akun induk `1-0000` | POST akun | 422 `FIN_COA_NOT_POSTABLE` | P1 |
| TC-FIN-007 | FR-FIN-001 | Komisi nonaktif | Komisi `INACTIVE` | POST akun komisi | 422 `FIN_MINISTRY_INACTIVE` | P2 |
| TC-FIN-008 | FR-FIN-001 | Ubah kode setelah transaksi | Akun punya transaksi | PATCH `code` | 422 `FIN_ACCOUNT_CODE_IMMUTABLE` | P1 |
| TC-FIN-009 | FR-FIN-001 | Nonaktifkan akun bersaldo | Saldo 1.000.000 | PATCH `isActive=false` | 409 `FIN_ACCOUNT_HAS_BALANCE` | P1 |
| TC-FIN-010 | FR-FIN-001 | Nonaktifkan akun pending | Ada transaksi `DRAFT` | PATCH nonaktif | 409 `FIN_ACCOUNT_HAS_PENDING` | P2 |
| TC-FIN-011 | FR-FIN-001 | Saldo dari jurnal posted | Dua transaksi posted | GET detail akun | Saldo = jumlah debit − kredit | P1 |
| TC-FIN-012 | FR-FIN-001 | BK akses akun komisi lain | Login BK komisi A | GET akun komisi B | 403 `FIN_SCOPE_DENIED` | P1 |
| TC-FIN-013 | FR-FIN-001 | Nomor rekening disamarkan | Akun bank | GET list | Hanya 4 digit terakhir terlihat | P2 |
| TC-FIN-014 | FR-FIN-001 | BK tidak boleh buat akun | Login BK | POST akun | 403 `FORBIDDEN` | P2 |

## 2. Chart of Accounts

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-020 | FR-FIN-006 | Buat akun anak | Induk `4-0000` | POST `4-3000` REVENUE | 201, induk benar | P1 |
| TC-FIN-021 | FR-FIN-006 | Kode COA duplikat | `4-3000` ada | POST kode sama | 409 `FIN_COA_CODE_DUPLICATE` | P1 |
| TC-FIN-022 | FR-FIN-006 | Induk beda tipe | Induk REVENUE | POST anak EXPENSE | 422 `FIN_COA_PARENT_TYPE_MISMATCH` | P1 |
| TC-FIN-023 | FR-FIN-006 | Siklus hierarki | A → B | Ubah B menjadi anak A | 422 `FIN_COA_CYCLE` | P1 |
| TC-FIN-024 | FR-FIN-006 | Saldo normal tidak cocok | Tipe ASSET | POST normal CREDIT | 422 `VALIDATION_ERROR` | P2 |
| TC-FIN-025 | FR-FIN-006 | Ubah tipe setelah dipakai | Akun ada di jurnal posted | PATCH `accountType` | 422 `FIN_COA_IMMUTABLE` | P1 |
| TC-FIN-026 | FR-FIN-006 | Nonaktifkan akun terpakai | Akun ada di jurnal | PATCH nonaktif | 409 `FIN_COA_IN_USE` | P1 |
| TC-FIN-027 | FR-FIN-006 | Nonaktifkan akun beranak | Akun punya anak aktif | PATCH nonaktif | 409 `FIN_COA_HAS_CHILDREN` | P2 |
| TC-FIN-028 | FR-FIN-006 | Posting ke akun induk | Akun `1-0000` non-postable | Buat transaksi dengan COA tersebut | 422 `FIN_COA_NOT_POSTABLE` | P1 |
| TC-FIN-029 | FR-FIN-006 | Akun sistem dilindungi | `1-1000` is_system | PATCH nonaktif | 422 `FIN_COA_IMMUTABLE` | P2 |
| TC-FIN-030 | FR-FIN-006 | Pohon COA terurut | Seed lengkap | GET `tree=true` | Hierarki dan urutan kode benar | P2 |

## 3. Kategori transaksi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-031 | FR-FIN-005 | Buat kategori pendapatan | COA REVENUE | POST kategori | 201 | P1 |
| TC-FIN-032 | FR-FIN-005 | COA tidak cocok | COA EXPENSE | POST kategori INCOME | 422 `FIN_COA_TYPE_MISMATCH` | P1 |
| TC-FIN-033 | FR-FIN-005 | Kode duplikat | `PERSEMBAHAN` ada | POST kode sama | 409 `FIN_CATEGORY_CODE_DUPLICATE` | P2 |
| TC-FIN-034 | FR-FIN-005 | Ubah jenis setelah posted | Kategori dipakai transaksi posted | PATCH `type` | 422 `FIN_CATEGORY_TYPE_IMMUTABLE` | P1 |
| TC-FIN-035 | FR-FIN-005 | Nonaktifkan kategori dipakai draft | Ada transaksi `DRAFT` | PATCH nonaktif | 409 `FIN_CATEGORY_IN_USE` | P2 |
| TC-FIN-036 | FR-FIN-005 | Nonaktifkan kategori tak terpakai | Kategori baru | PATCH nonaktif | 200, tidak muncul di form baru | P2 |
| TC-FIN-037 | FR-FIN-005 | Kategori nonaktif dipakai transaksi | Kategori nonaktif | POST transaksi | 422 `FIN_CATEGORY_INACTIVE` | P1 |

## 4. Transaksi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-040 | FR-FIN-002 | Buat transaksi pendapatan | Akun + kategori aktif | POST transaksi | 201 `DRAFT`, nomor `TRX-YYYY-000001` | P1 |
| TC-FIN-041 | FR-FIN-002 | Buat transaksi beban | — | POST `EXPENSE` | 201 | P1 |
| TC-FIN-042 | FR-FIN-002 | Nominal nol | — | POST `amount=0` | 422 `FIN_AMOUNT_INVALID` | P1 |
| TC-FIN-043 | FR-FIN-002 | Nominal negatif | — | POST `amount=-1` | 422 `FIN_AMOUNT_INVALID` | P1 |
| TC-FIN-044 | FR-FIN-002 | Nominal melebihi batas | — | POST `1000000000000` | 422 `FIN_AMOUNT_INVALID` | P3 |
| TC-FIN-045 | FR-FIN-002 | Tanggal masa depan | — | POST tanggal besok | 422 `FIN_DATE_FUTURE` | P1 |
| TC-FIN-046 | FR-FIN-002 | Periode tertutup | Periode November `CLOSED` | POST tanggal 10 November | 409 `FIN_PERIOD_CLOSED` | P1 |
| TC-FIN-047 | FR-FIN-002 | Jenis kategori tidak cocok | Kategori INCOME | POST `EXPENSE` | 422 `FIN_CATEGORY_TYPE_MISMATCH` | P1 |
| TC-FIN-048 | FR-FIN-002 | Referensi duplikat | Ref `X` ada pada akun | POST ref sama | 409 `FIN_REFERENCE_DUPLICATE` | P1 |
| TC-FIN-049 | FR-FIN-002 | Referensi sama beda akun | Ref `X` di akun A | POST ref `X` di akun B | 201 | P2 |
| TC-FIN-050 | FR-FIN-002 | Deskripsi < 5 karakter | — | POST `abc` | 422 `VALIDATION_ERROR` | P2 |
| TC-FIN-051 | FR-FIN-002 | Edit transaksi draft | `DRAFT` | PATCH nominal | 200, nilai berubah | P1 |
| TC-FIN-052 | FR-FIN-002 | Edit transaksi submitted | `SUBMITTED` | PATCH | 409 `FIN_TRANSACTION_LOCKED` | P1 |
| TC-FIN-053 | FR-FIN-002 | Hapus transaksi draft | `DRAFT` | DELETE | 204, soft deleted, tidak muncul di list | P2 |
| TC-FIN-054 | FR-FIN-002 | Hapus transaksi posted | `POSTED` | DELETE | 409 `FIN_TRANSACTION_LOCKED` | P1 |
| TC-FIN-055 | FR-FIN-002 | BK membuat transaksi komisi lain | Login BK A | POST akun komisi B | 403 `FIN_SCOPE_DENIED` | P1 |
| TC-FIN-056 | FR-FIN-002 | Idempotency key sama body sama | Key `K1` | POST dua kali | Respons pertama dikembalikan, satu transaksi | P1 |
| TC-FIN-057 | FR-FIN-002 | Idempotency key beda body | Key `K1` dipakai | POST body berbeda | 409 `IDEMPOTENCY_KEY_REUSED` | P2 |
| TC-FIN-058 | FR-FIN-002 | Stale update | `expectedUpdatedAt` lama | PATCH | 409 `FIN_STALE_DATA` | P2 |
| TC-FIN-059 | FR-FIN-002 | Nomor unik paralel | Dua request create bersamaan | Kirim paralel | Dua nomor berbeda | P1 |

## 5. Workflow verifikasi dan approval

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-060 | FR-FIN-003 | Submit | `DRAFT` | POST submit | 200 `SUBMITTED` | P1 |
| TC-FIN-061 | FR-FIN-003 | Submit periode tertutup | `DRAFT` bertanggal periode tertutup | POST submit | 409 `FIN_PERIOD_CLOSED` | P1 |
| TC-FIN-062 | FR-FIN-003 | Verifikasi BK oleh BU | BK membuat transaksi | BU POST verify | `VERIFIED` | P1 |
| TC-FIN-063 | FR-FIN-003 | Verifikasi BU oleh AG | BU membuat transaksi | AG POST verify | `VERIFIED` | P1 |
| TC-FIN-064 | FR-FIN-003 | Verifikasi sendiri | Pembuat = BU | BU POST verify | 403 `FIN_SELF_VERIFICATION` | P1 |
| TC-FIN-065 | FR-FIN-003 | Super admin verifikasi sendiri | SA membuat (via override) | SA POST verify | 403 `FIN_SELF_VERIFICATION` | P1 |
| TC-FIN-066 | FR-FIN-003 | Return tanpa alasan | `SUBMITTED` | decision `RETURNED`, notes null | 422 `FIN_REVIEW_REASON_REQUIRED` | P1 |
| TC-FIN-067 | FR-FIN-003 | Return dengan alasan | `SUBMITTED` | Return + alasan 20 karakter | `DRAFT`, `lastReviewNote` terisi | P1 |
| TC-FIN-068 | FR-FIN-003 | Reject dengan alasan | `SUBMITTED` | Reject + alasan | `DRAFT` | P1 |
| TC-FIN-069 | FR-FIN-003 | Ajukan ulang setelah return | `DRAFT` hasil return | Edit + submit | `SUBMITTED` lagi | P1 |
| TC-FIN-070 | FR-FIN-003 | Approve di bawah ambang | `VERIFIED`, Rp 4.999.999 | POST approve | 422 `FIN_APPROVAL_NOT_REQUIRED` | P1 |
| TC-FIN-071 | FR-FIN-003 | Approve tepat ambang | `VERIFIED`, Rp 5.000.000 | KM approve | `APPROVED` | P1 |
| TC-FIN-072 | FR-FIN-003 | Approve oleh AG di atas ambang | `VERIFIED`, Rp 6.000.000 | AG approve | 403 `FIN_APPROVER_NOT_AUTHORIZED` | P1 |
| TC-FIN-073 | FR-FIN-003 | Approver = verifikator | Verifikator BU juga KM | Approve | 403 `FIN_SELF_APPROVAL` | P1 |
| TC-FIN-074 | FR-FIN-003 | Approver = pembuat | Pembuat KM (tidak mungkin via UI) | Approve | 403 `FIN_SELF_APPROVAL` | P2 |
| TC-FIN-075 | FR-FIN-003 | Riwayat approval | Serangkaian aksi | GET detail | Timeline aktor/aksi/waktu lengkap | P1 |
| TC-FIN-076 | FR-FIN-003 | Approve sebelum verifikasi | `SUBMITTED` | Approve | 409 `FIN_INVALID_TRANSITION` | P2 |

## 6. Posting dan jurnal

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-080 | FR-FIN-008 | Posting transaksi kecil | `VERIFIED` Rp 1.000.000 | POST post | `POSTED`, jurnal dibuat | P1 |
| TC-FIN-081 | FR-FIN-008 | Posting transaksi besar belum approve | `VERIFIED` Rp 5.000.000 | POST post | 409 `FIN_APPROVAL_REQUIRED` | P1 |
| TC-FIN-082 | FR-FIN-008 | Posting transaksi approved | `APPROVED` Rp 5.000.000 | POST post | `POSTED` | P1 |
| TC-FIN-083 | FR-FIN-008 | Posting ganda | `POSTED` | POST post lagi | 409 `FIN_ALREADY_POSTED` | P1 |
| TC-FIN-084 | FR-FIN-008 | Posting paralel | Dua request post bersamaan | Kirim paralel | Satu sukses, satu 409, satu jurnal | P1 |
| TC-FIN-085 | FR-FIN-008 | Saldo tidak cukup | Saldo 100.000, beban 200.000 | Posting | 409 `FIN_INSUFFICIENT_BALANCE`, tidak ada jurnal | P1 |
| TC-FIN-086 | FR-FIN-007 | Jurnal pendapatan | Transaksi INCOME | Posting | Debit kas, kredit COA pendapatan | P1 |
| TC-FIN-087 | FR-FIN-007 | Jurnal beban | Transaksi EXPENSE | Posting | Debit COA beban, kredit kas | P1 |
| TC-FIN-088 | FR-FIN-007 | Jurnal seimbang | Transaksi apa pun | Posting | Total debit = total kredit | P1 |
| TC-FIN-089 | FR-FIN-007 | Jurnal immutable | Jurnal posted | PATCH/DELETE langsung | 405/409 `FIN_JOURNAL_LOCKED` | P1 |
| TC-FIN-090 | FR-FIN-007 | Posting idempoten per sumber | Transaksi posted | Ulangi posting | Tidak ada jurnal kedua | P1 |
| TC-FIN-091 | FR-FIN-007 | Jurnal gagal seimbang | Simulasi service | Posting | Rollback, status tetap | P2 |
| TC-FIN-092 | FR-FIN-007 | Nomor jurnal unik | Banyak posting | Cek nomor | Format `JRN-YYYY-NNNNNN`, unik | P2 |
| TC-FIN-093 | FR-FIN-007 | Akun non-postable | COA induk | Posting | 422 `FIN_COA_NOT_POSTABLE` | P2 |
| TC-FIN-094 | FR-FIN-008 | Posting setelah periode ditutup | Verified lalu periode ditutup | Posting | 409 `FIN_PERIOD_CLOSED` | P1 |

## 7. Koreksi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-100 | FR-FIN-004 | Buat reversal | Transaksi posted Rp 1.000.000 | POST reversal | 201 `DRAFT`, nominal sama, `correctionOfId` terisi | P1 |
| TC-FIN-101 | FR-FIN-004 | Reversal transaksi belum posted | `VERIFIED` | POST reversal | 409 `FIN_REVERSAL_NOT_ALLOWED` | P1 |
| TC-FIN-102 | FR-FIN-004 | Reversal kedua | Sudah ada reversal | POST reversal | 409 `FIN_REVERSAL_EXISTS` | P1 |
| TC-FIN-103 | FR-FIN-004 | Posting reversal | Reversal `VERIFIED` | Posting | Jurnal membalik debit/kredit; saldo neto 0 | P1 |
| TC-FIN-104 | FR-FIN-004 | Reversal besar butuh approval | Reversal Rp 6.000.000 | Posting sebelum approve | 409 `FIN_APPROVAL_REQUIRED` | P2 |
| TC-FIN-105 | FR-FIN-004 | Adjustment nominal beda | Transaksi posted | POST adjustment Rp 250.000 | 201 `DRAFT` | P1 |
| TC-FIN-106 | FR-FIN-004 | Adjustment tanpa referensi | — | POST adjustment tanpa id asli | 422 `FIN_CORRECTION_REFERENCE_REQUIRED` | P2 |
| TC-FIN-107 | FR-FIN-004 | Edit transaksi asli | `POSTED` | PATCH | 409 `FIN_TRANSACTION_LOCKED` | P1 |
| TC-FIN-108 | FR-FIN-004 | Koreksi di periode tertutup | Periode asli `CLOSED` | Buat reversal bertanggal periode itu | 409 `FIN_PERIOD_CLOSED` | P1 |
| TC-FIN-109 | FR-FIN-004 | Laporan neto | Transaksi + reversal posted | Laporan ringkasan | Pendapatan neto sesuai | P1 |
| TC-FIN-110 | FR-FIN-004 | Reversal dua kali paralel | Dua request reversal | Kirim paralel | Satu 201, satu 409 | P2 |
| TC-FIN-111 | FR-FIN-004 | Adjustment berkali-kali | Transaksi posted | Dua adjustment | Keduanya boleh | P2 |

## 8. Transfer

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-120 | FR-FIN-009 | Buat transfer | Dua akun aktif | POST transfer | 201 `DRAFT`, `TRF-...` | P1 |
| TC-FIN-121 | FR-FIN-009 | Akun sama | — | POST from = to | 422 `FIN_TRANSFER_SAME_ACCOUNT` | P1 |
| TC-FIN-122 | FR-FIN-009 | Saldo kurang | Saldo 100.000 | Transfer 200.000 | 409 `FIN_INSUFFICIENT_BALANCE` | P1 |
| TC-FIN-123 | FR-FIN-009 | Posting sebelum approval | `VERIFIED` | POST post | 409 `FIN_APPROVAL_REQUIRED` | P1 |
| TC-FIN-124 | FR-FIN-009 | Approval transfer kecil | Rp 50.000 `VERIFIED` | AG/KM approve | `APPROVED` | P1 |
| TC-FIN-125 | FR-FIN-009 | Posting transfer | `APPROVED` | POST post | `POSTED`, jurnal debit tujuan/kredit sumber | P1 |
| TC-FIN-126 | FR-FIN-009 | Transfer tidak masuk pendapatan | Transfer posted | Laporan ringkasan | Pendapatan/beban tidak berubah | P1 |
| TC-FIN-127 | FR-FIN-009 | Edit transfer posted | `POSTED` | PATCH | 409 `FIN_TRANSFER_LOCKED` | P1 |
| TC-FIN-128 | FR-FIN-009 | BK akses transfer | Login BK | GET transfer | 403 `FORBIDDEN` | P2 |
| TC-FIN-129 | FR-FIN-009 | Transfer paralel saldo sama | Dua transfer 80% saldo | Kirim paralel | Satu sukses, satu 409 | P2 |
| TC-FIN-130 | FR-FIN-009 | Transfer balik | Transfer posted | Buat transfer arah sebaliknya | Workflow penuh, saldo kembali | P2 |
| TC-FIN-131 | FR-FIN-009 | Verifikasi transfer oleh AG | BU membuat transfer `SUBMITTED` | AG verify | `VERIFIED` | P1 |
| TC-FIN-132 | FR-FIN-009 | AG approver setelah memverifikasi | AG sudah verifikasi transfer | AG approve | 403 `FIN_SELF_APPROVAL` | P1 |

## 9. Saldo awal

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-140 | FR-FIN-012 | Buat saldo awal | Akun baru, periode OPEN | POST Rp 2.000.000 | 201 `DRAFT` | P1 |
| TC-FIN-141 | FR-FIN-012 | Saldo awal ganda | Sudah ada untuk akun+periode | POST lagi | 409 `FIN_OPENING_BALANCE_EXISTS` | P1 |
| TC-FIN-142 | FR-FIN-012 | Verifikasi sendiri | Pembuat = verifikator | POST verify | 403 `FIN_SELF_VERIFICATION` | P1 |
| TC-FIN-143 | FR-FIN-012 | Verifikasi orang lain | `DRAFT` | Verifikator lain verify | `VERIFIED` | P1 |
| TC-FIN-144 | FR-FIN-012 | Posting saldo awal | `VERIFIED` | POST post | `POSTED`, debit kas/kredit `3-1000` | P1 |
| TC-FIN-145 | FR-FIN-012 | Posting sebelum verifikasi | `DRAFT` | POST post | 409 `FIN_INVALID_TRANSITION` | P1 |
| TC-FIN-146 | FR-FIN-012 | Saldo awal setelah jurnal | Akun punya jurnal posted sebelum periode | POST saldo awal | 409 `FIN_OPENING_BALANCE_LOCKED` | P1 |
| TC-FIN-147 | FR-FIN-012 | Saldo awal tidak dihitung pendapatan | Saldo awal posted | Laporan ringkasan | Pendapatan tidak bertambah | P1 |
| TC-FIN-148 | FR-FIN-012 | Periode tertutup | Periode `CLOSED` | POST saldo awal | 409 `FIN_PERIOD_CLOSED` | P2 |
| TC-FIN-149 | FR-FIN-012 | Nominal nol | Akun baru | POST amount 0 | 422 `FIN_AMOUNT_INVALID` | P2 |

## 10. Tutup buku

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-150 | FR-FIN-013 | Tutup periode bersih | Semua posted | POST close | `CLOSED` | P1 |
| TC-FIN-151 | FR-FIN-013 | Tutup dengan draft | Ada `DRAFT` | POST close | 409 `FIN_PERIOD_HAS_PENDING` | P1 |
| TC-FIN-152 | FR-FIN-013 | Tutup dengan verified | Ada `VERIFIED` | POST close | 409 `FIN_PERIOD_HAS_PENDING` | P1 |
| TC-FIN-153 | FR-FIN-013 | Tutup periode mendatang | — | POST close | 422 `FIN_PERIOD_FUTURE` | P2 |
| TC-FIN-154 | FR-FIN-013 | Tutup dua kali | `CLOSED` | POST close | 409 `FIN_PERIOD_ALREADY_CLOSED` | P1 |
| TC-FIN-155 | FR-FIN-013 | Transaksi baru di periode tertutup | `CLOSED` | POST transaksi | 409 `FIN_PERIOD_CLOSED` | P1 |
| TC-FIN-156 | FR-FIN-013 | Backdating | `CLOSED` | PATCH transaksi lama ke tanggal periode itu | 409 `FIN_PERIOD_CLOSED` | P1 |
| TC-FIN-157 | FR-FIN-013 | Reopen oleh BU | `CLOSED`, login BU | POST reopen | 403 `FIN_REOPEN_FORBIDDEN` | P1 |
| TC-FIN-158 | FR-FIN-013 | Reopen alasan pendek | Login SA | POST reopen alasan 10 karakter | 422 `FIN_REOPEN_REASON_REQUIRED` | P1 |
| TC-FIN-159 | FR-FIN-013 | Reopen valid | Login SA | POST reopen alasan 25 karakter | `REOPENED`, `reopen_reason` tersimpan | P1 |
| TC-FIN-160 | FR-FIN-013 | Transaksi saat reopened | `REOPENED` | POST transaksi | 201 | P1 |
| TC-FIN-161 | FR-FIN-013 | Tutup kembali | `REOPENED` bersih | POST close | `CLOSED` | P1 |
| TC-FIN-162 | FR-FIN-013 | Jurnal tidak berubah saat tutup | `CLOSED` | Bandingkan jurnal sebelum/sesudah | Tidak ada perubahan | P1 |
| TC-FIN-163 | FR-FIN-013 | Audit reopen | Reopen sukses | Cek audit log | `FINANCE_PERIOD_REOPENED` dengan alasan | P2 |

## 11. Import

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-170 | FR-FIN-010 | Preview 10 baris valid | Template benar | POST import | 201, `validRows=10` | P1 |
| TC-FIN-171 | FR-FIN-010 | Commit 10 baris | Batch valid | POST commit | 10 transaksi `DRAFT` | P1 |
| TC-FIN-172 | FR-FIN-010 | Commit dengan error | 1 baris error | POST commit | 422 `FIN_IMPORT_HAS_ERRORS`, 0 transaksi | P1 |
| TC-FIN-173 | FR-FIN-010 | Header salah | Kolom kurang | POST import | 422 `FIN_IMPORT_HEADER_INVALID` | P1 |
| TC-FIN-174 | FR-FIN-010 | Tipe file salah | `.exe` | POST import | 422 `FIN_IMPORT_TYPE_NOT_ALLOWED` | P1 |
| TC-FIN-175 | FR-FIN-010 | File > 5 MB | — | POST import | 422 `FIN_IMPORT_TOO_LARGE` | P2 |
| TC-FIN-176 | FR-FIN-010 | Baris > 1.000 | — | POST import | 422 `FIN_IMPORT_TOO_MANY_ROWS` | P2 |
| TC-FIN-177 | FR-FIN-010 | Referensi duplikat | Ref sudah ada | Preview | Baris error `FIN_REFERENCE_DUPLICATE` | P1 |
| TC-FIN-178 | FR-FIN-010 | BK impor akun lain | Login BK A | Import akun B | Baris error `FIN_SCOPE_DENIED` | P1 |
| TC-FIN-179 | FR-FIN-010 | Periode tertutup | Tanggal periode closed | Preview | Baris error `FIN_PERIOD_CLOSED` | P1 |
| TC-FIN-180 | FR-FIN-010 | Commit ganda | Sudah committed | POST commit lagi | 409 `FIN_IMPORT_ALREADY_COMMITTED` | P1 |
| TC-FIN-181 | FR-FIN-010 | Preview kedaluwarsa | Lewat 30 menit | POST commit | 409 `FIN_IMPORT_PREVIEW_EXPIRED` | P2 |
| TC-FIN-182 | FR-FIN-010 | Import tidak membuat posted | Commit | Cek status | Semua `DRAFT` | P1 |
| TC-FIN-183 | FR-FIN-010 | Commit atomik | Error muncul saat insert | Commit | Rollback semua baris | P1 |
| TC-FIN-184 | FR-FIN-010 | Download template | — | GET template | CSV/XLSX dengan header benar | P2 |

## 12. Laporan

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-190 | FR-FIN-011 | Ringkasan hanya posted | Ada draft/verified/approved/posted | GET summary | Hanya posted dihitung | P1 |
| TC-FIN-191 | FR-FIN-011 | Pending ditampilkan terpisah | Ada verified | GET summary | `pendingPosting` benar, tidak masuk total | P2 |
| TC-FIN-192 | FR-FIN-011 | Per akun | Dua akun | GET by-account | Saldo awal/debit/kredit/saldo akhir benar | P1 |
| TC-FIN-193 | FR-FIN-011 | Per kategori | Beberapa kategori | GET by-category | Agregat benar | P1 |
| TC-FIN-194 | FR-FIN-011 | Konsolidasi eliminasi transfer | Transfer posted | GET consolidated | Transfer tidak di pendapatan/beban | P1 |
| TC-FIN-195 | FR-FIN-011 | BK hanya komisi | Login BK A | GET summary | Hanya data A | P1 |
| TC-FIN-196 | FR-FIN-011 | BK pilih komisi B | Login BK A | `ministryId=B` | 403 `FIN_SCOPE_DENIED` | P1 |
| TC-FIN-197 | FR-FIN-011 | Rentang > 5 tahun | — | GET report | 422 `FIN_REPORT_RANGE_TOO_LONG` | P2 |
| TC-FIN-198 | FR-FIN-011 | Tanggal akhir < mulai | — | GET report | 422 `VALIDATION_ERROR` | P2 |
| TC-FIN-199 | FR-FIN-011 | Export CSV | Ada data | GET export | File CSV header + baris | P1 |
| TC-FIN-200 | FR-FIN-011 | Export XLSX | Ada data | GET export | File XLSX valid | P1 |
| TC-FIN-201 | FR-FIN-011 | Export tanpa permission | Role tanpa `reporting.export` | GET export | 403 | P1 |
| TC-FIN-202 | FR-FIN-011 | Export > 50.000 baris | Data besar | GET export | 422 `FIN_EXPORT_TOO_LARGE` | P3 |
| TC-FIN-203 | FR-FIN-011 | Data kosong | Tidak ada transaksi | GET summary | Total 0, state kosong | P2 |
| TC-FIN-204 | FR-FIN-011 | Reversal mengurangi laporan | Reversal posted | GET summary | Neto sesuai | P1 |

## 13. Keamanan, UI, dan aksesibilitas

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-FIN-210 | FR-FIN-002 | Tanpa session | — | GET transaksi | 401 `UNAUTHENTICATED` | P1 |
| TC-FIN-211 | FR-FIN-002 | Permission kurang | Role `pendeta` | GET transaksi | 403 `FORBIDDEN` | P1 |
| TC-FIN-212 | FR-FIN-001 | IDOR akun | BK A | GET akun B by id | 404/403 tanpa data | P1 |
| TC-FIN-213 | FR-FIN-002 | XSS deskripsi | — | Simpan `<script>` | Teks di-escape, tidak dieksekusi | P1 |
| TC-FIN-214 | FR-FIN-002 | Nominal desimal | — | Kirim `1000.5` | 422 `VALIDATION_ERROR` | P2 |
| TC-FIN-215 | FR-FIN-003 | Tombol verifikasi pembuat | Login pembuat | Buka detail | Tombol disabled + alasan | P1 |
| TC-FIN-216 | FR-FIN-003 | Tombol approve AG di atas ambang | Login AG, transaksi ≥ 5 juta | Buka detail | Tombol tidak tersedia/disabled dengan alasan | P1 |
| TC-FIN-217 | FR-FIN-008 | Modal posting | Transaksi verified | Klik Posting | Pratinjau jurnal dan saldo sebelum/sesudah tampil | P1 |
| TC-FIN-218 | FR-FIN-002 | Keyboard form | — | Tab melalui field | Urutan fokus logis, error terumumkan | P1 |
| TC-FIN-219 | FR-FIN-002 | Screen reader nominal | — | Fokus nominal | Terbaca "rupiah" dan nilai penuh | P2 |
| TC-FIN-226 | FR-FIN-011 | Mobile laporan | Viewport 375px | Buka laporan | Tabel dapat digeser/kartu, angka tidak terpotong | P2 |
| TC-FIN-220 | FR-FIN-013 | Konfirmasi tutup | Periode bersih | Klik Tutup | Modal ringkasan dan checkbox konfirmasi | P2 |
| TC-FIN-221 | FR-FIN-013 | Reopen konfirmasi ganda | Login SA | Buka ulang | Harus mengetik nama bulan | P2 |
| TC-FIN-222 | FR-FIN-010 | Dropzone keyboard | — | Tab ke dropzone | Tombol "Pilih berkas" dapat diaktifkan Enter/Space | P2 |
| TC-FIN-223 | FR-FIN-009 | Badge status tidak warna saja | — | Lihat badge | Teks status selalu ada | P2 |
| TC-FIN-224 | FR-FIN-001 | Scope banner BK | Login BK | Buka Keuangan | Banner "Anda melihat data Komisi ..." | P3 |
| TC-FIN-225 | FR-FIN-011 | Format nominal | — | Lihat tabel | `Rp 12.500.000`, rata kanan, `tabular-nums` | P2 |

## 14. Matriks cakupan

| Area | Test case | Catatan |
| :--- | :--- | :--- |
| Akun kas | TC-FIN-001..014 | Termasuk scope dan saldo |
| COA | TC-FIN-020..030 | Hierarki, immutability |
| Kategori | TC-FIN-031..037 | Tipe dan COA |
| Transaksi | TC-FIN-040..059 | Validasi, idempotensi, konkurensi |
| Workflow | TC-FIN-060..076 | Pemisahan tugas dan ambang |
| Posting/jurnal | TC-FIN-080..094 | Double-entry dan immutability |
| Koreksi | TC-FIN-100..111 | Reversal/adjustment |
| Transfer | TC-FIN-120..132 | BR-019 dan pemisahan tugas |
| Saldo awal | TC-FIN-140..149 | Ekuitas dan locking |
| Tutup buku | TC-FIN-150..163 | ADR-006 |
| Import | TC-FIN-170..184 | All-or-nothing |
| Laporan | TC-FIN-190..204 | Hanya posted |
| Keamanan/UI | TC-FIN-210..226 | Aksesibilitas dan permission |
