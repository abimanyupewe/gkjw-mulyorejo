# ERD Global

Entity relationship tingkat global. Detail kolom ada di `domains/<domain>/data.md`.

**Versi:** 0.1 · **Status:** Draft · **Terakhir diperbarui:** 2026-11-26

## 1. Aturan umum

- Primary key: UUID v7, kolom `id`.
- Semua tabel punya `created_at`, `updated_at`.
- Foreign key memakai `ON DELETE RESTRICT` kecuali disebut lain.
- Business ID (`MBR-000001`) unik dan immutable; bukan primary key.
- Tabel riwayat tidak punya `updated_at` yang bisa diubah; hanya `created_at`.
- Enum disimpan sebagai tipe enum PostgreSQL.

## 2. Auth dan akses

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned
    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : in
    users ||--o{ sessions : owns
    users ||--o{ login_histories : generates
    users ||--o{ account_tokens : receives
    users ||--o{ user_scopes : scoped
    users ||--o{ user_role_histories : records

    users {
        uuid id PK
        string username UK
        string email UK
        string full_name
        string password_hash
        enum status
        timestamptz activated_at
        timestamptz last_login_at
    }
    roles {
        uuid id PK
        string code UK
        string name
        boolean is_system
    }
    permissions {
        uuid id PK
        string code UK
        string module
        string action
    }
    user_roles {
        uuid id PK
        uuid user_id FK
        uuid role_id FK
        uuid assigned_by FK
    }
    sessions {
        uuid id PK
        uuid user_id FK
        string session_token UK
        timestamptz expires_at
        timestamptz last_active_at
        timestamptz absolute_expires_at
    }
    login_histories {
        uuid id PK
        uuid user_id FK
        string username_attempted
        enum result
        inet ip
    }
    account_tokens {
        uuid id PK
        uuid user_id FK
        enum type
        string token_hash UK
        timestamptz expires_at
        timestamptz used_at
    }
    user_scopes {
        uuid id PK
        uuid user_id FK
        enum scope_type
        uuid commission_id
    }
```

## 3. Anggota dan keluarga

```mermaid
erDiagram
    member_categories ||--o{ members : classifies
    members ||--o{ member_contacts : has
    members ||--o{ member_status_histories : changes
    members ||--o{ church_transfers : transfers
    members ||--o{ family_members : joins
    families ||--o{ family_members : contains

    members {
        uuid id PK
        string member_number UK
        string full_name
        enum gender
        date birth_date
        string nik UK
        uuid category_id FK
        enum status
        string photo_url
        string address_street
        string address_city
    }
    member_categories {
        uuid id PK
        string code UK
        string name
        boolean is_active
    }
    member_contacts {
        uuid id PK
        uuid member_id FK
        enum type
        string value
        boolean is_primary
    }
    member_status_histories {
        uuid id PK
        uuid member_id FK
        enum from_status
        enum to_status
        date effective_date
        uuid actor_id FK
    }
    church_transfers {
        uuid id PK
        uuid member_id FK
        enum direction
        string from_church
        string to_church
        string letter_number
        date transfer_date
    }
    families {
        uuid id PK
        string family_number UK
        string name
        uuid head_member_id FK
        enum status
    }
    family_members {
        uuid id PK
        uuid family_id FK
        uuid member_id FK
        enum role
        date joined_at
        date left_at
    }
```

Constraint penting:

| Constraint | Alasan |
| :--- | :--- |
| `members.nik` unik bila tidak null | BR-005, NIK tidak boleh ganda |
| `family_members` unik parsial `(member_id) WHERE left_at IS NULL` | BR-006, satu keluarga aktif |
| `family_members` unik parsial `(family_id) WHERE role = 'HEAD' AND left_at IS NULL` | Satu kepala keluarga aktif |
| `families.head_member_id` harus anggota `ACTIVE` | Validasi aplikasi + trigger opsional |

## 4. Domain lain

Daftar entitas per domain. Relasi detail menyusul saat domain ditulis.

| Domain | Entitas | Relasi kunci |
| :--- | :--- | :--- |
| organization | `organization_periods`, `organization_positions`, `organization_assignments`, `pastor_assignments` | assignment → members, periods |
| ministries | `ministry_categories`, `ministries`, `ministry_positions`, `ministry_periods`, `ministry_memberships`, `ministry_assignments` | membership → members, ministries |
| worship | `worship_categories`, `worship_schedules`, `worship_officers`, `worship_attendance_summaries`, `schedule_revisions` | officer → members atau data tamu |
| events | `events`, `event_schedules`, `event_registrations`, `event_participants` | participant → members atau data eksternal |
| administration | `administration_types`, `administration_requirements`, `administrations`, `administration_participants`, `administration_submissions`, `administration_documents`, `administration_histories`, `death_confirmations` | participant → members, administration |
| finance | `chart_of_accounts`, `financial_accounts`, `transaction_categories`, `financial_transactions`, `transaction_approvals`, `financial_periods`, `journals`, `journal_lines`, `transfers`, `opening_balances`, `financial_import_batches` | transaction → accounts, journals → transactions |
| content | `content_categories`, `content_tags`, `content`, `content_tag_assignments`, `content_media`, `content_revisions` | content → event opsional; media/revisi → content |
| gallery | `gallery_images` | — |
| website-config | `navigation_items`, `announcement_bars`, `seasonal_themes`, `website_settings` | — |
| notifications | `notifications`, `notification_recipients`, `notification_templates`, `notification_template_revisions`, `notification_rules`, `notification_delivery_logs`, `notification_preferences` | recipient → users; template revision → template; delivery → notification/recipient |
| documents | `documents`, `document_versions`, `document_number_rules` | dokumen → administration opsional |
| faq | `faq_categories`, `faqs`, `faq_revisions` | revisi → faq |
| contact | `contact_messages`, `contact_replies` | reply → messages, users |
| reporting | `scheduled_reports`, `report_runs` | → users; run → schedule opsional |
| audit-log | `audit_logs`, `audit_log_changes`, `audit_log_accesses` | perubahan → audit; tanpa FK actor agar tetap ada bila user dihapus |
| monitoring | `system_error_logs` | — |
| backup | `backup_records`, `restore_records`, `maintenance_windows` | restore → backup; restore → maintenance; → users |

## 5. Foreign key lintas domain yang disetujui

| Dari | Ke | Alasan |
| :--- | :--- | :--- |
| `organization_assignments.member_id` | `members.id` | Posisi struktural dipegang anggota |
| `ministry_memberships.member_id` | `members.id` | Keanggotaan komisi |
| `worship_officers.member_id` | `members.id` (nullable) | Petugas bisa eksternal |
| `event_participants.member_id` | `members.id` (nullable) | Peserta bisa eksternal |
| `administration_participants.member_id` | `members.id` | Peserta administrasi |
| `user_scopes.commission_id` | `ministries.id` | Scope bendahara komisi |
| `notifications.created_by` | `users.id` | Pengirim notifikasi |
| `content.event_id` | `events.id` (nullable) | Konten terkait event |
| `documents.administration_id` | `administrations.id` | Dokumen administrasi |
| `notification_recipients.user_id` | `users.id` | Penerima notifikasi |
| `notification_preferences.user_id` | `users.id` | Preferensi notifikasi |
| `scheduled_reports.created_by` | `users.id` | Pembuat jadwal laporan |
| `report_runs.requested_by` | `users.id` | Pemohon laporan |
| `restore_records.backup_id` | `backup_records.id` | Backup yang dipulihkan |
| `restore_records.requested_by`, `approved_by` | `users.id` | Dua approver restore |
| `restore_records.maintenance_window_id` | `maintenance_windows.id` | Maintenance untuk restore |

Larangan: tidak ada FK dari `audit_logs` dan `system_error_logs` ke `users`, agar catatan historis tetap valid setelah akun dinonaktifkan. Simpan `actor_user_id` dan `actor_label` sebagai nilai. `audit_logs` dipartisi bulanan dan PK-nya `(id, created_at)`; `audit_log_changes` memakai FK komposit ke `(id, created_at)`.

## 6. Index minimum

| Tabel | Index |
| :--- | :--- |
| `members` | `(status)`, `(category_id)`, `lower(full_name)`, `(member_number)` |
| `families` | `(status)`, `lower(name)` |
| `family_members` | `(member_id) WHERE left_at IS NULL`, `(family_id)` |
| `login_histories` | `(user_id, created_at DESC)`, `(ip, created_at DESC)` |
| `sessions` | `(user_id)`, `(expires_at)` |
| `audit_logs` | `(created_at DESC)`, `(actor_user_id, created_at DESC)`, `(entity_type, entity_id, created_at DESC)`, `(action, created_at DESC)` |
| `audit_log_changes` | `(audit_log_id)`, `(field_name)` |
| `audit_log_accesses` | `(created_at DESC)`, `(actor_user_id, created_at DESC)` |
| `notifications` | `(created_at DESC)`, `(event_type, created_at DESC)`, unique `dedupe_key` |
| `notification_recipients` | `(user_id, created_at DESC)`, `(user_id) WHERE read_at IS NULL` |
| `notification_delivery_logs` | `(status, created_at)`, `(notification_id, channel)` |
| `report_runs` | `(created_at DESC)`, `(status, created_at)`, `(schedule_id, created_at DESC)` |
| `backup_records` | `(status, created_at DESC)`, `(retention_class, verified_at DESC)`, `(expires_at)` |
| `restore_records` | `(status, created_at DESC)`, `(backup_id, created_at DESC)` |
| `maintenance_windows` | unique partial `(is_active) WHERE is_active = true` |
| `financial_transactions` | `(account_id, transaction_date DESC)`, `(status)` |
| `content` | `(status, published_at DESC)`, `(type, status)`, `(category_id)`, `(event_id) WHERE event_id IS NOT NULL` |
| `gallery_images` | `(is_published, documentation_date DESC) WHERE deleted_at IS NULL`, `(slug)`, `lower(title)` |
| `documents` | `(visibility, status, document_date DESC)`, `(category, status)`, `(document_number)`, GIN `(tags)` |
| `faqs` | `(status, category_id, published_at DESC)`, `(is_featured, featured_order) WHERE is_featured` |
| `contact_messages` | `(status, created_at DESC)`, `(lower(email), created_at DESC)` |

Semua kolom yang dipakai filter dan sort di `api.md` wajib punya index. Index parsial dipakai untuk constraint "aktif".

## 7. Larangan skema

- Tidak ada kolom `password` plaintext.
- Tidak ada kolom saldo yang bisa diedit langsung di `financial_accounts`.
- Tidak ada `ON DELETE CASCADE` pada data historis (audit, transaksi, status history).
- Tidak ada tabel tanpa primary key.
- Tidak ada enum yang disimpan sebagai string bebas.
