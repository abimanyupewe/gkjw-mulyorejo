-- Audit log adalah append-only. Tabel utama dipartisi bulanan.
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "request_id" VARCHAR(100),
    "actor_user_id" UUID,
    "actor_label" VARCHAR(200) NOT NULL DEFAULT 'Sistem',
    "actor_role" VARCHAR(100),
    "action" VARCHAR(80) NOT NULL,
    "module" VARCHAR(40) NOT NULL,
    "entity_type" VARCHAR(50),
    "entity_id" VARCHAR(100),
    "outcome" VARCHAR(10) NOT NULL DEFAULT 'SUCCESS',
    "description" VARCHAR(500),
    "ip_hash" CHAR(64),
    "user_agent" VARCHAR(500),
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "metadata_truncated" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id", "created_at"),
    CONSTRAINT "audit_logs_action_check" CHECK ("action" ~ '^[A-Z][A-Z0-9_]{2,79}$'),
    CONSTRAINT "audit_logs_module_check" CHECK ("module" ~ '^[a-z][a-z0-9_]{1,39}$'),
    CONSTRAINT "audit_logs_outcome_check" CHECK ("outcome" IN ('SUCCESS', 'FAILURE')),
    CONSTRAINT "audit_logs_actor_label_check" CHECK (char_length("actor_label") BETWEEN 1 AND 200),
    CONSTRAINT "audit_logs_description_check" CHECK ("description" IS NULL OR char_length("description") <= 500),
    CONSTRAINT "audit_logs_ip_hash_check" CHECK ("ip_hash" IS NULL OR "ip_hash" ~ '^[a-f0-9]{64}$'),
    CONSTRAINT "audit_logs_user_agent_check" CHECK ("user_agent" IS NULL OR char_length("user_agent") <= 500),
    CONSTRAINT "audit_logs_metadata_check" CHECK (jsonb_typeof("metadata") = 'object' AND pg_column_size("metadata") <= 4096),
    CONSTRAINT "audit_logs_entity_id_check" CHECK ("entity_id" IS NULL OR char_length("entity_id") <= 100)
) PARTITION BY RANGE ("created_at");

CREATE OR REPLACE FUNCTION ensure_audit_log_partitions(months_ahead INTEGER DEFAULT 2)
RETURNS void AS $$
DECLARE
    base_date DATE := date_trunc('month', CURRENT_DATE)::date;
    i INTEGER;
    start_date DATE;
    end_date DATE;
    partition_name TEXT;
BEGIN
    FOR i IN 0..months_ahead LOOP
        start_date := (base_date + (i || ' month')::interval)::date;
        end_date := (start_date + INTERVAL '1 month')::date;
        partition_name := 'audit_logs_' || to_char(start_date, 'YYYY_MM');

        EXECUTE format(
            'CREATE TABLE IF NOT EXISTS %I PARTITION OF audit_logs FOR VALUES FROM (%L) TO (%L)',
            partition_name,
            start_date,
            end_date
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql;

SELECT ensure_audit_log_partitions(2);

CREATE TABLE IF NOT EXISTS "audit_logs_default" PARTITION OF "audit_logs" DEFAULT;

CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" ("created_at" DESC);
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs" ("actor_user_id", "created_at" DESC);
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs" ("action", "created_at" DESC);
CREATE INDEX "audit_logs_module_created_at_idx" ON "audit_logs" ("module", "created_at" DESC);
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs" ("entity_type", "entity_id", "created_at" DESC);
CREATE INDEX "audit_logs_request_id_idx" ON "audit_logs" ("request_id");

CREATE TABLE "audit_log_changes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "audit_log_id" UUID NOT NULL,
    "audit_log_created_at" TIMESTAMPTZ(6) NOT NULL,
    "field_name" VARCHAR(100) NOT NULL,
    "old_value" TEXT,
    "new_value" TEXT,
    "is_sensitive" BOOLEAN NOT NULL DEFAULT false,
    "value_type" VARCHAR(10),
    "value_hash" CHAR(64),

    CONSTRAINT "audit_log_changes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "audit_log_changes_audit_log_fk" FOREIGN KEY ("audit_log_id", "audit_log_created_at")
        REFERENCES "audit_logs"("id", "created_at") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "audit_log_changes_audit_log_id_field_name_key" UNIQUE ("audit_log_id", "field_name"),
    CONSTRAINT "audit_log_changes_field_name_check" CHECK (char_length("field_name") BETWEEN 1 AND 100),
    CONSTRAINT "audit_log_changes_old_value_check" CHECK ("old_value" IS NULL OR char_length("old_value") <= 2000),
    CONSTRAINT "audit_log_changes_new_value_check" CHECK ("new_value" IS NULL OR char_length("new_value") <= 2000),
    CONSTRAINT "audit_log_changes_sensitive_check" CHECK ("is_sensitive" = false OR ("old_value" IS NULL AND "new_value" IS NULL)),
    CONSTRAINT "audit_log_changes_value_type_check" CHECK ("value_type" IS NULL OR "value_type" IN ('TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'JSON', 'NULL')),
    CONSTRAINT "audit_log_changes_value_hash_check" CHECK ("value_hash" IS NULL OR "value_hash" ~ '^[a-f0-9]{64}$')
);

CREATE INDEX "audit_log_changes_audit_log_created_at_idx" ON "audit_log_changes" ("audit_log_created_at");

CREATE TABLE "audit_log_accesses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" VARCHAR(100),
    "actor_user_id" UUID,
    "actor_label" VARCHAR(200) NOT NULL,
    "actor_role" VARCHAR(100),
    "access_type" VARCHAR(10) NOT NULL,
    "filter_hash" CHAR(64),
    "row_count" INTEGER NOT NULL DEFAULT 0,
    "format" VARCHAR(10),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_accesses_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "audit_log_accesses_access_type_check" CHECK ("access_type" IN ('VIEW', 'EXPORT')),
    CONSTRAINT "audit_log_accesses_row_count_check" CHECK ("row_count" BETWEEN 0 AND 10000),
    CONSTRAINT "audit_log_accesses_format_check" CHECK ("format" IS NULL OR "format" IN ('CSV', 'XLSX')),
    CONSTRAINT "audit_log_accesses_export_format_check" CHECK ("access_type" <> 'EXPORT' OR "format" IS NOT NULL),
    CONSTRAINT "audit_log_accesses_filter_hash_check" CHECK ("filter_hash" IS NULL OR "filter_hash" ~ '^[a-f0-9]{64}$')
);

CREATE INDEX "audit_log_accesses_created_at_idx" ON "audit_log_accesses" ("created_at" DESC);
CREATE INDEX "audit_log_accesses_actor_user_id_created_at_idx" ON "audit_log_accesses" ("actor_user_id", "created_at" DESC);
CREATE INDEX "audit_log_accesses_access_type_created_at_idx" ON "audit_log_accesses" ("access_type", "created_at" DESC);

CREATE OR REPLACE FUNCTION reject_audit_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit log is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_logs_no_update
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();

CREATE TRIGGER audit_log_changes_no_update
BEFORE UPDATE OR DELETE ON "audit_log_changes"
FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();

CREATE TRIGGER audit_log_accesses_no_update
BEFORE UPDATE OR DELETE ON "audit_log_accesses"
FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();
