# Notifications — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/notifications` · **Terakhir diperbarui:** 2026-11-28

## 1. Peta tabel

| Tabel | Fungsi |
| :--- | :--- |
| `notifications` | Satu baris per kejadian notifikasi yang sudah dirender |
| `notification_recipients` | Penerima per notifikasi + status baca |
| `notification_templates` | Template in-app/email |
| `notification_template_revisions` | Riwayat perubahan template (append-only) |
| `notification_rules` | Rule event → kanal/penerima |
| `notification_delivery_logs` | Status pengiriman per penerima per kanal |
| `notification_preferences` | Preferensi opsional per pengguna per event |

```text
notifications 1 ─── n notification_recipients 1 ─── n notification_delivery_logs
notifications n ─── 0..1 notification_templates
notification_templates 1 ─── n notification_template_revisions
notification_rules ─── event_type (logis)
notification_preferences ─── users (FK)
```

## 2. Enum

| Enum | Nilai |
| :--- | :--- |
| `notification_priority` | `NORMAL`, `CRITICAL` |
| `notification_channel` | `IN_APP`, `EMAIL` |
| `notification_delivery_status` | `PENDING`, `SENT`, `FAILED`, `SKIPPED` |
| `notification_recipient_type` | `ALL_CMS`, `ROLE`, `USERS`, `MANDATORY` |
| `notification_rule_event` | event kanonik pada requirement §4 |

Disimpan sebagai `TEXT` + `CHECK`.

## 3. `notifications`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `event_type` | text | no | — | event kanonik |
| `module` | text | no | — | `worship`, `events`, `backup`, dll |
| `entity_type` | text | yes | null | mis. `worship_schedule` |
| `entity_id` | uuid | yes | null | id entitas sumber |
| `title` | text | no | — | 3–150, sudah dirender |
| `body` | text | no | — | 10–2.000, teks polos |
| `link_url` | text | yes | null | `/...` atau `https://...` |
| `priority` | text | no | `NORMAL` | `NORMAL`/`CRITICAL` |
| `is_mandatory` | boolean | no | false | mengikuti event |
| `dedupe_key` | text | yes | null | unik; mis. `error:{fingerprint}:2026-11-28T08` |
| `dedupe_hits` | integer | no | 1 | jumlah kejadian yang di-dedupe |
| `template_id` | uuid | yes | null | FK `notification_templates.id` `SET NULL` |
| `created_by` | uuid | yes | null | FK `users.id` `SET NULL`; null = sistem |
| `created_at` | timestamptz | no | `now()` | |
| `expires_at` | timestamptz | yes | null | setelah lewat tidak tampil |

Constraint:

- `CHECK (char_length(title) BETWEEN 3 AND 150)`.
- `CHECK (char_length(body) BETWEEN 10 AND 2000)`.
- `CHECK (priority IN ('NORMAL','CRITICAL'))`.
- `CHECK (is_mandatory = false OR priority = 'CRITICAL')` — notifikasi wajib selalu kritikal.
- `CHECK (link_url IS NULL OR link_url LIKE '/%' OR link_url LIKE 'https://%')`.
- `CHECK (dedupe_hits >= 1)`.
- `UNIQUE (dedupe_key) WHERE dedupe_key IS NOT NULL`.

Index:

- `(created_at DESC)`.
- `(event_type, created_at DESC)`.
- `(module, created_at DESC)`.
- `(expires_at) WHERE expires_at IS NOT NULL`.

Dedupe:

- Service membuat kunci per aturan:
  - `backup_failed:{backup_cycle_id}`
  - `restore_failed:{restore_id}`
  - `error:{fingerprint}:{YYYY-MM-DD-HH}` (UTC)
  - `worship_updated:{schedule_id}:{YYYY-MM-DD-HH}`
  - `event_updated:{event_id}:{YYYY-MM-DD-HH}`
- Insert dengan `ON CONFLICT (dedupe_key) DO UPDATE SET dedupe_hits = dedupe_hits + 1`.
- Redis dipakai sebagai fast path; database unique menjadi sumber kebenaran.
- Kunci tidak boleh memuat data pribadi.

## 4. `notification_recipients`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `notification_id` | uuid | no | — | FK `notifications.id` `CASCADE` |
| `user_id` | uuid | yes | null | FK `users.id` `SET NULL` |
| `user_label` | text | no | — | snapshot nama |
| `user_email` | text | yes | null | snapshot email |
| `read_at` | timestamptz | yes | null | |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (notification_id, user_id)` — user_id null tidak unik.
- `UNIQUE (notification_id, lower(user_email)) WHERE user_id IS NULL AND user_email IS NOT NULL` — mencegah duplikasi penerima eksternal beremail dalam satu notifikasi.
- `CHECK (user_id IS NOT NULL OR user_email IS NOT NULL OR char_length(user_label) >= 1)` — penerima eksternal tanpa email tetap dicatat agar delivery `SKIPPED`/`NO_EMAIL` dapat diaudit.

Index:

- `(user_id, created_at DESC)`.
- `(user_id) WHERE read_at IS NULL` — unread count.
- `(notification_id)`.

Aturan:

- Penerima disimpan sebagai snapshot; perubahan nama/email tidak mengubah baris lama.
- `read_at` hanya diisi, tidak pernah dikosongkan.
- Tidak ada delete; notifikasi kedaluwarsa tetap tersimpan sampai job retensi.
- Penerima `MANDATORY` selalu SA+AG aktif saat dispatch.

## 5. `notification_templates`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `code` | text | no | — | `UPPER_SNAKE_CASE`, 3–50 |
| `channel` | text | no | — | `IN_APP`/`EMAIL` |
| `name` | text | no | — | 3–100 |
| `subject` | text | yes | null | wajib untuk email |
| `body` | text | no | — | 10–5.000 |
| `is_active` | boolean | no | true | |
| `is_mandatory` | boolean | no | false | template event wajib |
| `created_by` | uuid | yes | null | FK `users.id` `SET NULL` |
| `updated_by` | uuid | yes | null | FK `users.id` `SET NULL` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (code, channel)`.
- `CHECK (code ~ '^[A-Z][A-Z0-9_]{2,49}$')`.
- `CHECK (channel IN ('IN_APP','EMAIL'))`.
- `CHECK (char_length(name) BETWEEN 3 AND 100)`.
- `CHECK (char_length(body) BETWEEN 10 AND 5000)`.
- `CHECK (channel <> 'EMAIL' OR (subject IS NOT NULL AND char_length(subject) BETWEEN 3 AND 150))`.
- `CHECK (subject IS NULL OR char_length(subject) BETWEEN 3 AND 150)`.

Template default di-seed dengan `is_mandatory` sesuai event. Template mandatory tidak dapat dinonaktifkan.

## 6. `notification_template_revisions`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `template_id` | uuid | no | — | FK `notification_templates.id` `RESTRICT` |
| `revision_number` | integer | no | — | mulai 1 |
| `subject` | text | yes | null | snapshot |
| `body` | text | no | — | snapshot |
| `changed_by` | uuid | yes | null | FK `users.id` `SET NULL` |
| `created_at` | timestamptz | no | `now()` | |

Constraint: `UNIQUE (template_id, revision_number)`, `CHECK (revision_number >= 1)`.
Index: `(template_id, revision_number DESC)`.
Trigger `notification_template_revisions_immutable` menolak update/delete.

## 7. `notification_rules`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `event_type` | text | no | — | unik |
| `name` | text | no | — | 3–100 |
| `is_active` | boolean | no | true | |
| `is_mandatory` | boolean | no | false | event wajib |
| `channels` | text[] | no | `'{IN_APP}'` | 1–2 kanal |
| `recipient_type` | text | no | `ROLE` | enum |
| `role_codes` | text[] | no | `'{}'` | untuk `ROLE` |
| `user_ids` | uuid[] | no | `'{}'` | untuk `USERS`; maks 50 |
| `conditions` | jsonb | no | `'{}'` | maks 1 KB |
| `created_by` | uuid | yes | null | FK `users.id` `SET NULL` |
| `updated_by` | uuid | yes | null | FK `users.id` `SET NULL` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (event_type)`.
- `CHECK (recipient_type IN ('ALL_CMS','ROLE','USERS','MANDATORY'))`.
- `CHECK (array_length(channels, 1) BETWEEN 1 AND 2)`.
- `CHECK (channels <@ ARRAY['IN_APP','EMAIL']::text[])`.
- `CHECK (recipient_type <> 'ROLE' OR array_length(role_codes, 1) >= 1)`.
- `CHECK (recipient_type <> 'USERS' OR (array_length(user_ids, 1) BETWEEN 1 AND 50))`.
- `CHECK (jsonb_typeof(conditions) = 'object' AND pg_column_size(conditions) <= 1024)`.
- `CHECK (is_mandatory = false OR is_active = true)`.

Index: `(is_active)`, `(event_type)`.
Aturan: rule mandatory di-seed; update/delete ditolak trigger atau service. Rule opsional dapat dinonaktifkan.

## 8. `notification_delivery_logs`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `notification_id` | uuid | no | — | FK `notifications.id` `CASCADE` |
| `recipient_id` | uuid | no | — | FK `notification_recipients.id` `CASCADE` |
| `channel` | text | no | — | `IN_APP`/`EMAIL` |
| `status` | text | no | `PENDING` | enum |
| `provider_message_id` | text | yes | null | Resend id |
| `error_code` | text | yes | null | stabil |
| `error_message` | text | yes | null | maks 500 |
| `attempts` | smallint | no | 0 | 0–4; 1 percobaan awal + 3 retry |
| `last_attempt_at` | timestamptz | yes | null | |
| `sent_at` | timestamptz | yes | null | |
| `created_at` | timestamptz | no | `now()` | |

Constraint:

- `UNIQUE (notification_id, recipient_id, channel)`.
- `CHECK (channel IN ('IN_APP','EMAIL'))`.
- `CHECK (status IN ('PENDING','SENT','FAILED','SKIPPED'))`.
- `CHECK (attempts BETWEEN 0 AND 4)`.
- `CHECK (status <> 'SENT' OR sent_at IS NOT NULL)`.
- `CHECK (status <> 'FAILED' OR error_code IS NOT NULL)`.
- `CHECK (provider_message_id IS NULL OR char_length(provider_message_id) <= 200)`.

Index: `(status, created_at)` untuk worker, `(notification_id)`, `(recipient_id)`.

Aturan:

- In-app: log dibuat `SENT` saat recipient tersimpan; `attempts = 1`.
- Email: `PENDING` → `SENT`/`FAILED`; retry menaikkan `attempts`, maks 4 (1 awal + 3 retry).
- `SKIPPED` untuk tanpa email, template nonaktif, atau preferensi off.
- `error_message` tidak boleh memuat alamat email lengkap, token, atau isi pesan.
- Retensi 12 bulan; job menghapus baris lama.

## 9. `notification_preferences`

| Kolom | Tipe | Null | Default | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | uuid | no | — | FK `users.id` `CASCADE` |
| `event_type` | text | no | — | event opsional |
| `in_app_enabled` | boolean | no | true | |
| `email_enabled` | boolean | no | true | |
| `updated_at` | timestamptz | no | `now()` | |

PK `(user_id, event_type)`. Index `(event_type)`.
Aturan: event `MANDATORY` tidak boleh disimpan/diubah; service menolak `NOTIFICATION_PREFERENCE_MANDATORY`. Default true bila baris tidak ada.

## 10. Seed template dan rule

Template minimal:

| Code | Channel | Mandatory | Dipakai |
| :--- | :--- | :--- | :--- |
| `BACKUP_FAILED` | `IN_APP`, `EMAIL` | ya | backup |
| `RESTORE_FAILED` | `IN_APP`, `EMAIL` | ya | backup |
| `SYSTEM_ERROR_REPEATED` | `IN_APP`, `EMAIL` | ya | monitoring |
| `ACCOUNT_INVITED` | `EMAIL` | ya | auth |
| `PASSWORD_RESET` | `EMAIL` | ya | auth |
| `ROLE_CHANGED` | `IN_APP`, `EMAIL` | ya | access |
| `WORSHIP_UPDATED` | `IN_APP` | tidak | worship |
| `EVENT_CANCELLED` | `IN_APP`, `EMAIL` | tidak | events |
| `CONTACT_RECEIVED` | `IN_APP` | tidak | contact |
| `REPORT_READY` | `IN_APP` | tidak | reporting |

Rule mandatory di-seed untuk SA+AG. Rule opsional default: role AG/SEKR untuk contact; role terkait untuk worship/events. Seed idempotent `ON CONFLICT DO NOTHING`.

## 11. Retensi dan audit

| Data | Retensi |
| :--- | :--- |
| `notifications`, `notification_recipients` | 12 bulan |
| `notification_delivery_logs` | 12 bulan |
| `notification_templates`, revisions | permanen |
| `notification_rules` | permanen |
| `notification_preferences` | selama user ada |
| Audit log | 5 tahun |

Audit: `NOTIFICATION_TEMPLATE_*`, `NOTIFICATION_RULE_UPDATED`, `NOTIFICATION_MANUAL_SENT`, `NOTIFICATION_EMAIL_FAILED`, `NOTIFICATION_EMAIL_RETRIED`, `NOTIFICATION_READ_ALL`.

## 12. Migrasi

1. `notification_templates` + revisions.
2. `notifications` + recipients.
3. `notification_rules`.
4. `notification_delivery_logs`.
5. `notification_preferences`.
6. Seed template/rule.
7. Index unread dan retensi.
