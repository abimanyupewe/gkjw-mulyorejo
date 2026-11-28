# Contact — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/contact` · **Terakhir diperbarui:** 2026-11-28

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `contact_messages` | Pesan dari form publik, status, metadata baca |
| `contact_replies` | Riwayat balasan email dan status pengiriman |

Rate limit disimpan di Redis, bukan di PostgreSQL.

```text
contact_messages 1 ─── n contact_replies
```

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `contact_status` | `NEW`, `IN_PROGRESS`, `RESOLVED`, `SPAM` |
| `contact_reply_status` | `QUEUED`, `SENT`, `FAILED` |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `contact_messages`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `name` | text | no | — | 2–100 |
| `email` | text | no | — | maks 120, lowercase/trim |
| `subject` | text | no | — | 5–150 |
| `message` | text | no | — | 20–2.000, teks polos |
| `status` | text | no | `NEW` | `contact_status` |
| `consent_at` | timestamptz | no | — | waktu persetujuan |
| `ip_hash` | char(64) | no | — | HMAC-SHA256 hex |
| `user_agent` | varchar(500) | yes | null | dipotong 500 |
| `first_read_at` | timestamptz | yes | null | |
| `first_read_by` | uuid | yes | null | FK `users.id` |
| `resolved_at` | timestamptz | yes | null | |
| `resolved_by` | uuid | yes | null | FK `users.id` |
| `spam_at` | timestamptz | yes | null | |
| `spam_by` | uuid | yes | null | FK `users.id` |
| `spam_reason` | text | yes | null | 5–300 |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `CHECK (status IN ('NEW','IN_PROGRESS','RESOLVED','SPAM'))`.
- `CHECK (char_length(name) BETWEEN 2 AND 100)`.
- `CHECK (char_length(email) BETWEEN 3 AND 120 AND email ~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$')`.
- `CHECK (char_length(subject) BETWEEN 5 AND 150)`.
- `CHECK (char_length(message) BETWEEN 20 AND 2000)`.
- `CHECK (ip_hash ~ '^[0-9a-f]{64}$')`.
- `CHECK (status <> 'SPAM' OR (spam_at IS NOT NULL AND spam_reason IS NOT NULL AND char_length(spam_reason) BETWEEN 5 AND 300))`.
- `CHECK (status <> 'RESOLVED' OR resolved_at IS NOT NULL)`.
- `CHECK (first_read_by IS NULL OR first_read_at IS NOT NULL)`.
- `CHECK (spam_by IS NULL OR spam_at IS NOT NULL)`.
- `CHECK (resolved_by IS NULL OR resolved_at IS NOT NULL)`.

Index:

- `(status, created_at DESC)` — daftar CMS.
- `(created_at DESC)` — default.
- `(lower(email), created_at DESC)` — investigasi/rate limit.
- `(ip_hash, created_at DESC)` — investigasi; tidak ditampilkan.
- `lower(name)`, `lower(email)`, `lower(subject)` dengan `pg_trgm`; pencarian isi memakai `message ILIKE`.
- `(first_read_at) WHERE first_read_at IS NULL` — badge belum dibaca.

Aturan:

- Tidak ada raw IP. `ip_hash = HMAC-SHA256(secret, normalized_ip)`.
- `message` disimpan apa adanya sebagai teks; HTML di-escape saat render.
- `first_read_at` diisi sekali saat detail pertama kali dibuka; tidak berubah saat dibuka lagi.
- Status `RESOLVED`/`SPAM` mengisi timestamp; membuka kembali mengosongkan timestamp terkait.
- Tidak ada soft delete dan tidak ada edit pesan.
- Hapus permanen: hapus `contact_replies` lalu `contact_messages` dalam satu transaksi. Tidak ada cascade otomatis.

## 4. `contact_replies`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `message_id` | uuid | no | — | FK `contact_messages.id` `RESTRICT` |
| `body` | text | no | — | 20–2.000, teks polos |
| `recipient_email` | text | no | — | snapshot email saat kirim |
| `status` | text | no | `QUEUED` | `QUEUED`/`SENT`/`FAILED` |
| `provider_message_id` | text | yes | null | ID Resend |
| `error_message` | text | yes | null | maks 500 |
| `attempts` | smallint | no | 0 | 0–3 |
| `created_by` | uuid | no | — | FK `users.id` |
| `created_at` | timestamptz | no | `now()` | |
| `sent_at` | timestamptz | yes | null | |
| `last_attempt_at` | timestamptz | yes | null | |

Constraint:

- `CHECK (char_length(body) BETWEEN 20 AND 2000)`.
- `CHECK (char_length(recipient_email) BETWEEN 3 AND 120)`.
- `CHECK (status IN ('QUEUED','SENT','FAILED'))`.
- `CHECK (attempts BETWEEN 0 AND 3)`.
- `CHECK (status <> 'SENT' OR (sent_at IS NOT NULL AND provider_message_id IS NOT NULL))`.
- `CHECK (status <> 'FAILED' OR error_message IS NOT NULL)`.
- `CHECK (provider_message_id IS NULL OR char_length(provider_message_id) <= 200)`.

Index: `(message_id, created_at DESC)`, `(status) WHERE status = 'FAILED'`.

Aturan:

- Body tidak boleh mengandung HTML; di-escape saat membentuk email.
- `recipient_email` snapshot; perubahan email pesan tidak memengaruhi balasan lama.
- Retry memakai baris yang sama, menaikkan `attempts`; maksimal 3.
- `SENT` berarti provider menerima email, bukan jaminan inbox.
- Balasan tidak dapat diedit atau dihapus terpisah; ikut terhapus saat pesan dihapus.

## 5. Rate limit Redis

| Key | Nilai | TTL |
| :--- | :--- | :--- |
| `contact:email:{sha256(email)}` | counter | 600 detik |
| `contact:ip:{ip_hash}` | counter | 600 detik |
| `contact:idem:{hash(key)}` | 1 | 600 detik |

- Email dinormalisasi `trim().toLowerCase()`.
- Counter dinaikkan atomik (`INCR` + `EXPIRE` pada nilai pertama).
- Jika Redis gagal, endpoint fail closed dengan 503; pesan tidak disimpan.
- Key tidak masuk log.

## 6. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| `contact_messages` | sampai dihapus manual oleh AG |
| `contact_replies` | mengikuti pesan |
| Audit log | 5 tahun |

Audit tidak menyimpan isi pesan, email, subjek, atau body balasan. Yang disimpan: `messageId`, aktor, waktu, status terakhir, dan kode error pengiriman.

## 7. Query CMS

```sql
SELECT id, name, email, subject, status, created_at, first_read_at,
       resolved_at, spam_at
FROM contact_messages
WHERE ($1::text[] IS NULL OR status = ANY($1))
  AND ($2::date IS NULL OR created_at >= $2)
  AND ($3::date IS NULL OR created_at < $3 + INTERVAL '1 day')
  AND ($4::text IS NULL OR name ILIKE '%' || $4 || '%'
       OR email ILIKE '%' || $4 || '%'
       OR subject ILIKE '%' || $4 || '%'
       OR message ILIKE '%' || $4 || '%')
ORDER BY created_at DESC
LIMIT $5 OFFSET $6;
```

## 8. Migrasi

1. Buat `contact_messages`.
2. Buat `contact_replies` dengan FK `RESTRICT`.
3. Buat index status/tanggal dan pencarian.
4. Tidak ada seed pesan.
