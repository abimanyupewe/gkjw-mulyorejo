# Audit Log — Test Case

**Versi:** 0.1 · **Status:** Draft · **Referensi:** `requirement.md`, `api.md`, `ui.md`

## 1. Penulisan dan integritas

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUD-001 | FR-AUD-001 | Tulis event | — | `record` | Baris audit tersimpan | P1 |
| TC-AUD-002 | FR-AUD-001 | Metadata > 4 KB | Metadata besar | `record` | Dipotong + flag | P2 |
| TC-AUD-003 | FR-AUD-001 | Action invalid | — | `record` | 422 internal | P2 |
| TC-AUD-004 | FR-AUD-001 | Aktor sistem | Job | `record` | `actor_label=Sistem` | P2 |
| TC-AUD-005 | FR-AUD-001 | User dihapus | User dihapus | Baca audit | `actor_user_id` null, label tetap | P2 |
| TC-AUD-006 | FR-AUD-001 | Perubahan + audit | Member update | Commit | Keduanya ada | P1 |
| TC-AUD-007 | FR-AUD-001 | Audit gagal | Mock insert error | Member update | Transaksi rollback | P1 |
| TC-AUD-008 | FR-AUD-004 | Update audit | — | SQL update | Trigger error | P1 |
| TC-AUD-009 | FR-AUD-004 | Delete audit | — | SQL delete | Trigger error | P1 |
| TC-AUD-010 | FR-AUD-004 | Endpoint delete | — | DELETE API | 405 | P2 |
| TC-AUD-011 | FR-AUD-004 | Partisi bulan | Insert | Cek partisi | Masuk partisi bulan | P2 |
| TC-AUD-012 | FR-AUD-004 | Partisi default | Insert luar rentang | Cek | Default + alert | P3 |

## 2. Autentikasi

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUD-020 | FR-AUD-002 | Login sukses | — | Login | `AUTH_LOGIN_SUCCESS` | P1 |
| TC-AUD-021 | FR-AUD-002 | Login gagal | Password salah | Login | `FAILURE`, tanpa password | P1 |
| TC-AUD-022 | FR-AUD-002 | Akun tidak ada | — | Login | `INVALID_CREDENTIALS` | P1 |
| TC-AUD-023 | FR-AUD-002 | Akun terkunci | Locked | Login | Alasan `LOCKED` | P2 |
| TC-AUD-024 | FR-AUD-002 | Logout | Login | Logout | `AUTH_LOGOUT` | P1 |
| TC-AUD-025 | FR-AUD-002 | Reset password | — | Minta reset | Event tanpa token | P2 |
| TC-AUD-026 | FR-AUD-002 | Undangan | — | Undang | Event tanpa token | P2 |
| TC-AUD-027 | FR-AUD-002 | Identifier masking | Email `budi@x.com` | Login gagal | Tidak tampil mentah | P1 |

## 3. Perubahan data dan sensitif

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUD-030 | FR-AUD-003 | Satu field berubah | Member | Ubah nama | Satu baris change | P1 |
| TC-AUD-031 | FR-AUD-003 | Tidak ada perubahan | Member | Simpan sama | Tidak ada audit | P2 |
| TC-AUD-032 | FR-AUD-003 | NIK berubah | Member | Ubah NIK | Sensitif, tanpa nilai | P1 |
| TC-AUD-033 | FR-AUD-003 | Telepon berubah | Member | Ubah telepon | Sensitif | P1 |
| TC-AUD-034 | FR-AUD-003 | NIK dilihat | Member | Reveal NIK | Event tanpa NIK | P1 |
| TC-AUD-035 | FR-AUD-003 | Bulk 100 | 100 member | Bulk update | 100 audit | P2 |
| TC-AUD-036 | FR-AUD-003 | Bulk 101 | 101 member | Bulk update | 422 | P2 |
| TC-AUD-037 | FR-AUD-003 | Field > 2.000 | Catatan panjang | Update | Hash + ringkasan | P3 |
| TC-AUD-038 | FR-AUD-003 | Password | — | Ubah password | Tidak ada nilai | P1 |
| TC-AUD-039 | FR-AUD-003 | Status keuangan | Transaksi | POST | Status lama/baru | P1 |

## 4. Akses, filter, detail

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUD-040 | FR-AUD-005 | Daftar | AG | GET | 200 + meta | P1 |
| TC-AUD-041 | FR-AUD-005 | KM akses | KM | GET | 200 | P1 |
| TC-AUD-042 | FR-AUD-005 | SEKR akses | SEKR | GET | 403 | P1 |
| TC-AUD-043 | FR-AUD-005 | Filter action | — | GET action | Hanya action | P1 |
| TC-AUD-044 | FR-AUD-005 | Filter tanggal | — | 2 hari | Hanya rentang | P1 |
| TC-AUD-045 | FR-AUD-005 | Rentang > 1 tahun | — | GET | 422 | P2 |
| TC-AUD-046 | FR-AUD-005 | Detail | — | GET id | Changes tampil | P1 |
| TC-AUD-047 | FR-AUD-005 | Detail id salah | — | GET | 404 | P2 |
| TC-AUD-048 | FR-AUD-005 | Sensitif detail | NIK | GET | `••••`, bukan nilai | P1 |
| TC-AUD-049 | FR-AUD-005 | Akses tercatat | — | GET daftar | `VIEW` row | P1 |
| TC-AUD-050 | FR-AUD-005 | Akses kosong | 0 hasil | GET | Tidak ada akses | P3 |

## 5. Export, riwayat, UI

| ID | FR | Skenario | Precondition | Langkah | Expected | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-AUD-060 | FR-AUD-006 | Export CSV | AG | GET export | File CSV | P1 |
| TC-AUD-061 | FR-AUD-006 | Export XLSX | AG | GET export | File XLSX | P1 |
| TC-AUD-062 | FR-AUD-006 | > 10.000 | — | Export | 422 | P1 |
| TC-AUD-063 | FR-AUD-006 | KM export | KM | Export | 403 | P1 |
| TC-AUD-064 | FR-AUD-006 | Formula | Aktor `=x` | Export | Prefix `'` | P2 |
| TC-AUD-065 | FR-AUD-006 | Akses export | — | Export | `EXPORT` + audit | P1 |
| TC-AUD-066 | FR-AUD-007 | Riwayat akses | Ada akses | GET | Tampil | P2 |
| TC-AUD-067 | FR-AUD-007 | Riwayat tidak rekursif | — | Buka riwayat | Tidak ada akses baru | P2 |
| TC-AUD-068 | FR-AUD-006 | Gagal export | Mock error | Export | 500, tanpa akses sukses | P2 |
| TC-AUD-069 | FR-AUD-005 | Drawer Esc | — | Buka + Esc | Tertutup, fokus balik | P3 |
| TC-AUD-070 | FR-AUD-005 | Mobile tabel | 375 px | Buka | Kartu | P2 |
| TC-AUD-071 | FR-AUD-005 | Kontras badge | — | Audit | ≥ 4,5:1 | P2 |
| TC-AUD-072 | FR-AUD-005 | Tanpa tombol edit | AG | Buka | Tidak ada tambah/ubah/hapus | P2 |

## 6. Matriks cakupan

| Area | Test case |
| :--- | :--- |
| Penulisan/integritas | TC-AUD-001..012 |
| Autentikasi | TC-AUD-020..027 |
| Perubahan/sensitif | TC-AUD-030..039 |
| Akses/filter/detail | TC-AUD-040..050 |
| Export/riwayat/UI | TC-AUD-060..072 |
