-- CreateTable
CREATE TABLE "notification_templates" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "channel" VARCHAR(10) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "subject" VARCHAR(150),
    "body" VARCHAR(5000) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_template_revisions" (
    "id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "subject" VARCHAR(150),
    "body" VARCHAR(5000) NOT NULL,
    "changed_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_template_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "module" VARCHAR(40) NOT NULL,
    "entity_type" VARCHAR(50),
    "entity_id" UUID,
    "title" VARCHAR(150) NOT NULL,
    "body" VARCHAR(2000) NOT NULL,
    "link_url" VARCHAR(1000),
    "priority" VARCHAR(10) NOT NULL DEFAULT 'NORMAL',
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "dedupe_key" VARCHAR(200),
    "dedupe_hits" INTEGER NOT NULL DEFAULT 1,
    "template_id" UUID,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_recipients" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "user_id" UUID,
    "user_label" VARCHAR(100) NOT NULL,
    "user_email" VARCHAR(254),
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_rules" (
    "id" UUID NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "channels" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "recipient_type" VARCHAR(20) NOT NULL DEFAULT 'ROLE',
    "role_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "user_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_delivery_logs" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "recipient_id" UUID NOT NULL,
    "channel" VARCHAR(10) NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    "provider_message_id" VARCHAR(200),
    "error_code" VARCHAR(100),
    "error_message" VARCHAR(500),
    "attempts" SMALLINT NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMPTZ(6),
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_delivery_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "user_id" UUID NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "in_app_enabled" BOOLEAN NOT NULL DEFAULT true,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("user_id","event_type")
);

-- CreateIndex
CREATE INDEX "notification_templates_channel_is_active_idx" ON "notification_templates"("channel", "is_active");

-- CreateIndex
CREATE INDEX "notification_templates_is_mandatory_idx" ON "notification_templates"("is_mandatory");

-- CreateIndex
CREATE UNIQUE INDEX "notification_templates_code_channel_key" ON "notification_templates"("code", "channel");

-- CreateIndex
CREATE INDEX "notification_template_revisions_template_id_revision_number_idx" ON "notification_template_revisions"("template_id", "revision_number" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "notification_template_revisions_template_id_revision_number_key" ON "notification_template_revisions"("template_id", "revision_number");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_dedupe_key_key" ON "notifications"("dedupe_key");

-- CreateIndex
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_event_type_created_at_idx" ON "notifications"("event_type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_module_created_at_idx" ON "notifications"("module", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_expires_at_idx" ON "notifications"("expires_at");

-- CreateIndex
CREATE INDEX "notification_recipients_user_id_created_at_idx" ON "notification_recipients"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notification_recipients_user_id_read_at_idx" ON "notification_recipients"("user_id", "read_at");

-- CreateIndex
CREATE INDEX "notification_recipients_notification_id_idx" ON "notification_recipients"("notification_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_recipients_notification_id_user_id_key" ON "notification_recipients"("notification_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_rules_event_type_key" ON "notification_rules"("event_type");

-- CreateIndex
CREATE INDEX "notification_rules_is_active_idx" ON "notification_rules"("is_active");

-- CreateIndex
CREATE INDEX "notification_delivery_logs_status_created_at_idx" ON "notification_delivery_logs"("status", "created_at");

-- CreateIndex
CREATE INDEX "notification_delivery_logs_notification_id_idx" ON "notification_delivery_logs"("notification_id");

-- CreateIndex
CREATE INDEX "notification_delivery_logs_recipient_id_idx" ON "notification_delivery_logs"("recipient_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_delivery_logs_notification_id_recipient_id_cha_key" ON "notification_delivery_logs"("notification_id", "recipient_id", "channel");

-- CreateIndex
CREATE INDEX "notification_preferences_event_type_idx" ON "notification_preferences"("event_type");

-- AddForeignKey
ALTER TABLE "notification_templates" ADD CONSTRAINT "notification_templates_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_templates" ADD CONSTRAINT "notification_templates_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_template_revisions" ADD CONSTRAINT "notification_template_revisions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "notification_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_template_revisions" ADD CONSTRAINT "notification_template_revisions_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "notification_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipients" ADD CONSTRAINT "notification_recipients_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_rules" ADD CONSTRAINT "notification_rules_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_rules" ADD CONSTRAINT "notification_rules_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_delivery_logs" ADD CONSTRAINT "notification_delivery_logs_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_delivery_logs" ADD CONSTRAINT "notification_delivery_logs_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "notification_recipients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Notification constraint dan aturan domain
ALTER TABLE "notification_templates"
    ADD CONSTRAINT "ck_notification_template_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{2,49}$'),
    ADD CONSTRAINT "ck_notification_template_channel" CHECK ("channel" IN ('IN_APP', 'EMAIL')),
    ADD CONSTRAINT "ck_notification_template_name" CHECK (char_length("name") BETWEEN 3 AND 100),
    ADD CONSTRAINT "ck_notification_template_body" CHECK (char_length("body") BETWEEN 10 AND 5000),
    ADD CONSTRAINT "ck_notification_template_subject" CHECK ("subject" IS NULL OR char_length("subject") BETWEEN 3 AND 150),
    ADD CONSTRAINT "ck_notification_template_email_subject" CHECK ("channel" <> 'EMAIL' OR ("subject" IS NOT NULL AND char_length("subject") BETWEEN 3 AND 150));

ALTER TABLE "notifications"
    ADD CONSTRAINT "ck_notification_event_type" CHECK ("event_type" ~ '^[A-Z][A-Z0-9_]{2,49}$'),
    ADD CONSTRAINT "ck_notification_module" CHECK ("module" ~ '^[a-z][a-z0-9_]{1,39}$'),
    ADD CONSTRAINT "ck_notification_title" CHECK (char_length("title") BETWEEN 3 AND 150),
    ADD CONSTRAINT "ck_notification_body" CHECK (char_length("body") BETWEEN 10 AND 2000),
    ADD CONSTRAINT "ck_notification_priority" CHECK ("priority" IN ('NORMAL', 'CRITICAL')),
    ADD CONSTRAINT "ck_notification_mandatory_priority" CHECK (NOT "is_mandatory" OR "priority" = 'CRITICAL'),
    ADD CONSTRAINT "ck_notification_link" CHECK ("link_url" IS NULL OR "link_url" LIKE '/%' OR "link_url" LIKE 'https://%'),
    ADD CONSTRAINT "ck_notification_dedupe_hits" CHECK ("dedupe_hits" >= 1);

ALTER TABLE "notification_recipients"
    ADD CONSTRAINT "ck_notification_recipient_identity" CHECK ("user_id" IS NOT NULL OR "user_email" IS NOT NULL),
    ADD CONSTRAINT "ck_notification_recipient_label" CHECK (char_length("user_label") BETWEEN 1 AND 100);

ALTER TABLE "notification_rules"
    ALTER COLUMN "channels" SET NOT NULL,
    ALTER COLUMN "role_codes" SET NOT NULL,
    ALTER COLUMN "user_ids" SET NOT NULL,
    ADD CONSTRAINT "ck_notification_rule_name" CHECK (char_length("name") BETWEEN 3 AND 100),
    ADD CONSTRAINT "ck_notification_rule_recipient_type" CHECK ("recipient_type" IN ('ALL_CMS', 'ROLE', 'USERS', 'MANDATORY')),
    ADD CONSTRAINT "ck_notification_rule_channels" CHECK (array_length("channels", 1) BETWEEN 1 AND 2),
    ADD CONSTRAINT "ck_notification_rule_channel_values" CHECK ("channels" <@ ARRAY['IN_APP', 'EMAIL']::TEXT[]),
    ADD CONSTRAINT "ck_notification_rule_role_codes" CHECK ("recipient_type" <> 'ROLE' OR array_length("role_codes", 1) >= 1),
    ADD CONSTRAINT "ck_notification_rule_user_ids" CHECK ("recipient_type" <> 'USERS' OR (array_length("user_ids", 1) BETWEEN 1 AND 50)),
    ADD CONSTRAINT "ck_notification_rule_conditions" CHECK (jsonb_typeof("conditions") = 'object' AND pg_column_size("conditions") <= 1024),
    ADD CONSTRAINT "ck_notification_rule_mandatory_active" CHECK (NOT "is_mandatory" OR "is_active");

ALTER TABLE "notification_delivery_logs"
    ADD CONSTRAINT "ck_notification_delivery_channel" CHECK ("channel" IN ('IN_APP', 'EMAIL')),
    ADD CONSTRAINT "ck_notification_delivery_status" CHECK ("status" IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED')),
    ADD CONSTRAINT "ck_notification_delivery_attempts" CHECK ("attempts" BETWEEN 0 AND 4),
    ADD CONSTRAINT "ck_notification_delivery_sent" CHECK ("status" <> 'SENT' OR "sent_at" IS NOT NULL),
    ADD CONSTRAINT "ck_notification_delivery_failed" CHECK ("status" <> 'FAILED' OR "error_code" IS NOT NULL);

CREATE INDEX "notification_recipients_unread_idx"
    ON "notification_recipients" ("user_id")
    WHERE "read_at" IS NULL;

CREATE INDEX "notifications_expired_idx"
    ON "notifications" ("expires_at")
    WHERE "expires_at" IS NOT NULL;

-- Riwayat template dan rule wajib bersifat append-only / tidak dapat diubah.
CREATE FUNCTION notification_template_revisions_immutable()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'notification_template_revisions bersifat append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER notification_template_revisions_immutable
    BEFORE UPDATE OR DELETE ON "notification_template_revisions"
    FOR EACH ROW EXECUTE FUNCTION notification_template_revisions_immutable();

CREATE FUNCTION notification_rules_mandatory_immutable()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD."is_mandatory" THEN
        RAISE EXCEPTION 'notification_rules wajib tidak dapat diubah atau dihapus';
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER notification_rules_mandatory_immutable
    BEFORE UPDATE OR DELETE ON "notification_rules"
    FOR EACH ROW EXECUTE FUNCTION notification_rules_mandatory_immutable();
