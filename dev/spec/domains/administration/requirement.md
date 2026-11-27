# Administration — Requirement

Administrasi gerejawi: jenis, persyaratan, pencatatan, verifikasi, persetujuan, penerbitan nomor, dokumen, data historis, dan konfirmasi kematian.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/administration` · **Terakhir diperbarui:** 2026-11-27

## 1. Ringkasan

Domain ini mengelola permohonan dan pencatatan administrasi gerejawi: baptis, sidi, pernikahan, kematian, pindah jemaat, dan surat keterangan. Setiap jenis administrasi punya persyaratan yang dapat dikonfigurasi, alur verifikasi dan persetujuan, penerbitan nomor resmi, dokumen pendukung, serta arsip.

Batas domain:

- Data anggota dimiliki domain `members`. Domain ini menyimpan `subject_member_id` dan snapshot nama.
- Konfirmasi kematian memicu perubahan status anggota melalui use case `members.markDeceased`; penutupan keluarga dan komisi dilakukan domain `members` dalam transaksi yang sama.
- Berkas dokumen disimpan di object storage privat; domain ini menyimpan metadata dan signed URL diterbitkan saat unduh.
- Notifikasi status administrasi dikirim melalui domain `notifications`.
- Keuangan administrasi (biaya surat) tidak termasuk MVP.

## 2. Aktor dan permission

| Aksi | Permission | Role bawaan |
| :--- | :--- | :--- |
| Melihat administrasi dan riwayat | `administration.read` | admin_gereja, pendeta, ketua_majelis, sekretaris, pelayan_duka |
| Membuat administrasi, mengunggah dokumen, memperbaiki yang ditolak | `administration.create` | admin_gereja, sekretaris, pelayan_duka |
| Memverifikasi kelengkapan | `administration.verify` | admin_gereja, sekretaris |
| Menyetujui | `administration.approve` | admin_gereja, pendeta |
| Menerbitkan nomor, mengarsipkan dokumen | `administration.issue` | admin_gereja, sekretaris |
| Mengelola jenis dan persyaratan | `administration.type.manage` | admin_gereja |
| Konfirmasi kematian | `administration.create` + `members.status.deceased.confirm` | admin_gereja, sekretaris, pelayan_duka |

Aturan pemisahan tugas:

- Pemverifikasi tidak boleh orang yang membuat administrasi → `ADM_SELF_VERIFY`.
- Penyetuju tidak boleh orang yang membuat atau memverifikasi → `ADM_SELF_APPROVE`.
- `super_admin` tetap tunduk pada pemisahan tugas untuk alasan audit.

## 3. Functional requirements

### FR-ADM-001 — Administration Types and Requirements

**Aktor:** admin_gereja · **Permission:** `administration.type.manage` · **Priority:** Must

**Alur utama (jenis):**

1. Pelaku membuka `/cms/administration/types`.
2. Sistem menampilkan daftar jenis: kode, nama, jumlah persyaratan, jumlah administrasi, status.
3. Pelaku membuat atau mengubah jenis, atau menonaktifkannya.
4. Sistem mencatat `ADMINISTRATION_TYPE_CREATED`, `ADMINISTRATION_TYPE_UPDATED`, `ADMINISTRATION_TYPE_DEACTIVATED`.

**Alur utama (persyaratan):**

1. Pada detail jenis, pelaku menambah persyaratan: kode, nama, deskripsi, wajib/tidak, butuh dokumen, urutan.
2. Persyaratan dapat diubah selama belum ada administrasi berjalan yang memakainya; bila sudah ada, perubahan hanya berlaku untuk administrasi baru (versi persyaratan disalin saat administrasi dibuat).
3. Sistem mencatat `ADMINISTRATION_REQUIREMENT_CREATED` dan `ADMINISTRATION_REQUIREMENT_UPDATED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Kode jenis duplikat | HTTP 409 `ADM_TYPE_CODE_DUPLICATE` |
| Kode jenis diubah setelah dipakai | HTTP 422 `ADM_TYPE_CODE_IMMUTABLE` |
| Menonaktifkan jenis yang punya administrasi aktif | HTTP 409 `ADM_TYPE_IN_USE` |
| Menghapus jenis | Tidak tersedia |
| Kode persyaratan duplikat dalam jenis | HTTP 409 `ADM_REQUIREMENT_CODE_DUPLICATE` |
| Menghapus persyaratan yang sudah disalin ke administrasi | Diizinkan hanya sebagai nonaktif; data historis tetap |
| Persyaratan wajib tanpa dokumen dan tanpa teks | Diizinkan; penyelesaian cukup dicentang |

**Validasi jenis:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 2–30, `^[A-Z][A-Z0-9_]{1,29}$`, unik, immutable setelah dipakai | `Kode jenis 2–30 karakter huruf kapital, angka, atau garis bawah.` / `Kode jenis sudah dipakai.` / `Kode jenis tidak dapat diubah.` |
| `name` | string | ya | 2–100 | `Nama jenis wajib diisi.` |
| `description` | string | tidak | maks 500 | `Deskripsi maksimal 500 karakter.` |
| `requiresNumber` | boolean | tidak | default true | — |
| `sortOrder` | integer | tidak | 0–999 | `Urutan tampilan 0–999.` |

**Validasi persyaratan:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `code` | string | ya | 2–30, unik per jenis | `Kode persyaratan sudah dipakai pada jenis ini.` |
| `name` | string | ya | 2–150 | `Nama persyaratan wajib diisi.` |
| `description` | string | tidak | maks 500 | `Deskripsi maksimal 500 karakter.` |
| `isMandatory` | boolean | ya | default true | — |
| `requiresDocument` | boolean | tidak | default false | — |
| `sortOrder` | integer | tidak | 0–999 | — |

**Data awal jenis:** `BAPTIS`, `SIDI`, `PERNIKAHAN`, `KEMATIAN`, `PINDAH_MASUK`, `PINDAH_KELUAR`, `SURAT_KETERANGAN`.

**Acceptance criteria:**

- Given jenis `BAPTIS` dibuat dengan 3 persyaratan wajib, When administrasi baptis dibuat, Then 3 persyaratan tersalin sebagai submissions.
- Given jenis dipakai administrasi aktif, When dinonaktifkan, Then 409.
- Given persyaratan diubah setelah ada administrasi, Then administrasi lama tetap memakai salinan persyaratan saat dibuat.
- Given kode jenis diubah, Then 422.

---

### FR-ADM-002 — Administration Records and Participants

**Aktor:** admin_gereja, sekretaris, pelayan_duka · **Permission:** `administration.create` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/administration` dan memilih "Tambah Administrasi".
2. Pelaku memilih jenis, subjek (anggota jemaat atau nama historis), tanggal kejadian, dan catatan.
3. Sistem menyalin persyaratan aktif jenis tersebut menjadi `administration_submissions`.
4. Sistem menyimpan administrasi `DRAFT` dengan `recorded_date` = hari ini.
5. Pelaku menambahkan peserta (pasangan, anak, orang tua, saksi) sesuai jenis.
6. Sistem mencatat `ADMINISTRATION_CREATED` dan `ADMINISTRATION_PARTICIPANT_ADDED`.

**Aturan subjek:**

- Untuk administrasi anggota (baptis, sidi, pernikahan, kematian, pindah), `subjectMemberId` wajib dan anggota harus `ACTIVE`; `subjectName` diambil sebagai snapshot.
- Untuk surat keterangan umum atau data historis, subjek boleh nama saja tanpa `memberId`.
- Subjek tidak dapat diganti setelah administrasi keluar dari `DRAFT`, kecuali kembali ke `DRAFT` lewat penolakan.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Jenis nonaktif | HTTP 422 `ADM_TYPE_INACTIVE` |
| Subjek anggota tidak `ACTIVE` | HTTP 422 `ADM_MEMBER_NOT_ACTIVE` |
| Tanggal kejadian di masa depan | HTTP 422 `ADM_EVENT_DATE_FUTURE` |
| Tanggal kejadian sebelum 1900-01-01 | HTTP 422 `ADM_EVENT_DATE_INVALID` |
| Jenis butuh anggota tetapi `memberId` kosong | HTTP 422 `ADM_SUBJECT_MEMBER_REQUIRED` |
| Mengubah jenis administrasi | HTTP 422 `ADM_TYPE_IMMUTABLE` |
| Menambah peserta pada administrasi yang sudah `SUBMITTED` | HTTP 409 `ADM_RECORD_LOCKED` |
| Peserta ganda (anggota sama, peran sama) | HTTP 409 `ADM_PARTICIPANT_DUPLICATE` |
| Menghapus administrasi | Tidak tersedia |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `typeId` | uuid | ya | jenis aktif, immutable setelah dibuat | `Jenis administrasi wajib dipilih.` / `Jenis administrasi tidak aktif.` |
| `subjectMemberId` | uuid | kondisional | anggota `ACTIVE` bila diisi | `Anggota tidak aktif.` |
| `subjectName` | string | ya | 2–100 | `Nama subjek wajib diisi.` |
| `eventDate` | date | ya | 1900-01-01 s.d. hari ini | `Tanggal kejadian tidak boleh melebihi hari ini.` |
| `recordedDate` | date | ya | default hari ini; ≥ 1900-01-01; ≤ hari ini | `Tanggal pencatatan tidak valid.` |
| `isHistorical` | boolean | tidak | default false; hanya boleh true bila `eventDate` < hari ini | `Data historis hanya untuk kejadian lampau.` |
| `notes` | string | tidak | maks 1.000 | `Catatan maksimal 1.000 karakter.` |
| `participant.memberId` | uuid | kondisional | anggota ada | `Anggota tidak ditemukan.` |
| `participant.name` | string | ya | 2–100; snapshot | `Nama peserta wajib diisi.` |
| `participant.role` | enum | ya | `SPOUSE`, `CHILD`, `PARENT`, `WITNESS`, `OTHER` | `Peran peserta wajib dipilih.` |
| `participant.notes` | string | tidak | maks 300 | `Catatan peserta maksimal 300 karakter.` |

**Aturan bisnis:** `subjectName` adalah snapshot; perubahan nama anggota tidak mengubah administrasi lama. Satu administrasi tidak dapat memiliki dua peserta dengan `memberId` dan peran sama.

**Audit event:** `ADMINISTRATION_CREATED`, `ADMINISTRATION_UPDATED`, `ADMINISTRATION_PARTICIPANT_ADDED`, `ADMINISTRATION_PARTICIPANT_REMOVED`.

**Acceptance criteria:**

- Given jenis baptis dengan 2 persyaratan, When administrasi dibuat, Then 2 submissions `belum selesai` dibuat.
- Given subjek bukan anggota aktif, Then 422.
- Given tanggal kejadian besok, Then 422.
- Given administrasi `SUBMITTED`, When menambah peserta, Then 409.
- Given peserta anggota sama dengan peran sama, Then 409.

---

### FR-ADM-003 — Administration Requirement Completion

**Aktor:** admin_gereja, sekretaris, pelayan_duka · **Permission:** `administration.create` · **Priority:** Must

**Alur utama:**

1. Pada detail administrasi `DRAFT`, pelaku membuka tab "Persyaratan".
2. Sistem menampilkan seluruh persyaratan yang disalin dari jenis: nama, wajib/tidak, butuh dokumen, status selesai, dokumen.
3. Pelaku menandai persyaratan selesai, mengunggah dokumen bila diperlukan, dan menambahkan catatan.
4. Sistem mencatat `ADMINISTRATION_REQUIREMENT_COMPLETED` atau `ADMINISTRATION_REQUIREMENT_REOPENED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Menandai selesai persyaratan yang butuh dokumen tanpa dokumen | HTTP 422 `ADM_REQUIREMENT_DOCUMENT_REQUIRED` |
| Dokumen yang dilampirkan bukan milik administrasi ini | HTTP 422 `ADM_DOCUMENT_MISMATCH` |
| Mengubah persyaratan setelah `SUBMITTED` | HTTP 409 `ADM_RECORD_LOCKED` |
| Membuka kembali persyaratan yang selesai saat `VERIFIED` | HTTP 409 `ADM_RECORD_LOCKED`; harus ditolak ke `DRAFT` dulu |
| Persyaratan tidak wajib yang belum selesai | Tidak menghalangi submit |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `isCompleted` | boolean | ya | — | — |
| `documentId` | uuid | kondisional | wajib bila `requiresDocument` | `Dokumen pendukung wajib diunggah.` |
| `notes` | string | tidak | maks 300 | `Catatan maksimal 300 karakter.` |

**Aturan bisnis:** kelengkapan submit dihitung dari seluruh persyaratan `is_mandatory = true` yang `is_completed = false`; bila ada, submit ditolak dengan daftar persyaratan yang kurang.

**Audit event:** `ADMINISTRATION_REQUIREMENT_COMPLETED`, `ADMINISTRATION_REQUIREMENT_REOPENED`.

**Acceptance criteria:**

- Given persyaratan wajib butuh dokumen, When dicentang tanpa dokumen, Then 422.
- Given seluruh persyaratan wajib selesai, When submit, Then berhasil.
- Given satu persyaratan wajib belum selesai, When submit, Then 422 dengan daftar kekurangan.
- Given administrasi `VERIFIED`, When membuka kembali persyaratan, Then 409.

---

### FR-ADM-004 — Administration Workflow

**Aktor:** verifikator, penyetuju, petugas penerbitan · **Permission:** `administration.verify`, `administration.approve`, `administration.issue` · **Priority:** Must

**Status dan transisi:**

| Dari | Aksi | Ke | Permission | Syarat |
| :--- | :--- | :--- | :--- | :--- |
| `DRAFT` | Submit | `SUBMITTED` | `administration.create` | Semua persyaratan wajib selesai |
| `SUBMITTED` | Verify | `VERIFIED` | `administration.verify` | Pelaku ≠ pembuat |
| `SUBMITTED` | Reject | `REJECTED` | `administration.verify` | Alasan wajib |
| `VERIFIED` | Approve | `APPROVED` | `administration.approve` | Pelaku ≠ pembuat dan ≠ pemverifikasi |
| `VERIFIED` | Reject | `REJECTED` | `administration.approve` | Alasan wajib |
| `APPROVED` | Issue | `ISSUED` | `administration.issue` | Nomor belum pernah terbit |
| `ISSUED` | Archive | `ARCHIVED` | `administration.issue` | — |
| `REJECTED` | Reopen | `DRAFT` | `administration.create` | Alasan wajib; data dapat diperbaiki |
| `ISSUED`/`ARCHIVED` | — | terminal | — | Perubahan data tidak diizinkan |

**Alur utama:**

1. Pelaku mengirim administrasi untuk verifikasi.
2. Verifikator memeriksa persyaratan dan dokumen; bila lengkap, status `VERIFIED`.
3. Penyetuju memeriksa dan menyetujui; status `APPROVED`.
4. Petugas penerbitan menerbitkan nomor resmi; status `ISSUED`.
5. Setelah dokumen diserahkan, administrasi diarsipkan; status `ARCHIVED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Submit dengan persyaratan kurang | HTTP 422 `ADM_REQUIREMENTS_INCOMPLETE` dengan `details` daftar persyaratan |
| Verifikator adalah pembuat | HTTP 403 `ADM_SELF_VERIFY` |
| Penyetuju adalah pembuat atau pemverifikasi | HTTP 403 `ADM_SELF_APPROVE` |
| Menolak tanpa alasan | HTTP 422 `ADM_REJECT_REASON_REQUIRED` |
| Menerbitkan saat belum `APPROVED` | HTTP 409 `ADM_INVALID_TRANSITION` |
| Menerbitkan dua kali | HTTP 409 `ADM_ALREADY_ISSUED` |
| Mengarsipkan sebelum `ISSUED` | HTTP 409 `ADM_INVALID_TRANSITION` |
| Membuka kembali selain dari `REJECTED` | HTTP 409 `ADM_INVALID_TRANSITION` |
| Mengubah data setelah `SUBMITTED` | HTTP 409 `ADM_RECORD_LOCKED` |

**Validasi aksi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `reason` | string | ya untuk reject/reopen | 10–300 | `Alasan wajib diisi, 10–300 karakter.` |
| `notes` | string | tidak | maks 500 | `Catatan maksimal 500 karakter.` |

**Aturan bisnis:**

- Setiap transisi dicatat di `administration_histories` (dari status, ke status, aktor, waktu, catatan).
- Nomor resmi hanya dibuat pada transisi `APPROVED → ISSUED`.
- Administrasi `ISSUED` tidak dapat diedit; koreksi data dilakukan lewat administrasi baru atau catatan arsip.
- Reject menyimpan `rejection_reason`; reopen menghapus alasan aktif tetapi riwayat tetap menyimpan.

**Audit event:** `ADMINISTRATION_SUBMITTED`, `ADMINISTRATION_VERIFIED`, `ADMINISTRATION_APPROVED`, `ADMINISTRATION_REJECTED`, `ADMINISTRATION_ISSUED`, `ADMINISTRATION_ARCHIVED`, `ADMINISTRATION_REOPENED`.

**Acceptance criteria:**

- Given persyaratan lengkap, When submit lalu verifikasi oleh orang berbeda, Then `VERIFIED`.
- Given verifikator mencoba memverifikasi miliknya sendiri, Then 403.
- Given penyetuju sama dengan pemverifikasi, Then 403.
- Given approved, When issue, Then nomor resmi terbentuk dan status `ISSUED`.
- Given issued, When mengubah field, Then 409.
- Given rejected lalu reopen dengan alasan, Then status `DRAFT` dan dapat diperbaiki.

---

### FR-ADM-005 — Administration Document and Number

**Aktor:** admin_gereja, sekretaris, pelayan_duka · **Permission:** `administration.create` (unggah), `administration.issue` (arsip) · **Priority:** Must

**Alur utama (dokumen):**

1. Pada tab "Dokumen", pelaku mengunggah berkas.
2. Sistem memvalidasi tipe MIME, ukuran, dan magic bytes.
3. Sistem menyimpan berkas ke object storage privat dengan nama acak.
4. Sistem menyimpan metadata: nama asli, tipe, ukuran, checksum, nomor dokumen (opsional), pengunggah.
5. Pelaku dapat mengunduh melalui signed URL berumur pendek; pelaku dapat mengarsipkan dokumen.
6. Sistem mencatat `ADMINISTRATION_DOCUMENT_UPLOADED` dan `ADMINISTRATION_DOCUMENT_ARCHIVED`.

**Alur utama (nomor):**

1. Saat penerbitan, sistem mengambil nomor urut global.
2. Format: `{seq:3}/{TYPE_CODE}/{BULAN_ROMAWI}/{TAHUN}` contoh `001/BAPTIS/XI/2026`.
3. Nomor disimpan unik dan tidak pernah dipakai ulang, termasuk bila administrasi dibatalkan setelah terbit (tidak ada pembatalan setelah terbit).
4. Nomor tampil di detail, dokumen cetak, dan pencarian.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Tipe berkas tidak diizinkan | HTTP 422 `ADM_DOCUMENT_TYPE_NOT_ALLOWED` |
| Ukuran > 10 MB | HTTP 422 `ADM_DOCUMENT_TOO_LARGE` |
| Magic bytes tidak cocok dengan MIME | HTTP 422 `ADM_DOCUMENT_INVALID_CONTENT` |
| Nama file kosong | HTTP 422 `VALIDATION_ERROR` |
| Unggah setelah `SUBMITTED` | HTTP 409 `ADM_RECORD_LOCKED`; dokumen hanya saat `DRAFT` |
| Mengarsipkan dokumen saat administrasi belum `ISSUED` | HTTP 409 `ADM_DOCUMENT_NOT_ARCHIVABLE` |
| Menghapus dokumen | Tidak tersedia; gunakan arsip |
| Nomor dokumen duplikat | HTTP 409 `ADM_DOCUMENT_NUMBER_DUPLICATE` |
| Nomor administrasi duplikat (race) | Transaksi gagal, dicoba ulang sekali, lalu 409 `ADM_NUMBER_CONFLICT` |

**Validasi unggahan:**

| Aturan | Nilai |
| :--- | :--- |
| MIME diizinkan | `application/pdf`, `image/jpeg`, `image/png` |
| Ukuran maksimum | 10 MB |
| Jumlah dokumen per administrasi | maks 20 |
| Nama file tersimpan | UUID + ekstensi sesuai MIME, bukan nama pengguna |
| Akses | signed URL 5 menit, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` |
| Malware scanning | tidak dilakukan (DEC-012), risiko diterima di ADR-012 |

**Validasi metadata dokumen:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `file` | binary | ya | allowlist, ≤ 10 MB | `Berkas tidak diizinkan.` / `Ukuran berkas maksimal 10 MB.` |
| `documentNumber` | string | tidak | maks 50, unik bila diisi | `Nomor dokumen maksimal 50 karakter.` / `Nomor dokumen sudah dipakai.` |
| `notes` | string | tidak | maks 300 | `Catatan maksimal 300 karakter.` |

**Aturan nomor:**

- Urutan memakai sequence global `administration_number_seq`; gap diperbolehkan dan tidak diisi ulang.
- Bulan Romawi mengikuti bulan penerbitan.
- Bila `requiresNumber = false`, penerbitan tetap boleh memberi nomor? Tidak: jenis tanpa nomor diterbitkan tanpa nomor dan `administration_number` null; aturan unik tetap.
- Nomor yang sudah terbit tidak dapat diubah.

**Acceptance criteria:**

- Given berkas PDF 2 MB, When diunggah, Then metadata tersimpan dan signed URL dapat diunduh.
- Given `.exe`, Then 422.
- Given PDF palsu berekstensi `.pdf`, Then 422 magic bytes.
- Given dua penerbitan paralel, Then nomor berbeda dan unik.
- Given dokumen diarsipkan, Then tidak tampil sebagai dokumen aktif tetapi metadata tetap.

---

### FR-ADM-006 — Historical Administration

**Aktor:** admin_gereja · **Permission:** `administration.create` + `administration.issue` · **Priority:** Must

**Alur utama:**

1. Pelaku memilih "Tambah Data Historis".
2. Pelaku mengisi jenis, subjek (boleh nama saja), tanggal kejadian, tanggal pencatatan, dan nomor resmi bila sudah ada.
3. Pelaku mencentang `isHistorical`.
4. Sistem menyimpan langsung sebagai `ARCHIVED` tanpa melewati verifikasi dan persetujuan, karena data sudah terjadi dan tercatat resmi.
5. Sistem mencatat `ADMINISTRATION_HISTORICAL_IMPORTED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| `eventDate` = hari ini atau masa depan | HTTP 422 `ADM_HISTORICAL_DATE_INVALID` |
| `recordedDate` < `eventDate` | HTTP 422 `ADM_RECORDED_BEFORE_EVENT` |
| Nomor resmi kosong | Nomor dibuat dari sequence dengan bulan/tahun `recordedDate` |
| Nomor resmi sudah dipakai | HTTP 409 `ADM_NUMBER_CONFLICT` |
| `isHistorical` diubah setelah tersimpan | HTTP 422 `ADM_HISTORICAL_IMMUTABLE` |
| Pelaku tanpa `administration.issue` | HTTP 403 |

**Validasi tambahan:** `administrationNumber` 1–50 karakter, format bebas (nomor lama gereja bisa berbeda format).

**Aturan bisnis:**

- Data historis dibedakan lewat `is_historical = true` dan badge di UI.
- Data historis tidak dapat diedit setelah tersimpan; koreksi dilakukan lewat catatan arsip atau data baru.
- Persyaratan tidak disalin untuk data historis.
- `event_date` dan `recorded_date` wajib berbeda konsep: kejadian vs pencatatan; `recorded_date` default hari ini.

**Audit event:** `ADMINISTRATION_HISTORICAL_IMPORTED`.

**Acceptance criteria:**

- Given data 2010 dengan nomor lama, When disimpan, Then status `ARCHIVED`, badge "Historis", nomor tersimpan.
- Given tanggal kejadian hari ini, Then 422.
- Given tanpa nomor, Then nomor dibuat sesuai `recordedDate`.
- Given data historis tersimpan, When diubah, Then 409.

---

### FR-ADM-007 — Death Confirmation

**Aktor:** admin_gereja, sekretaris, pelayan_duka · **Permission:** `administration.create` + `members.status.deceased.confirm` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka detail anggota atau administrasi kematian.
2. Pelaku memilih "Konfirmasi Kematian".
3. Pelaku mengisi tanggal kematian, saksi/keluarga yang mengonfirmasi, catatan, dan opsional menautkan administrasi kematian.
4. Sistem meminta konfirmasi ganda karena tindakan tidak dapat dibatalkan.
5. Sistem menyimpan `death_confirmations` dan memanggil `members.markDeceased(memberId, deathDate, actorId)`.
6. Domain `members` mengubah status menjadi `DECEASED` dan menutup keluarga serta komisi aktif dalam transaksi yang sama.
7. Sistem mencatat `DEATH_CONFIRMED`.

**Alur alternatif:**

| Kondisi | Perilaku sistem |
| :--- | :--- |
| Anggota sudah `DECEASED` | HTTP 409 `ADM_DEATH_ALREADY_CONFIRMED` |
| Anggota `TRANSFERRED` | HTTP 422 `ADM_MEMBER_NOT_ACTIVE` |
| Tanggal kematian di masa depan | HTTP 422 `ADM_DEATH_DATE_INVALID` |
| `administrationId` bukan jenis `KEMATIAN` | HTTP 422 `ADM_DEATH_RECORD_MISMATCH` |
| `administrationId` subjeknya berbeda | HTTP 422 `ADM_DEATH_RECORD_MISMATCH` |
| Transaksi `members.markDeceased` gagal | Seluruh transaksi rollback, tidak ada konfirmasi tersimpan |
| Konfirmasi ganda paralel | Satu berhasil, satu 409 |

**Validasi:**

| Field | Tipe | Wajib | Aturan | Pesan error |
| :--- | :--- | :--- | :--- | :--- |
| `memberId` | uuid | ya | anggota `ACTIVE` | `Anggota tidak aktif.` |
| `deathDate` | date | ya | 1900-01-01 s.d. hari ini, ≥ tanggal lahir anggota | `Tanggal kematian tidak valid.` |
| `confirmedByName` | string | ya | 2–100 | `Nama pengonfirmasi wajib diisi.` |
| `confirmedByRelation` | string | tidak | maks 100 | `Hubungan pengonfirmasi maksimal 100 karakter.` |
| `administrationId` | uuid | tidak | jenis `KEMATIAN`, subjek sama | `Administrasi kematian tidak sesuai.` |
| `notes` | string | tidak | maks 500 | `Catatan maksimal 500 karakter.` |
| `confirm` | boolean | ya | harus true | `Centang konfirmasi sebelum melanjutkan.` |

**Aturan bisnis:** konfirmasi kematian tidak dapat dibatalkan. Bila terjadi kesalahan, koreksi dilakukan lewat prosedur admin sistem dan audit khusus; tidak ada endpoint untuk mengembalikan status. `death_confirmations` unik per anggota.

**Audit event:** `DEATH_CONFIRMED` dengan `memberId`, `deathDate`, `administrationId`, `confirmedByName`.

**Acceptance criteria:**

- Given anggota aktif, When konfirmasi kematian valid, Then status anggota `DECEASED`, keluarga dan komisi ditutup, konfirmasi tersimpan.
- Given anggota sudah meninggal, Then 409.
- Given tanggal kematian besok, Then 422.
- Given administrasi kematian milik anggota lain, Then 422.
- Given konfirmasi ganda paralel, Then satu berhasil.
- Given transaksi anggota gagal, Then tidak ada baris `death_confirmations`.

## 4. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `ADM_TYPE_NOT_FOUND` | 404 | Jenis administrasi tidak ditemukan. |
| `ADM_TYPE_CODE_DUPLICATE` | 409 | Kode jenis sudah dipakai. |
| `ADM_TYPE_CODE_IMMUTABLE` | 422 | Kode jenis tidak dapat diubah. |
| `ADM_TYPE_IN_USE` | 409 | Jenis masih dipakai administrasi aktif. |
| `ADM_TYPE_INACTIVE` | 422 | Jenis administrasi tidak aktif. |
| `ADM_TYPE_IMMUTABLE` | 422 | Jenis administrasi tidak dapat diubah setelah dibuat. |
| `ADM_REQUIREMENT_CODE_DUPLICATE` | 409 | Kode persyaratan sudah dipakai pada jenis ini. |
| `ADM_RECORD_NOT_FOUND` | 404 | Administrasi tidak ditemukan. |
| `ADM_RECORD_LOCKED` | 409 | Administrasi tidak dapat diubah pada status ini. |
| `ADM_MEMBER_NOT_ACTIVE` | 422 | Anggota tidak aktif. |
| `ADM_SUBJECT_MEMBER_REQUIRED` | 422 | Jenis administrasi ini memerlukan anggota jemaat. |
| `ADM_EVENT_DATE_FUTURE` | 422 | Tanggal kejadian tidak boleh melebihi hari ini. |
| `ADM_EVENT_DATE_INVALID` | 422 | Tanggal kejadian tidak valid. |
| `ADM_RECORDED_BEFORE_EVENT` | 422 | Tanggal pencatatan tidak boleh sebelum tanggal kejadian. |
| `ADM_PARTICIPANT_DUPLICATE` | 409 | Peserta dengan peran ini sudah tercatat. |
| `ADM_REQUIREMENT_DOCUMENT_REQUIRED` | 422 | Dokumen pendukung wajib diunggah. |
| `ADM_DOCUMENT_MISMATCH` | 422 | Dokumen bukan milik administrasi ini. |
| `ADM_REQUIREMENTS_INCOMPLETE` | 422 | Persyaratan wajib belum lengkap. |
| `ADM_INVALID_TRANSITION` | 409 | Perubahan status tidak diizinkan. |
| `ADM_SELF_VERIFY` | 403 | Pembuat administrasi tidak dapat memverifikasi sendiri. |
| `ADM_SELF_APPROVE` | 403 | Penyetuju harus berbeda dari pembuat dan pemverifikasi. |
| `ADM_REJECT_REASON_REQUIRED` | 422 | Alasan penolakan wajib diisi. |
| `ADM_ALREADY_ISSUED` | 409 | Administrasi sudah diterbitkan. |
| `ADM_DOCUMENT_TYPE_NOT_ALLOWED` | 422 | Tipe berkas tidak diizinkan. |
| `ADM_DOCUMENT_TOO_LARGE` | 422 | Ukuran berkas maksimal 10 MB. |
| `ADM_DOCUMENT_INVALID_CONTENT` | 422 | Isi berkas tidak sesuai tipe yang dinyatakan. |
| `ADM_DOCUMENT_NOT_ARCHIVABLE` | 409 | Dokumen hanya dapat diarsipkan setelah administrasi diterbitkan. |
| `ADM_DOCUMENT_NUMBER_DUPLICATE` | 409 | Nomor dokumen sudah dipakai. |
| `ADM_NUMBER_CONFLICT` | 409 | Nomor administrasi bentrok, coba lagi. |
| `ADM_HISTORICAL_DATE_INVALID` | 422 | Data historis harus bertanggal lampau. |
| `ADM_HISTORICAL_IMMUTABLE` | 422 | Penanda data historis tidak dapat diubah. |
| `ADM_DEATH_ALREADY_CONFIRMED` | 409 | Kematian anggota sudah dikonfirmasi. |
| `ADM_DEATH_DATE_INVALID` | 422 | Tanggal kematian tidak valid. |
| `ADM_DEATH_RECORD_MISMATCH` | 422 | Administrasi kematian tidak sesuai dengan anggota. |

## 5. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-ADM-001 | FR-ADM-001 | `administration_types`, `administration_requirements` | `GET/POST/PATCH /administration/types` |
| FR-ADM-002 | FR-ADM-002 | `administrations`, `administration_participants` | `GET/POST/PATCH /administrations` |
| FR-ADM-003 | FR-ADM-003 | `administration_submissions` | `PATCH /administrations/:id/requirements/:submissionId` |
| FR-ADM-004 | FR-ADM-004 | `administrations`, `administration_histories` | `POST /administrations/:id/submit`, `verify`, `approve`, `reject`, `issue`, `archive`, `reopen` |
| FR-ADM-005 | FR-ADM-005 | `administration_documents` | `POST /administrations/:id/documents`, `POST .../:docId/archive`, `GET .../:docId/download` |
| FR-ADM-006 | FR-ADM-006 | `administrations` | `POST /administrations/historical` |
| FR-ADM-007 | FR-ADM-007 | `death_confirmations` | `POST /administration/death-confirmations` |
