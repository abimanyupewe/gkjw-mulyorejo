-- CreateEnum
CREATE TYPE "administration_status" AS ENUM ('DRAFT', 'SUBMITTED', 'VERIFIED', 'APPROVED', 'ISSUED', 'ARCHIVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "administration_participant_role" AS ENUM ('SPOUSE', 'CHILD', 'PARENT', 'WITNESS', 'OTHER');

-- CreateEnum
CREATE TYPE "administration_action" AS ENUM ('CREATED', 'UPDATED', 'SUBMITTED', 'VERIFIED', 'APPROVED', 'REJECTED', 'ISSUED', 'ARCHIVED', 'REOPENED', 'REQUIREMENT_COMPLETED', 'REQUIREMENT_REOPENED', 'PARTICIPANT_ADDED', 'PARTICIPANT_REMOVED', 'DOCUMENT_UPLOADED', 'DOCUMENT_ARCHIVED', 'HISTORICAL_IMPORTED', 'DEATH_CONFIRMED');

-- AlterTable
ALTER TABLE "death_confirmations" ADD COLUMN     "confirmed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "confirmed_by_name" VARCHAR(100) NOT NULL DEFAULT 'Tidak dicatat',
ADD COLUMN     "confirmed_by_relation" VARCHAR(100),
ADD COLUMN     "status_applied_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "death_confirmations" ALTER COLUMN "confirmed_by_name" DROP DEFAULT;

-- Sequence nomor administrasi global; gap diperbolehkan.
CREATE SEQUENCE "administration_number_seq" START 1;

-- CreateTable
CREATE TABLE "administration_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "requires_number" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "administration_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administration_requirements" (
    "id" UUID NOT NULL,
    "type_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(500),
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "requires_document" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "administration_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administrations" (
    "id" UUID NOT NULL,
    "type_id" UUID NOT NULL,
    "administration_number" VARCHAR(50),
    "subject_member_id" UUID,
    "subject_name" VARCHAR(100) NOT NULL,
    "event_date" DATE NOT NULL,
    "recorded_date" DATE NOT NULL,
    "is_historical" BOOLEAN NOT NULL DEFAULT false,
    "status" "administration_status" NOT NULL DEFAULT 'DRAFT',
    "notes" VARCHAR(1000),
    "rejection_reason" VARCHAR(300),
    "submitted_at" TIMESTAMPTZ(6),
    "verified_at" TIMESTAMPTZ(6),
    "verified_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "approved_by" UUID,
    "issued_at" TIMESTAMPTZ(6),
    "issued_by" UUID,
    "archived_at" TIMESTAMPTZ(6),
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "administrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administration_participants" (
    "id" UUID NOT NULL,
    "administration_id" UUID NOT NULL,
    "member_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "role" "administration_participant_role" NOT NULL,
    "notes" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "administration_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administration_submissions" (
    "id" UUID NOT NULL,
    "administration_id" UUID NOT NULL,
    "requirement_id" UUID,
    "requirement_code" VARCHAR(30) NOT NULL,
    "requirement_name" VARCHAR(150) NOT NULL,
    "is_mandatory" BOOLEAN NOT NULL,
    "requires_document" BOOLEAN NOT NULL,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "document_id" UUID,
    "notes" VARCHAR(300),
    "completed_at" TIMESTAMPTZ(6),
    "completed_by" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "administration_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administration_documents" (
    "id" UUID NOT NULL,
    "administration_id" UUID NOT NULL,
    "requirement_id" UUID,
    "document_number" VARCHAR(50),
    "original_name" VARCHAR(255) NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "checksum_sha256" CHAR(64) NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archived_at" TIMESTAMPTZ(6),
    "notes" VARCHAR(300),

    CONSTRAINT "administration_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administration_histories" (
    "id" UUID NOT NULL,
    "administration_id" UUID NOT NULL,
    "action" "administration_action" NOT NULL,
    "from_status" "administration_status",
    "to_status" "administration_status",
    "actor_id" UUID,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "administration_histories_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "administration_types"
    ADD CONSTRAINT "ck_administration_type_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    ADD CONSTRAINT "ck_administration_type_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    ADD CONSTRAINT "ck_administration_type_description" CHECK ("description" IS NULL OR char_length("description") <= 500),
    ADD CONSTRAINT "ck_administration_type_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999);

ALTER TABLE "administration_requirements"
    ADD CONSTRAINT "ck_administration_requirement_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    ADD CONSTRAINT "ck_administration_requirement_name" CHECK (char_length("name") BETWEEN 2 AND 150),
    ADD CONSTRAINT "ck_administration_requirement_description" CHECK ("description" IS NULL OR char_length("description") <= 500),
    ADD CONSTRAINT "ck_administration_requirement_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999);

ALTER TABLE "administrations"
    ADD CONSTRAINT "ck_administration_dates" CHECK ("recorded_date" >= "event_date"),
    ADD CONSTRAINT "ck_administration_event_date" CHECK ("event_date" >= DATE '1900-01-01'),
    ADD CONSTRAINT "ck_administration_recorded_date" CHECK ("recorded_date" <= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date),
    ADD CONSTRAINT "ck_administration_rejection" CHECK ("status" <> 'REJECTED' OR "rejection_reason" IS NOT NULL),
    ADD CONSTRAINT "ck_administration_historical" CHECK (NOT "is_historical" OR "event_date" < "recorded_date"),
    ADD CONSTRAINT "ck_administration_subject_name" CHECK (char_length("subject_name") BETWEEN 2 AND 100),
    ADD CONSTRAINT "ck_administration_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 1000),
    ADD CONSTRAINT "ck_administration_rejection_reason" CHECK ("rejection_reason" IS NULL OR char_length("rejection_reason") BETWEEN 10 AND 300);

ALTER TABLE "administration_participants"
    ADD CONSTRAINT "ck_administration_participant_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    ADD CONSTRAINT "ck_administration_participant_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 300);

ALTER TABLE "administration_submissions"
    ADD CONSTRAINT "ck_administration_submission_code" CHECK (char_length("requirement_code") BETWEEN 2 AND 30),
    ADD CONSTRAINT "ck_administration_submission_name" CHECK (char_length("requirement_name") BETWEEN 2 AND 150),
    ADD CONSTRAINT "ck_administration_submission_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 300);

ALTER TABLE "administration_documents"
    ADD CONSTRAINT "ck_administration_document_size" CHECK ("size_bytes" BETWEEN 1 AND 10485760),
    ADD CONSTRAINT "ck_administration_document_mime" CHECK ("mime_type" IN ('application/pdf', 'image/jpeg', 'image/png')),
    ADD CONSTRAINT "ck_administration_document_number" CHECK ("document_number" IS NULL OR char_length("document_number") BETWEEN 1 AND 50),
    ADD CONSTRAINT "ck_administration_document_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 300);

ALTER TABLE "administration_histories"
    ADD CONSTRAINT "ck_administration_history_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 500);

-- CreateIndex
CREATE UNIQUE INDEX "administration_types_code_key" ON "administration_types"("code");

-- CreateIndex
CREATE INDEX "administration_types_is_active_sort_order_idx" ON "administration_types"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "administration_requirements_type_id_is_active_sort_order_idx" ON "administration_requirements"("type_id", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "administration_requirements_type_id_code_key" ON "administration_requirements"("type_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "administration_requirements_id_type_id_key" ON "administration_requirements"("id", "type_id");

-- CreateIndex
CREATE UNIQUE INDEX "administrations_administration_number_key" ON "administrations"("administration_number");

-- CreateIndex
CREATE INDEX "administrations_status_event_date_idx" ON "administrations"("status", "event_date" DESC);

-- CreateIndex
CREATE INDEX "administrations_type_id_idx" ON "administrations"("type_id");

-- CreateIndex
CREATE INDEX "administrations_subject_member_id_idx" ON "administrations"("subject_member_id");

-- CreateIndex
CREATE INDEX "administrations_administration_number_idx" ON "administrations"("administration_number");

-- CreateIndex
CREATE INDEX "administrations_recorded_date_idx" ON "administrations"("recorded_date" DESC);

-- CreateIndex
CREATE INDEX "administration_participants_administration_id_idx" ON "administration_participants"("administration_id");

-- CreateIndex
CREATE INDEX "administration_participants_member_id_idx" ON "administration_participants"("member_id");

-- CreateIndex
CREATE UNIQUE INDEX "administration_participants_administration_id_member_id_rol_key" ON "administration_participants"("administration_id", "member_id", "role");

-- CreateIndex
CREATE UNIQUE INDEX "administration_submissions_document_id_key" ON "administration_submissions"("document_id");

-- CreateIndex
CREATE INDEX "administration_submissions_administration_id_idx" ON "administration_submissions"("administration_id");

-- CreateIndex
CREATE INDEX "administration_submissions_requirement_id_idx" ON "administration_submissions"("requirement_id");

-- CreateIndex
CREATE UNIQUE INDEX "administration_submissions_administration_id_requirement_co_key" ON "administration_submissions"("administration_id", "requirement_code");

-- CreateIndex
CREATE UNIQUE INDEX "administration_documents_document_number_key" ON "administration_documents"("document_number");

-- CreateIndex
CREATE UNIQUE INDEX "administration_documents_storage_key_key" ON "administration_documents"("storage_key");

-- CreateIndex
CREATE INDEX "administration_documents_administration_id_idx" ON "administration_documents"("administration_id");

-- CreateIndex
CREATE INDEX "administration_documents_archived_at_idx" ON "administration_documents"("archived_at");

-- CreateIndex
CREATE INDEX "administration_histories_administration_id_created_at_idx" ON "administration_histories"("administration_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "administration_histories_actor_id_idx" ON "administration_histories"("actor_id");

-- CreateIndex
CREATE UNIQUE INDEX "death_confirmations_administration_id_key" ON "death_confirmations"("administration_id");

-- CreateIndex
CREATE INDEX "death_confirmations_administration_id_idx" ON "death_confirmations"("administration_id");

-- AddForeignKey
ALTER TABLE "death_confirmations" ADD CONSTRAINT "death_confirmations_administration_id_fkey" FOREIGN KEY ("administration_id") REFERENCES "administrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_requirements" ADD CONSTRAINT "administration_requirements_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "administration_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "administration_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_subject_member_id_fkey" FOREIGN KEY ("subject_member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administrations" ADD CONSTRAINT "administrations_issued_by_fkey" FOREIGN KEY ("issued_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_participants" ADD CONSTRAINT "administration_participants_administration_id_fkey" FOREIGN KEY ("administration_id") REFERENCES "administrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_participants" ADD CONSTRAINT "administration_participants_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_submissions" ADD CONSTRAINT "administration_submissions_administration_id_fkey" FOREIGN KEY ("administration_id") REFERENCES "administrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_submissions" ADD CONSTRAINT "administration_submissions_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "administration_requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_submissions" ADD CONSTRAINT "administration_submissions_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "administration_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_documents" ADD CONSTRAINT "administration_documents_administration_id_fkey" FOREIGN KEY ("administration_id") REFERENCES "administrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_documents" ADD CONSTRAINT "administration_documents_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "administration_requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_documents" ADD CONSTRAINT "administration_documents_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_histories" ADD CONSTRAINT "administration_histories_administration_id_fkey" FOREIGN KEY ("administration_id") REFERENCES "administrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "administration_histories" ADD CONSTRAINT "administration_histories_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


CREATE OR REPLACE FUNCTION reject_administration_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION '% tidak boleh dihapus', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER administration_types_no_delete
BEFORE DELETE ON "administration_types"
FOR EACH ROW EXECUTE FUNCTION reject_administration_delete();

CREATE TRIGGER administration_requirements_no_delete
BEFORE DELETE ON "administration_requirements"
FOR EACH ROW EXECUTE FUNCTION reject_administration_delete();

CREATE TRIGGER administrations_no_delete
BEFORE DELETE ON "administrations"
FOR EACH ROW EXECUTE FUNCTION reject_administration_delete();

CREATE TRIGGER administration_documents_no_delete
BEFORE DELETE ON "administration_documents"
FOR EACH ROW EXECUTE FUNCTION reject_administration_delete();

CREATE OR REPLACE FUNCTION reject_administration_history_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'administration_histories bersifat append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER administration_histories_append_only
BEFORE UPDATE OR DELETE ON "administration_histories"
FOR EACH ROW EXECUTE FUNCTION reject_administration_history_mutation();

CREATE VIEW "v_administration_list" AS
SELECT
    a."id",
    a."type_id",
    t."code" AS "type_code",
    t."name" AS "type_name",
    a."administration_number",
    a."subject_member_id",
    a."subject_name",
    a."event_date",
    a."recorded_date",
    a."is_historical",
    a."status",
    a."created_by",
    a."created_at",
    a."updated_at",
    (
        SELECT count(*)::int
        FROM "administration_submissions" s
        WHERE s."administration_id" = a."id"
          AND s."is_mandatory" = true
          AND s."is_completed" = false
    ) AS "incomplete_required_count"
FROM "administrations" a
JOIN "administration_types" t ON t."id" = a."type_id";

CREATE VIEW "v_administration_detail" AS
SELECT
    a.*,
    t."code" AS "type_code",
    t."name" AS "type_name",
    COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id', p."id",
            'memberId', p."member_id",
            'name', p."name",
            'role', p."role",
            'notes', p."notes"
        ) ORDER BY p."created_at")
        FROM "administration_participants" p
        WHERE p."administration_id" = a."id"
    ), '[]'::jsonb) AS "participants",
    COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id', s."id",
            'requirementId', s."requirement_id",
            'code', s."requirement_code",
            'name', s."requirement_name",
            'isMandatory', s."is_mandatory",
            'requiresDocument', s."requires_document",
            'isCompleted', s."is_completed",
            'documentId', s."document_id",
            'notes', s."notes",
            'completedAt', s."completed_at",
            'completedBy', s."completed_by"
        ) ORDER BY s."id")
        FROM "administration_submissions" s
        WHERE s."administration_id" = a."id"
    ), '[]'::jsonb) AS "submissions",
    COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id', d."id",
            'documentNumber', d."document_number",
            'originalName', d."original_name",
            'mimeType', d."mime_type",
            'sizeBytes', d."size_bytes",
            'uploadedAt', d."uploaded_at",
            'archivedAt', d."archived_at",
            'notes', d."notes"
        ) ORDER BY d."uploaded_at")
        FROM "administration_documents" d
        WHERE d."administration_id" = a."id" AND d."archived_at" IS NULL
    ), '[]'::jsonb) AS "documents"
FROM "administrations" a
JOIN "administration_types" t ON t."id" = a."type_id";

CREATE VIEW "v_administration_workflow_stats" AS
SELECT
    a."type_id",
    t."code" AS "type_code",
    a."status",
    date_trunc('month', a."event_date")::date AS "month",
    count(*)::int AS "total"
FROM "administrations" a
JOIN "administration_types" t ON t."id" = a."type_id"
GROUP BY a."type_id", t."code", a."status", date_trunc('month', a."event_date")::date;

CREATE VIEW "v_death_confirmations" AS
SELECT
    dc."id",
    dc."member_id",
    m."full_name" AS "member_name",
    dc."administration_id",
    a."administration_number",
    dc."death_date",
    dc."confirmed_by_name",
    dc."confirmed_by_relation",
    dc."confirmed_by",
    u."full_name" AS "confirmed_by_user_name",
    dc."confirmed_at",
    dc."status_applied_at",
    dc."notes"
FROM "death_confirmations" dc
JOIN "members" m ON m."id" = dc."member_id"
LEFT JOIN "administrations" a ON a."id" = dc."administration_id"
JOIN "users" u ON u."id" = dc."confirmed_by";
