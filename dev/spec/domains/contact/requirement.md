# Contact — Requirement

Form kontak publik, pengelolaan pesan, status, balasan email, rate limit, dan penghapusan permanen.

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/contact` · **Terakhir diperbarui:** 2026-11-28

## 1. Ringkasan

Form kontak publik mengirim pesan ke CMS. Pengelola dapat membaca, menandai status, membalas lewat email, dan menandai spam. Pesan hanya dapat dihapus permanen oleh `admin_gereja` dengan konfirmasi; audit tidak menyimpan isi pesan.

Batas domain:

- Bukan live chat; balasan lewat email.
- Bukan sistem tiket; tidak ada assignment atau SLA.
- Rate limit memakai Redis.
- IP tidak pernah disimpan mentah dan tidak ditampilkan di UI.

## 2. Aktor dan permission

| Aksi | Permission | Role |
| :--- | :--- | :--- |
| Mengirim form kontak | tanpa login | — |
| Melihat pesan | `contact.read` | AG, SEKR |
| Membalas pesan | `contact.reply` | AG, SEKR |
| Menandai spam / selesai / dalam proses | `contact.spam` | AG, SEKR |
| Menghapus permanen | `contact.delete` | AG |
| Melihat riwayat balasan | `contact.read` | AG, SEKR |

Catatan: `contact.spam` dipakai untuk semua perubahan status, bukan hanya spam. Penghapusan hanya AG dan selalu meminta konfirmasi.

## 3. Status

| Status | Arti | Balasan diizinkan |
| :--- | :--- | :--- |
| `NEW` | Baru masuk | Ya |
| `IN_PROGRESS` | Sedang ditangani | Ya |
| `RESOLVED` | Selesai | Ya; mengirim balasan membuka kembali ke `IN_PROGRESS` |
| `SPAM` | Spam | Tidak |

Transisi:

| Dari | Ke | Permission | Catatan |
| :--- | :--- | :--- | :--- |
| `NEW` | `IN_PROGRESS` | `contact.spam` | Otomatis saat dibalas |
| `NEW` | `RESOLVED` | `contact.spam` | — |
| `NEW` | `SPAM` | `contact.spam` | — |
| `IN_PROGRESS` | `RESOLVED` | `contact.spam` | — |
| `IN_PROGRESS` | `SPAM` | `contact.spam` | — |
| `RESOLVED` | `IN_PROGRESS` | `contact.spam` | Buka kembali |
| `SPAM` | `NEW` | `contact.spam` | Bukan spam |
| status apa pun | dihapus | `contact.delete` | Permanen |

## 4. Functional requirements

### FR-CON-001 — Public Contact Form

**Aktor:** pengunjung · **Priority:** Must

**Alur utama:**

1. Pengunjung membuka `/kontak`.
2. Mengisi nama, email, subjek, pesan, dan menyetujui pemrosesan data.
3. Sistem memvalidasi, memeriksa honeypot dan rate limit.
4. Sistem menyimpan pesan `NEW` dan mengembalikan respons generik.
5. Sistem mencatat `CONTACT_MESSAGE_RECEIVED` tanpa isi pesan.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `name` | 2–100 | `Nama wajib diisi (2–100 karakter).` |
| `email` | email valid, maks 120 | `Email tidak valid.` |
| `subject` | 5–150 | `Subjek wajib diisi (5–150 karakter).` |
| `message` | 20–2.000 | `Pesan wajib diisi (20–2.000 karakter).` |
| `consent` | wajib true | `Persetujuan pemrosesan data wajib dicentang.` |
| `website` (honeypot) | harus kosong | — |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Honeypot terisi | 202 generik; pesan dibuang; tidak disimpan |
| Rate limit email | 429 `CONTACT_RATE_LIMITED` setelah 3/10 menit |
| Rate limit IP | 429 setelah 10/10 menit |
| Email sama, subjek berbeda | Tetap dihitung ke batas email |
| Nama/email berisi HTML | Disimpan sebagai teks; di-escape saat render |
| Lampiran | Tidak didukung |
| JavaScript mati | Form tetap dapat dikirim (progressive enhancement) |
| Pengiriman ganda cepat | Idempotency key klien mencegah duplikat 10 menit |

**Aturan bisnis:** respons sukses selalu `202` generik tanpa id agar tidak dapat enumerasi. `consentAt` disimpan. IP di-hash HMAC-SHA256 dengan secret server; tidak ada IP mentah. User agent disimpan maks 500 karakter untuk troubleshooting. Pesan disimpan sebagai teks polos. Tidak ada CAPTCHA pada MVP; honeypot + rate limit + audit menjadi mitigasi (risiko dicatat).

**Audit:** `CONTACT_MESSAGE_RECEIVED` (id, waktu; tanpa isi), `CONTACT_RATE_LIMITED` (hash, tanpa isi).

**Acceptance criteria:**

- Given data valid, Then 202 dan pesan `NEW`.
- Given 4 kiriman email sama dalam 10 menit, Then 429.
- Given 11 kiriman IP sama dalam 10 menit, Then 429.
- Given honeypot terisi, Then 202 tetapi tidak ada baris.
- Given tanpa consent, Then 422.
- Given pesan 2.001 karakter, Then 422.

---

### FR-CON-002 — Contact Message Management

**Aktor:** admin_gereja, sekretaris · **Permission:** `contact.read`, `contact.spam` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka `/cms/contact`.
2. Sistem menampilkan daftar pesan dengan status dan tanggal.
3. Pelaku membuka detail; sistem menandai `firstReadAt` bila belum.
4. Pelaku mengubah status atau menandai spam.
5. Sistem menyimpan perubahan dan audit.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `status` | enum status | `Status tidak valid.` |
| `reason` | wajib untuk `SPAM`, 5–300 | `Alasan spam wajib diisi.` |
| `note` | opsional, maks 300 | `Catatan maksimal 300 karakter.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Dua pengelola membuka pesan | `firstReadAt` diisi oleh yang pertama |
| Status sama | Idempoten; tidak ada audit ganda |
| Spam tanpa alasan | 422 `CONTACT_SPAM_REASON_REQUIRED` |
| Buka kembali spam | Status `NEW`, `spamAt` dikosongkan |
| Pesan dihapus saat dibuka | 404 |
| Filter status | Multi-select |
| Pencarian | Nama, email, subjek, isi (maks 100) |

**Aturan bisnis:** status `SPAM` tidak menghapus pesan. `RESOLVED` mengisi `resolvedAt/by`; membuka kembali mengosongkan. `SPAM` mengisi `spamAt/by`. Histori status terlihat dari audit log dan timestamp; tidak ada tabel histori terpisah. Pesan tidak dapat diedit.

**Audit:** `CONTACT_MESSAGE_READ`, `CONTACT_STATUS_CHANGED`, `CONTACT_MARKED_SPAM`, `CONTACT_MARKED_RESOLVED`, `CONTACT_REOPENED`.

**Acceptance criteria:**

- Given pesan baru, When dibuka, Then `firstReadAt` terisi.
- Given status `RESOLVED`, Then `resolvedAt` terisi.
- Given spam, Then alasan wajib.
- Given buka kembali, Then status `NEW`.
- Given dua pembaca, Then timestamp pertama dipertahankan.

---

### FR-CON-003 — Contact Status and Filtering

**Aktor:** admin_gereja, sekretaris · **Permission:** `contact.read` · **Priority:** Must

**Alur utama:**

1. Pelaku memfilter daftar berdasarkan status, tanggal, atau pencarian.
2. Sistem menampilkan jumlah per status.
3. Pelaku dapat mengurutkan terbaru/terlama.

**Aturan:**

- Status yang didukung: `NEW`, `IN_PROGRESS`, `RESOLVED`, `SPAM`.
- Default urutan `createdAt DESC`.
- Filter tanggal inklusif.
- Pencarian case-insensitive.
- Jumlah per status dihitung dari seluruh data yang dapat diakses, bukan hanya halaman.
- Pesan `SPAM` tetap terlihat di CMS dengan badge merah.
- Tidak ada filter berdasarkan IP.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Tidak ada hasil | Empty state + Reset |
| Status tidak dikenal | 400 `VALIDATION_ERROR` |
| Halaman melebihi total | 404/redirect halaman terakhir |

**Acceptance criteria:** filter status benar; hitungan per status benar; pencarian mencakup isi; spam tetap terlihat; IP tidak muncul.

---

### FR-CON-004 — Email Reply

**Aktor:** admin_gereja, sekretaris · **Permission:** `contact.reply` · **Priority:** Must

**Alur utama:**

1. Pelaku membuka detail pesan non-spam.
2. Menulis balasan teks polos 20–2.000 karakter.
3. Sistem mengirim email via Resend ke alamat pengirim asli.
4. Sistem menyimpan balasan dengan status `QUEUED`, lalu `SENT` atau `FAILED`.
5. Bila pesan `NEW`, status menjadi `IN_PROGRESS`; bila `RESOLVED`, kembali `IN_PROGRESS`.
6. Riwayat balasan tampil di detail.

**Validasi:**

| Field | Aturan | Pesan |
| :--- | :--- | :--- |
| `body` | 20–2.000, teks polos | `Balasan wajib diisi (20–2.000 karakter).` |
| Pesan | status bukan `SPAM` | `Pesan spam tidak dapat dibalas.` |
| Email | masih valid | `Email penerima tidak valid.` |
| Rate limit | 20 balasan/jam per akun | `Terlalu banyak balasan. Coba lagi nanti.` |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Resend menolak | Balasan `FAILED`, error disimpan, pesan tidak berubah status |
| Resend menerima | `SENT`, `providerMessageId` disimpan |
| Retry balasan gagal | Maksimal 3 percobaan; body sama; audit |
| Balas pesan selesai | Status kembali `IN_PROGRESS` |
| Balas spam | 422 `CONTACT_SPAM_CANNOT_REPLY` |
| Email pengirim berubah | Memakai snapshot `recipientEmail` saat kirim |
| Body berisi HTML | Di-escape; email memakai template teks/HTML aman |
| Dua balasan paralel | Keduanya boleh; urut `createdAt` |

**Aturan bisnis:** balasan tidak mengubah isi pesan asli. Email menyertakan ringkasan pesan asli dan referensi id. Pengirim email memakai alamat `noreply@` yang dikonfigurasi deployment; `Reply-To` diarahkan ke email gereja. Status `SENT` berarti provider menerima, bukan pasti masuk inbox. Tidak ada lampiran.

**Audit:** `CONTACT_REPLY_SENT`, `CONTACT_REPLY_FAILED`, `CONTACT_REPLY_RETRIED`.

**Acceptance criteria:**

- Given balasan valid, Then email terkirim dan riwayat tersimpan.
- Given Resend gagal, Then `FAILED` dan dapat retry.
- Given spam, Then 422.
- Given pesan `RESOLVED`, Then kembali `IN_PROGRESS`.
- Given 4 retry, Then 422.

---

### FR-CON-005 — Contact Rate Limiting

**Aktor:** sistem · **Priority:** Must

**Aturan:**

| Kunci | Batas | Jendela |
| :--- | :--- | :--- |
| Email | 3 submission | 10 menit |
| IP hash | 10 submission | 10 menit |
| Idempotency key | 1 submission | 10 menit |

**Alur:**

1. Normalisasi email (lowercase, trim).
2. Hitung HMAC IP.
3. Periksa counter Redis.
4. Bila melewati batas, tolak 429 tanpa menyimpan.
5. Bila lolos, simpan dan increment counter.

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Redis tidak tersedia | Fail closed: 503 `SERVICE_UNAVAILABLE`; pesan tidak disimpan |
| Counter email dan IP dua-duanya lewat | 429; tidak menyimpan |
| Kiriman honeypot | Tidak dihitung? Tetap dihitung untuk mencegah probing |
| Email dengan plus alias | Dianggap berbeda; normalisasi hanya lowercase/trim |
| IP tidak diketahui | Gunakan `unknown` + rate limit global |
| Retry setelah 10 menit | Diizinkan |

**Aturan bisnis:** respons 429 generik `Terlalu banyak pengiriman. Coba lagi nanti.` Tidak membocorkan kunci mana yang terkena. Counter disimpan di Redis dengan TTL. Tidak ada raw IP di log.

**Audit:** `CONTACT_RATE_LIMITED` agregat per jam; tidak per request.

**Acceptance criteria:** 3 email lolos, ke-4 ditolak; 10 IP lolos, ke-11 ditolak; Redis down → 503; TTL reset setelah 10 menit.

---

### FR-CON-006 — Contact Message Deletion

**Aktor:** admin_gereja · **Permission:** `contact.delete` · **Priority:** Must

**Alur utama:**

1. AG membuka detail pesan.
2. Memilih \"Hapus Permanen\".
3. Dialog menjelaskan tindakan tidak dapat dibatalkan dan meminta konfirmasi teks `HAPUS`.
4. Sistem menghapus semua balasan lalu pesan dalam satu transaksi.
5. Sistem mencatat `CONTACT_MESSAGE_DELETED` tanpa isi, email, atau subjek.

**Validasi:**

| Hal | Aturan | Pesan |
| :--- | :--- | :--- |
| Permission | hanya `contact.delete` | 403 |
| Konfirmasi | `confirmText = "HAPUS"` | `Ketik HAPUS untuk mengonfirmasi.` |
| Pesan ada | belum dihapus | 404 |

**Alur alternatif:**

| Kondisi | Perilaku |
| :--- | :--- |
| Hapus pesan dengan balasan | Balasan ikut terhapus |
| Hapus spam | Diizinkan |
| Dua AG menghapus bersamaan | Satu sukses; satu 404 |
| Audit gagal | Transaksi dibatalkan; pesan tidak terhapus |
| Storage/email provider | Tidak ada penghapusan email yang sudah terkirim |

**Aturan bisnis:** hard delete, bukan soft delete. Audit hanya menyimpan `messageId`, aktor, waktu, dan status terakhir; tidak menyimpan nama, email, subjek, isi, atau balasan. Tidak ada pemulihan. Retensi pesan tidak otomatis pada MVP; penghapusan manual oleh AG.

**Audit:** `CONTACT_MESSAGE_DELETED`.

**Acceptance criteria:**

- Given konfirmasi benar, Then pesan dan balasan hilang.
- Given konfirmasi salah, Then 422.
- Given SEKR, Then 403.
- Given audit, Then tidak ada isi pesan.
- Given hapus berulang, Then 404.

## 5. Matriks error domain

| Kode | HTTP | Pesan |
| :--- | :--- | :--- |
| `CONTACT_NOT_FOUND` | 404 | Pesan tidak ditemukan. |
| `CONTACT_RATE_LIMITED` | 429 | Terlalu banyak pengiriman. Coba lagi nanti. |
| `CONTACT_SPAM_REASON_REQUIRED` | 422 | Alasan spam wajib diisi (5–300 karakter). |
| `CONTACT_SPAM_CANNOT_REPLY` | 422 | Pesan spam tidak dapat dibalas. |
| `CONTACT_REPLY_TOO_LONG` | 422 | Balasan maksimal 2.000 karakter. |
| `CONTACT_REPLY_RETRY_LIMIT` | 422 | Balasan sudah mencapai batas percobaan. |
| `CONTACT_REPLY_NOT_RETRYABLE` | 409 | Balasan tidak dapat dikirim ulang. |
| `CONTACT_CONSENT_REQUIRED` | 422 | Persetujuan pemrosesan data wajib dicentang. |
| `CONTACT_REPLY_FAILED` | 502 | Email gagal dikirim. Coba lagi. |
| `CONTACT_DELETE_CONFIRMATION` | 422 | Ketik HAPUS untuk mengonfirmasi. |
| `CONTACT_INVALID_TRANSITION` | 409 | Perubahan status tidak diizinkan. |
| `CONTACT_STALE_DATA` | 409 | Data sudah diubah pengguna lain. Muat ulang halaman. |

## 6. Traceability

| FR | SRS | Tabel | Endpoint |
| :--- | :--- | :--- | :--- |
| FR-CON-001 | FR-CON-001 | `contact_messages` | `POST /public/contact` |
| FR-CON-002 | FR-CON-002, FR-CON-003 | `contact_messages` | `/contact`, `/contact/:id/status` |
| FR-CON-003 | FR-CON-003 | `contact_messages` | `GET /contact` |
| FR-CON-004 | FR-CON-004 | `contact_replies` | `POST /contact/:id/replies` |
| FR-CON-005 | FR-CON-005 | Redis + `contact_messages` | `POST /public/contact` |
| FR-CON-006 | FR-CON-006 | `contact_messages`, `contact_replies` | `DELETE /contact/:id` |
