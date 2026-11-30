# Backup — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Backup manual

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-BCK-001 | FR-BCK-001 | Backup manual | SA | POST manual | 202, `PENDING` | P1 |
| TC-BCK-002 | FR-BCK-001 | Konfirmasi salah | — | POST `X` | 422 | P1 |
| TC-BCK-003 | FR-BCK-001 | Backup berjalan | Ada `RUNNING` | POST | 409 | P1 |
| TC-BCK-004 | FR-BCK-001 | Dua salinan | Worker sukses | Selesai | Dua file + `VERIFIED` | P1 |
| TC-BCK-005 | FR-BCK-001 | Salinan kedua gagal | Mock upload | Selesai | `COMPLETED` 1/2 + alert | P1 |
| TC-BCK-006 | FR-BCK-001 | Checksum mismatch | Mock | Verifikasi | `FAILED` corrupt | P1 |
| TC-BCK-007 | FR-BCK-001 | Provider gagal | Mock | Backup | `FAILED`, notifikasi | P1 |
| TC-BCK-008 | FR-BCK-001 | Timeout 4 jam | Mock | Backup | `FAILED` | P2 |
| TC-BCK-009 | FR-BCK-001 | Non-SA | AG | POST | 403 | P1 |
| TC-BCK-010 | FR-BCK-001 | Metadata | Sukses | Detail | Ukuran/checksum/lokasi | P2 |

## 2. Enkripsi dan histori

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-BCK-020 | FR-BCK-002 | File terenkripsi | Backup | Cek file | Bukan plaintext | P1 |
| TC-BCK-021 | FR-BCK-002 | Kunci terpisah | — | Cek storage | Tidak ada key | P1 |
| TC-BCK-022 | FR-BCK-002 | Key version | — | Detail | `keyVersion` | P2 |
| TC-BCK-023 | FR-BCK-002 | Key hilang | Mock secret | Restore | Gagal kunci | P2 |
| TC-BCK-024 | FR-BCK-003 | Histori | 3 backup | GET | 3 baris | P1 |
| TC-BCK-025 | FR-BCK-003 | Filter status | — | GET | Terfilter | P2 |
| TC-BCK-026 | FR-BCK-003 | Checksum tampil | — | Detail | 12 char + salin | P3 |
| TC-BCK-027 | FR-BCK-003 | Retensi bulanan | Backup monthly | Cek | Expires +12 bulan | P1 |
| TC-BCK-028 | FR-BCK-003 | Metadata expired | Expired | Buka | Metadata tetap | P2 |

## 3. Unduh dan hapus

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-BCK-030 | FR-BCK-004 | Unduh valid | `VERIFIED` | POST download | Signed URL 15 menit | P1 |
| TC-BCK-031 | FR-BCK-004 | Unduh expired | `EXPIRED` | POST | 410 | P2 |
| TC-BCK-032 | FR-BCK-004 | Unduh gagal | `FAILED` | POST | 409 | P1 |
| TC-BCK-033 | FR-BCK-004 | Salinan sekunder | — | Download secondary | URL valid | P2 |
| TC-BCK-034 | FR-BCK-004 | Audit unduh | — | Download | Audit | P2 |
| TC-BCK-035 | FR-BCK-008 | Hapus aman | 2 backup verified | DELETE | `EXPIRED` | P1 |
| TC-BCK-036 | FR-BCK-008 | Hapus terakhir | 1 backup verified | DELETE | 409 | P1 |
| TC-BCK-037 | FR-BCK-008 | Hapus bulanan terakhir | 1 monthly | DELETE | 409 | P1 |
| TC-BCK-038 | FR-BCK-008 | Konfirmasi hapus | — | DELETE `X` | 422 | P2 |
| TC-BCK-039 | FR-BCK-008 | Hapus saat running | `RUNNING` | DELETE | 409 | P2 |

## 4. Restore

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-BCK-040 | FR-BCK-005 | Ajukan restore | Backup verified | POST | 201 `REQUESTED` | P1 |
| TC-BCK-041 | FR-BCK-005 | Konfirmasi teks | — | POST `X` | 422 | P1 |
| TC-BCK-042 | FR-BCK-005 | Approver sama | SA sama | Confirm | 409 | P1 |
| TC-BCK-043 | FR-BCK-005 | Approver kedua | SA lain | Confirm | 202, maintenance | P1 |
| TC-BCK-044 | FR-BCK-005 | Restore produksi | — | Confirm | Maintenance + pre-backup | P1 |
| TC-BCK-045 | FR-BCK-005 | Restore staging | — | Confirm | Tanpa maintenance | P2 |
| TC-BCK-046 | FR-BCK-005 | Restore aktif | Ada restore | POST | 409 | P1 |
| TC-BCK-047 | FR-BCK-005 | Integritas gagal | Mock checksum | Validasi | `FAILED` | P1 |
| TC-BCK-048 | FR-BCK-005 | Selesai | Sukses | Validasi | `COMPLETED` | P1 |
| TC-BCK-049 | FR-BCK-005 | Gagal | Mock worker | Restore | `FAILED`, maintenance tetap | P1 |
| TC-BCK-050 | FR-BCK-005 | Batal | `REQUESTED` | Cancel | `CANCELLED` | P2 |
| TC-BCK-051 | FR-BCK-005 | Batal setelah confirm | `CONFIRMED` | Cancel | 409 | P2 |
| TC-BCK-052 | FR-BCK-005 | Approval hilang | Hanya 1 SA | Confirm | 409 | P2 |
| TC-BCK-053 | FR-BCK-005 | Audit restore | — | Restore | Audit lengkap | P1 |

## 5. Media/dokumen, notifikasi, UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-BCK-060 | FR-BCK-006 | Backup mingguan | Job | Jalankan | Media + dokumen | P1 |
| TC-BCK-061 | FR-BCK-006 | Manifest | — | Selesai | Manifest valid | P1 |
| TC-BCK-062 | FR-BCK-006 | Bucket down | Mock | Job | `FAILED` | P1 |
| TC-BCK-063 | FR-BCK-006 | File berubah | Incremental | Job | File disalin | P2 |
| TC-BCK-064 | FR-BCK-007 | Gagal backup | Mock | Job | SA+AG notif | P1 |
| TC-BCK-065 | FR-BCK-007 | Dedupe | Retry 3x | Job | Satu notif | P1 |
| TC-BCK-066 | FR-BCK-007 | Restore gagal | Mock | Restore | SA+AG notif | P1 |
| TC-BCK-067 | FR-BCK-005 | Maintenance banner | Active | Buka CMS | Banner | P2 |
| TC-BCK-068 | FR-BCK-005 | Maintenance publik | Active | Buka web | Halaman maintenance | P1 |
| TC-BCK-069 | FR-BCK-005 | Akhiri maintenance | Active | POST end | Nonaktif | P1 |
| TC-BCK-070 | FR-BCK-005 | Wizard mobile | 375 px | Buka | Satu kolom | P2 |
| TC-BCK-071 | FR-BCK-003 | Status kontras | — | Audit | ≥ 4,5:1 | P2 |
| TC-BCK-072 | FR-BCK-005 | Tanpa edit | SA | Detail | Tidak ada edit metadata | P2 |

## 6. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Backup manual | TC-BCK-001..010 |
| Enkripsi/histori | TC-BCK-020..028 |
| Unduh/hapus | TC-BCK-030..039 |
| Restore | TC-BCK-040..053 |
| Media/notifikasi/UI | TC-BCK-060..072 |
