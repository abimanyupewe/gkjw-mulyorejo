# Permission Matrix

Sumber kebenaran tunggal untuk permission CMS. Menggantikan DEC-008 yang masih `Open` di SRS §13.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-26

## 1. Aturan

1. Format permission: `module.action`, lowercase, titik sebagai pemisah.
2. Permission diperiksa di server pada use case, bukan hanya di UI.
3. `super_admin` memiliki seluruh permission secara implisit. Kolom role tidak perlu mencantumkan `SA`.
4. Daftar role di bawah memakai kode dari `roles.md`. Role yang tidak tercantum tidak punya permission tersebut.
5. Permission dengan tanda **†** bersifat sensitif: akses datanya dibatasi tambahan (lihat §4).
6. Penambahan permission baru wajib disertai perubahan di file ini dan di `api.md` domain terkait.

Kode role: `AG` admin_gereja, `PDT` pendeta, `KM` ketua_majelis, `WKM` wakil_ketua_majelis, `AM` anggota_majelis, `SEKR` sekretaris, `BU` bendahara_umum, `BK` bendahara_komisi, `DIA` diaken, `PDK` pelayan_duka, `KONTEN` pengelola_konten.

## 2. Pengguna dan akses

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `users.read` | Melihat daftar dan detail akun CMS | AG |
| `users.create` | Membuat akun dan mengirim invitation | AG |
| `users.update` | Mengubah data akun (nama, email) | AG |
| `users.activate` | Mengaktifkan akun | AG |
| `users.deactivate` | Menonaktifkan akun | AG |
| `users.role.assign` | Memberi dan mencabut role | AG |
| `users.login_history.read` | Melihat riwayat login pengguna | AG |
| `roles.read` | Melihat daftar role dan permission-nya | AG |
| `roles.manage` | Membuat, mengubah, menghapus role selain `super_admin` | — |

Catatan: `roles.manage` dan pemberian role `super_admin` hanya untuk `SA`.

## 3. Keanggotaan

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `members.read` | Melihat daftar dan detail anggota | AG, PDT, KM, WKM, AM, SEKR, DIA, PDK |
| `members.create` | Menambah anggota | AG, SEKR |
| `members.update` | Mengubah data anggota | AG, SEKR |
| `members.status.change` | Mengubah status selain `DECEASED` | AG, SEKR |
| `members.status.deceased.confirm` | Mengonfirmasi status `DECEASED` | AG, SEKR, PDK |
| `members.export` | Export data anggota | AG, SEKR |
| `members.nik.read` † | Melihat NIK lengkap | AG, SEKR |
| `members.photo.upload` | Upload dan ganti foto anggota | AG, SEKR |
| `families.read` | Melihat daftar dan detail keluarga | AG, PDT, KM, WKM, AM, SEKR, DIA, PDK |
| `families.create` | Membuat keluarga | AG, SEKR |
| `families.update` | Mengubah data keluarga | AG, SEKR |
| `families.member.assign` | Menambahkan anggota ke keluarga | AG, SEKR |
| `families.member.remove` | Mengeluarkan anggota dari keluarga | AG, SEKR |
| `families.export` | Export data keluarga | AG, SEKR |

## 4. Organisasi dan pelayanan

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `organization.read` | Melihat struktur organisasi dan periode | AG, PDT, KM, WKM, AM, SEKR |
| `organization.manage` | Mengelola periode, posisi, assignment | AG |
| `organization.publish` | Menentukan struktur yang tampil di website publik | AG |
| `ministries.read` | Melihat komisi dan keanggotaan | AG, PDT, KM, WKM, AM, SEKR, DIA |
| `ministries.manage` | Membuat dan mengubah komisi, posisi, periode | AG |
| `ministries.member.manage` | Menambah dan mengeluarkan anggota komisi | AG, SEKR |

## 5. Ibadah dan event

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `worship.read` | Melihat jadwal ibadah | AG, PDT, KM, WKM, AM, SEKR, DIA, PDK |
| `worship.manage` | Membuat dan merevisi jadwal, petugas | AG, PDT |
| `worship.attendance.record` | Mencatat rekap kehadiran | AG, PDT, SEKR |
| `worship.publish` | Menampilkan jadwal di website publik | AG, PDT |
| `events.read` | Melihat event | AG, PDT, KM, WKM, AM, SEKR, DIA, KONTEN |
| `events.manage` | Membuat, mengubah, membatalkan event | AG, SEKR |
| `events.registration.manage` | Membuka dan menutup pendaftaran, kuota | AG, SEKR |
| `events.participant.manage` | Mengelola peserta dan statusnya | AG, SEKR |

## 6. Administrasi gerejawi

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `administration.read` | Melihat catatan administrasi | AG, PDT, KM, SEKR, PDK |
| `administration.create` | Mencatat administrasi baru | AG, SEKR, PDK |
| `administration.verify` | Memeriksa kelengkapan persyaratan | AG, SEKR |
| `administration.approve` | Menyetujui administrasi | AG, PDT |
| `administration.issue` | Menerbitkan dokumen dan nomor | AG, SEKR |
| `administration.type.manage` | Mengelola jenis administrasi dan persyaratan | AG |

## 7. Keuangan

| Permission | Deskripsi | Role | Scope |
| :--- | :--- | :--- | :--- |
| `finance.read` | Melihat transaksi dan saldo | AG, KM, BU, BK | `all` / `commission` |
| `finance.create` | Membuat transaksi draft | BU, BK | `commission` untuk BK |
| `finance.verify` | Verifikasi transaksi | AG, BU | `all` |
| `finance.approve` | Approval kedua transaksi besar | AG, KM | `all` |
| `finance.post` | Posting transaksi ke jurnal | BU | `all` |
| `finance.transfer` | Transfer antarkas | BU | `all` |
| `finance.coa.manage` | Mengelola akun kas, kategori transaksi, dan Chart of Accounts | BU | `all` |
| `finance.import` | Import transaksi dari spreadsheet | BU, BK | `commission` untuk BK |
| `finance.report.read` | Laporan keuangan | AG, KM, BU, BK | `all` / `commission` |
| `finance.close` | Menutup periode | BU | `all` |
| `finance.reopen` | Membuka ulang periode tertutup | — | hanya `SA` |

Catatan separation of duties: pengguna dengan `finance.verify` tidak boleh memverifikasi transaksi yang ia buat. Sistem menolak dengan `FIN_SELF_VERIFICATION`.

Aturan ADR-015:

1. Bila `bendahara_umum` membuat transaksi, verifikasi dilakukan `admin_gereja`; `bendahara_umum` tidak boleh memverifikasi miliknya sendiri.
2. Transaksi ≥ Rp 5.000.000 memerlukan approval kedua dari `ketua_majelis` setelah verifikasi, dan approver harus berbeda dari pembuat serta pemverifikasi.
3. Transfer antarkas selalu memerlukan verifikasi dan satu approver lain yang bukan pembuat.
4. `super_admin` tidak dikecualikan dari aturan pemisahan tugas.

## 8. Konten publik

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `content.read` | Melihat konten | AG, KONTEN |
| `content.create` | Membuat konten | KONTEN |
| `content.update` | Mengubah konten | KONTEN |
| `content.publish` | Mempublikasikan dan menjadwalkan konten | AG, KONTEN |
| `content.archive` | Mengarsipkan konten | AG, KONTEN |
| `gallery.read` | Melihat galeri | AG, KONTEN |
| `gallery.upload` | Upload foto galeri | KONTEN |
| `gallery.update` | Mengubah metadata foto | KONTEN |
| `gallery.delete` | Menghapus foto galeri | AG, KONTEN |
| `faq.read` | Melihat FAQ | AG, KONTEN |
| `faq.manage` | Membuat dan mengubah FAQ | KONTEN |
| `faq.publish` | Mempublikasikan FAQ | AG, KONTEN |
| `website_config.read` | Melihat konfigurasi website | AG, KONTEN |
| `website_config.manage` | Mengubah navbar, footer, tema musiman, pengaturan situs | AG, KONTEN |

## 9. Dokumen, notifikasi, kontak

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `documents.read` | Melihat metadata dokumen di CMS | AG, PDT, KM, SEKR, BU |
| `documents.private.read` † | Mengunduh dokumen privat | AG, SEKR, BU |
| `documents.upload` | Upload dokumen | AG, SEKR |
| `documents.update` | Mengubah metadata dan versi dokumen | AG, SEKR |
| `documents.archive` | Mengarsipkan dan memulihkan dokumen | AG, SEKR |
| `documents.number.manage` | Mengelola format dan sequence nomor dokumen | AG |
| `notifications.read` | Melihat notifikasi miliknya | semua role CMS |
| `notifications.send` | Mengirim notifikasi manual | AG |
| `notifications.template.manage` | Mengelola template notifikasi | AG |
| `notifications.rules.manage` | Mengelola rule notifikasi | AG |
| `contact.read` | Melihat pesan kontak | AG, SEKR |
| `contact.reply` | Membalas pesan kontak | AG, SEKR |
| `contact.spam` | Menandai pesan sebagai spam | AG, SEKR |
| `contact.delete` † | Menghapus permanen pesan kontak | AG |

## 10. Laporan, audit, operasional

| Permission | Deskripsi | Role |
| :--- | :--- | :--- |
| `reporting.read` | Melihat laporan | AG, PDT, KM, WKM, SEKR, BU, BK, DIA, PDK |
| `reporting.export` | Export laporan | AG, PDT, KM, SEKR, BU, BK |
| `reporting.schedule` | Membuat laporan terjadwal | AG, BU |
| `audit_log.read` † | Melihat audit log | AG, KM |
| `audit_log.export` † | Export audit log | AG |
| `monitoring.read` | Melihat system error log | — |
| `monitoring.detail.read` † | Melihat stack trace | — |
| `backup.read` | Melihat riwayat backup | — |
| `backup.create` | Menjalankan backup manual | — |
| `backup.download` † | Mengunduh file backup | — |
| `backup.restore` † | Menjalankan restore | — |
| `backup.delete` † | Menghapus file backup dengan retention safeguard | — |

Semua permission bertanda "—" hanya dimiliki `SA`.

## 11. Data scope

| Scope | Arti | Penerapan |
| :--- | :--- | :--- |
| `all` | Seluruh data jemaat | Filter tidak dibatasi |
| `commission` | Data milik komisi yang ditugaskan | `user_scopes` menyimpan `commission_id`; query wajib menambahkan filter |
| `own` | Data milik pengguna sendiri | Dipakai untuk notifikasi dan riwayat login |

Aturan:

1. Scope hanya mempersempit, tidak pernah memperluas permission.
2. `commission` tanpa baris `user_scopes` berarti akses nol, bukan akses semua.
3. Scope diperiksa di repository atau query builder, bukan di komponen UI.
4. Perubahan scope dicatat di audit log.

## 12. Permission yang belum dipakai

Permission berikut dicadangkan dan belum diimplementasikan sampai domain terkait dibuat. Jangan dipakai di kode sebelum domainnya ada.

| Permission | Domain |
| :--- | :--- |
| `ministries.member.manage` | ministries |
| `worship.publish` | worship |
| `events.registration.manage` | events |
| `administration.type.manage` | administration |
| `finance.import` | finance |

## 13. Traceability

| Sumber | Status |
| :--- | :--- |
| SRS DEC-008 Detailed permission matrix | Ditutup oleh dokumen ini, ADR-008 |
| PRD §6.2 "hak akses action-based" | Dipenuhi |
| Security §5.4 Permission Model | Diperjelas dengan daftar konkret |
| SRS FR-AUTH-010 | Dipenuhi |
