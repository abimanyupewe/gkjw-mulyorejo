-- Dokumen administrasi disimpan di Google Drive; database hanya menyimpan tautan.
DROP VIEW "v_administration_detail";

ALTER TABLE "administration_documents"
    ADD COLUMN "drive_url" VARCHAR(1000) NOT NULL;

ALTER TABLE "administration_documents"
    DROP COLUMN "original_name",
    DROP COLUMN "storage_key",
    DROP COLUMN "mime_type",
    DROP COLUMN "size_bytes",
    DROP COLUMN "checksum_sha256";

ALTER TABLE "administration_documents"
    ADD CONSTRAINT "ck_administration_document_drive_url"
    CHECK (
        "drive_url" ~ '^https://(drive\.google\.com|docs\.google\.com|drive\.usercontent\.google\.com)/[^[:space:]]+$'
    );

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
            'driveUrl', d."drive_url",
            'uploadedAt', d."uploaded_at",
            'archivedAt', d."archived_at",
            'notes', d."notes"
        ) ORDER BY d."uploaded_at")
        FROM "administration_documents" d
        WHERE d."administration_id" = a."id" AND d."archived_at" IS NULL
    ), '[]'::jsonb) AS "documents"
FROM "administrations" a
JOIN "administration_types" t ON t."id" = a."type_id";
