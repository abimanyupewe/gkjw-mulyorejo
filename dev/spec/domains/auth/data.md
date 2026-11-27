# Auth — Data

**Versi:** 0.1 · **Status:** Draft · **Domain:** `src/modules/auth`, `src/modules/access`

## 1. Entity relationship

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
```

## 2. Tabel

### users

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal | |
| `username` | varchar(20) | no | — | unique, `^[a-z0-9][a-z0-9-]{2,19}$` | Internal | Immutable setelah dibuat |
| `email` | varchar(254) | no | — | unique, lowercase | Internal | Dapat diubah |
| `full_name` | varchar(100) | no | — | — | Internal | |
| `phone` | varchar(20) | yes | null | format `+62` | Internal | |
| `password_hash` | text | yes | null | — | Restricted | Null selama `PENDING_ACTIVATION` |
| `status` | enum `user_status` | no | `PENDING_ACTIVATION` | — | Internal | |
| `activated_at` | timestamptz | yes | null | — | Internal | |
| `deactivated_at` | timestamptz | yes | null | — | Internal | |
| `deactivation_reason` | varchar(200) | yes | null | wajib bila `INACTIVE` | Confidential | |
| `last_login_at` | timestamptz | yes | null | — | Internal | |
| `created_at` | timestamptz | no | now() | — | Internal | |
| `updated_at` | timestamptz | no | now() | — | Internal | |

Enum `user_status`: `PENDING_ACTIVATION`, `ACTIVE`, `INACTIVE`.

Index: `users(email)`, `users(username)`, `users(status)`, `lower(full_name)`.

Aturan hapus: tidak ada hard delete. Nonaktifkan hanya mengubah status.

Retensi: permanen selama akun ada. Setelah nonaktif, data dipertahankan untuk audit.

### roles

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `code` | varchar(50) | no | — | unique, snake_case | Internal |
| `name` | varchar(100) | no | — | — | Internal |
| `description` | varchar(255) | yes | null | — | Internal |
| `is_system` | boolean | no | false | role sistem tidak dapat diubah | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |
| `updated_at` | timestamptz | no | now() | — | Internal |

Data awal: 12 role dari `roles.md` dengan `is_system = true`.

Aturan hapus: `RESTRICT` bila masih dipakai `user_roles` atau `role_permissions` pada role sistem.

### permissions

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `code` | varchar(100) | no | — | unique, `module.action` | Internal |
| `module` | varchar(50) | no | — | — | Internal |
| `action` | varchar(50) | no | — | — | Internal |
| `description` | varchar(255) | yes | null | — | Internal |

Data awal: seluruh permission di `permission-matrix.md`. Ditulis lewat seed, bukan UI.

### role_permissions

| Kolom | Tipe | Null | Constraint |
| :--- | :--- | :--- | :--- |
| `role_id` | uuid | no | FK roles, PK komposit |
| `permission_id` | uuid | no | FK permissions, PK komposit |

Index: `role_permissions(permission_id)`.

### user_roles

| Kolom | Tipe | Null | Default | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | uuidv7 | PK | Internal |
| `user_id` | uuid | no | — | FK users, unique bersama `role_id` | Internal |
| `role_id` | uuid | no | — | FK roles | Internal |
| `assigned_by` | uuid | yes | null | FK users | Internal |
| `created_at` | timestamptz | no | now() | — | Internal |

Constraint: `unique(user_id, role_id)`.

### user_role_histories

| Kolom | Tipe | Null | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | PK | Internal |
| `user_id` | uuid | no | FK users | Internal |
| `role_id` | uuid | no | FK roles | Internal |
| `action` | enum `role_change_action` | no | `GRANTED` / `REVOKED` | Internal |
| `reason` | varchar(200) | no | — | Confidential |
| `actor_id` | uuid | no | FK users | Internal |
| `created_at` | timestamptz | no | now() | Internal |

Append-only. Tidak ada update atau delete.

### sessions

| Kolom | Tipe | Null | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | PK | Internal |
| `user_id` | uuid | no | FK users, ON DELETE CASCADE | Internal |
| `session_token` | varchar(255) | no | unique | Restricted |
| `ip` | inet | yes | — | Confidential |
| `user_agent` | varchar(255) | yes | — | Internal |
| `last_active_at` | timestamptz | no | — | Internal |
| `expires_at` | timestamptz | no | idle timeout | Internal |
| `absolute_expires_at` | timestamptz | no | login + 8 jam | Internal |
| `created_at` | timestamptz | no | — | Internal |

Index: `sessions(user_id)`, `sessions(expires_at)`.

### login_histories

| Kolom | Tipe | Null | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | PK | Internal |
| `user_id` | uuid | yes | FK users, null bila identifier tidak dikenal | Internal |
| `identifier_attempted` | varchar(254) | no | — | Confidential |
| `result` | enum `login_result` | no | `SUCCESS` / `FAILED` / `BLOCKED` | Internal |
| `reason` | varchar(50) | yes | `INVALID_PASSWORD`, `NOT_FOUND`, `INACTIVE`, `RATE_LIMITED` | Internal |
| `ip` | inet | yes | — | Confidential |
| `user_agent` | varchar(255) | yes | — | Internal |
| `created_at` | timestamptz | no | — | Internal |

Index: `login_histories(user_id, created_at DESC)`, `login_histories(ip, created_at DESC)`.
Retensi: 12 bulan, dihapus cron bulanan.

### account_tokens

| Kolom | Tipe | Null | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | PK | Internal |
| `user_id` | uuid | no | FK users, ON DELETE CASCADE | Internal |
| `type` | enum `account_token_type` | no | `ACTIVATION` / `PASSWORD_RESET` | Internal |
| `token_hash` | char(64) | no | unique, SHA-256 dari token | Restricted |
| `expires_at` | timestamptz | no | aktivasi 7 hari, reset 60 menit | Internal |
| `used_at` | timestamptz | yes | null | Internal |
| `created_by` | uuid | yes | FK users, null untuk reset mandiri | Internal |
| `created_at` | timestamptz | no | — | Internal |

Index: `account_tokens(user_id, type)`, `account_tokens(expires_at)`.
Token asli tidak disimpan. Hanya hash.

### user_scopes

| Kolom | Tipe | Null | Constraint | Klasifikasi |
| :--- | :--- | :--- | :--- | :--- |
| `id` | uuid | no | PK | Internal |
| `user_id` | uuid | no | FK users | Internal |
| `scope_type` | enum `scope_type` | no | `ALL` / `COMMISSION` / `OWN` | Internal |
| `commission_id` | uuid | yes | FK ministries, wajib bila `COMMISSION` | Internal |
| `created_at` | timestamptz | no | — | Internal |

Index: `user_scopes(user_id)`. Constraint unik `(user_id, scope_type, commission_id)`.

## 3. Seed

| Data | Jumlah | Catatan |
| :--- | :--- | :--- |
| Role | 12 | Dari `roles.md`, `is_system = true` |
| Permission | ±90 | Dari `permission-matrix.md` |
| Role permission | sesuai matriks | Ditulis eksplisit, bukan wildcard |
| Super admin awal | 1 | Wajib diganti password saat aktivasi |

Super admin awal dibuat hanya untuk environment Development dan Staging. Untuk Production, akun dibuat lewat prosedur instalasi dengan email yang ditentukan gereja.

## 4. Aturan integritas

1. `users.email` disimpan lowercase; pencarian email selalu lowercase.
2. `users.username` tidak pernah berubah setelah insert. Trigger database menolak update kolom ini.
3. `sessions` boleh dihapus fisik saat logout atau expired; ini bukan data historis.
4. `login_histories`, `user_role_histories`, `audit_logs` tidak boleh dihapus melalui aplikasi.
5. Penghapusan `users` tidak tersedia. FK dari tabel historis memakai `RESTRICT`.
6. `account_tokens` boleh dihapus setelah `expires_at + 30 hari`.
7. Cookie memuat token session acak; database menyimpan SHA-256 dari token tersebut pada kolom `session_token`. Ini memerlukan adapter session kustom, bukan adapter default Auth.js yang menyimpan token mentah.
