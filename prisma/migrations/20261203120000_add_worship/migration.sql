-- Worship core: kategori, jadwal, petugas, revisi, dan rekap kehadiran.
-- Revisi dan rekap bersifat append-only; jadwal tidak dihapus.

CREATE TYPE "worship_schedule_status" AS ENUM ('DRAFT', 'PUBLISHED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "worship_officer_role" AS ENUM ('PENGKHOTBAH', 'LITURGI', 'DOA', 'PEMBACAAN_ALKITAB', 'PUJIAN', 'MULTIMEDIA', 'USHER', 'LAINNYA');

CREATE TABLE "worship_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "default_day" SMALLINT,
    "default_time" TIME(0),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "worship_categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_worship_category_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    CONSTRAINT "ck_worship_category_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_worship_category_description" CHECK ("description" IS NULL OR char_length("description") <= 255),
    CONSTRAINT "ck_worship_category_default_day" CHECK ("default_day" IS NULL OR "default_day" BETWEEN 1 AND 7),
    CONSTRAINT "ck_worship_category_default_time" CHECK ("default_time" IS NULL OR "default_time" BETWEEN TIME '04:00' AND TIME '21:00'),
    CONSTRAINT "ck_worship_category_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "worship_schedules" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "service_date" DATE NOT NULL,
    "start_time" TIME(0) NOT NULL,
    "end_time" TIME(0) NOT NULL,
    "location" VARCHAR(150) NOT NULL,
    "theme" VARCHAR(200) NOT NULL,
    "notes" VARCHAR(1000),
    "status" "worship_schedule_status" NOT NULL DEFAULT 'DRAFT',
    "cancel_reason" VARCHAR(200),
    "published_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "worship_schedules_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_worship_schedule_date" CHECK (
        "service_date" >= DATE '2000-01-01'
        AND "service_date" <= (CURRENT_DATE + INTERVAL '2 years')::date
    ),
    CONSTRAINT "ck_worship_schedule_start_time" CHECK ("start_time" BETWEEN TIME '04:00' AND TIME '21:00'),
    CONSTRAINT "ck_worship_schedule_time" CHECK ("end_time" > "start_time"),
    CONSTRAINT "ck_worship_schedule_duration" CHECK (
        ("end_time" - "start_time") BETWEEN INTERVAL '30 minutes' AND INTERVAL '6 hours'
    ),
    CONSTRAINT "ck_worship_schedule_location" CHECK (char_length("location") BETWEEN 2 AND 150),
    CONSTRAINT "ck_worship_schedule_theme" CHECK (char_length("theme") BETWEEN 3 AND 200),
    CONSTRAINT "ck_worship_schedule_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 1000),
    CONSTRAINT "ck_worship_schedule_cancel" CHECK (
        "status" <> 'CANCELLED'
        OR (
            "cancel_reason" IS NOT NULL
            AND char_length("cancel_reason") BETWEEN 10 AND 200
        )
    ),
    CONSTRAINT "ck_worship_schedule_publish" CHECK ("status" = 'DRAFT' OR "published_at" IS NOT NULL),
    CONSTRAINT "ck_worship_schedule_complete" CHECK ("status" <> 'COMPLETED' OR "completed_at" IS NOT NULL)
);

CREATE TABLE "worship_officers" (
    "id" UUID NOT NULL,
    "schedule_id" UUID NOT NULL,
    "role" "worship_officer_role" NOT NULL,
    "member_id" UUID,
    "external_name" VARCHAR(100),
    "external_origin" VARCHAR(100),
    "external_contact" VARCHAR(50),
    "note" VARCHAR(200),
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "worship_officers_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_worship_officer_identity" CHECK (
        ("member_id" IS NOT NULL) <> ("external_name" IS NOT NULL)
    ),
    CONSTRAINT "ck_worship_officer_external" CHECK (
        "member_id" IS NOT NULL
        OR "external_contact" IS NULL
        OR "external_name" IS NOT NULL
    ),
    CONSTRAINT "ck_worship_officer_name" CHECK ("external_name" IS NULL OR char_length("external_name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_worship_officer_origin" CHECK ("external_origin" IS NULL OR char_length("external_origin") <= 100),
    CONSTRAINT "ck_worship_officer_contact" CHECK ("external_contact" IS NULL OR char_length("external_contact") <= 50),
    CONSTRAINT "ck_worship_officer_note" CHECK ("note" IS NULL OR char_length("note") <= 200),
    CONSTRAINT "ck_worship_officer_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "schedule_revisions" (
    "id" UUID NOT NULL,
    "schedule_id" UUID NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "changed_fields" TEXT[] NOT NULL,
    "before" JSONB NOT NULL,
    "after" JSONB NOT NULL,
    "reason" VARCHAR(200) NOT NULL,
    "actor_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_revisions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_schedule_revision_fields" CHECK (cardinality("changed_fields") >= 1),
    CONSTRAINT "ck_schedule_revision_reason" CHECK (char_length("reason") BETWEEN 10 AND 200)
);

CREATE TABLE "worship_attendance_summaries" (
    "id" UUID NOT NULL,
    "schedule_id" UUID NOT NULL,
    "member_count" INTEGER NOT NULL,
    "guest_count" INTEGER NOT NULL,
    "total_count" INTEGER GENERATED ALWAYS AS ("member_count" + "guest_count") STORED,
    "notes" VARCHAR(500),
    "recorded_by" UUID NOT NULL,
    "recorded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ(6),
    "last_change_reason" VARCHAR(200),

    CONSTRAINT "worship_attendance_summaries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_worship_attendance_counts" CHECK (
        "member_count" BETWEEN 0 AND 10000
        AND "guest_count" BETWEEN 0 AND 10000
    ),
    CONSTRAINT "ck_worship_attendance_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 500),
    CONSTRAINT "ck_worship_attendance_reason" CHECK (
        "last_change_reason" IS NULL
        OR char_length("last_change_reason") BETWEEN 10 AND 200
    )
);

CREATE UNIQUE INDEX "worship_categories_code_key" ON "worship_categories"("code");
CREATE INDEX "worship_categories_is_active_sort_order_idx" ON "worship_categories"("is_active", "sort_order");

CREATE INDEX "worship_schedules_service_date_idx" ON "worship_schedules"("service_date" DESC);
CREATE INDEX "worship_schedules_status_service_date_idx" ON "worship_schedules"("status", "service_date");
CREATE INDEX "worship_schedules_category_id_service_date_idx" ON "worship_schedules"("category_id", "service_date");
CREATE UNIQUE INDEX "ux_worship_schedule_slot" ON "worship_schedules"("category_id", "service_date", "start_time") WHERE "status" <> 'CANCELLED';

CREATE INDEX "worship_officers_schedule_id_role_sort_order_idx" ON "worship_officers"("schedule_id", "role", "sort_order");
CREATE INDEX "worship_officers_member_id_created_at_idx" ON "worship_officers"("member_id", "created_at" DESC);
CREATE UNIQUE INDEX "ux_worship_officer_member" ON "worship_officers"("schedule_id", "member_id") WHERE "member_id" IS NOT NULL;

CREATE UNIQUE INDEX "schedule_revisions_schedule_id_revision_number_key" ON "schedule_revisions"("schedule_id", "revision_number");
CREATE INDEX "schedule_revisions_schedule_id_revision_number_idx" ON "schedule_revisions"("schedule_id", "revision_number" DESC);
CREATE INDEX "schedule_revisions_created_at_idx" ON "schedule_revisions"("created_at" DESC);

CREATE UNIQUE INDEX "worship_attendance_summaries_schedule_id_key" ON "worship_attendance_summaries"("schedule_id");
CREATE INDEX "worship_attendance_summaries_schedule_id_idx" ON "worship_attendance_summaries"("schedule_id");
CREATE INDEX "worship_attendance_summaries_recorded_at_idx" ON "worship_attendance_summaries"("recorded_at");

ALTER TABLE "worship_schedules" ADD CONSTRAINT "worship_schedules_category_id_fkey"
    FOREIGN KEY ("category_id") REFERENCES "worship_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "worship_schedules" ADD CONSTRAINT "worship_schedules_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "worship_schedules" ADD CONSTRAINT "worship_schedules_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worship_officers" ADD CONSTRAINT "worship_officers_schedule_id_fkey"
    FOREIGN KEY ("schedule_id") REFERENCES "worship_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "worship_officers" ADD CONSTRAINT "worship_officers_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "worship_officers" ADD CONSTRAINT "worship_officers_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "schedule_revisions" ADD CONSTRAINT "schedule_revisions_schedule_id_fkey"
    FOREIGN KEY ("schedule_id") REFERENCES "worship_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "schedule_revisions" ADD CONSTRAINT "schedule_revisions_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worship_attendance_summaries" ADD CONSTRAINT "worship_attendance_summaries_schedule_id_fkey"
    FOREIGN KEY ("schedule_id") REFERENCES "worship_schedules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "worship_attendance_summaries" ADD CONSTRAINT "worship_attendance_summaries_recorded_by_fkey"
    FOREIGN KEY ("recorded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "worship_attendance_summaries" ADD CONSTRAINT "worship_attendance_summaries_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION reject_worship_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION '% tidak boleh dihapus', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER worship_categories_no_delete
BEFORE DELETE ON "worship_categories"
FOR EACH ROW EXECUTE FUNCTION reject_worship_delete();

CREATE TRIGGER worship_schedules_no_delete
BEFORE DELETE ON "worship_schedules"
FOR EACH ROW EXECUTE FUNCTION reject_worship_delete();

CREATE TRIGGER worship_attendance_summaries_no_delete
BEFORE DELETE ON "worship_attendance_summaries"
FOR EACH ROW EXECUTE FUNCTION reject_worship_delete();

CREATE OR REPLACE FUNCTION reject_schedule_revision_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'riwayat revisi jadwal bersifat append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER schedule_revisions_append_only
BEFORE UPDATE OR DELETE ON "schedule_revisions"
FOR EACH ROW EXECUTE FUNCTION reject_schedule_revision_mutation();

CREATE OR REPLACE FUNCTION enforce_worship_category_active() RETURNS trigger AS $$
DECLARE
    category_active BOOLEAN;
BEGIN
    SELECT "is_active" INTO category_active
    FROM "worship_categories"
    WHERE "id" = NEW."category_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'kategori ibadah tidak ditemukan';
    END IF;

    IF NOT category_active THEN
        RAISE EXCEPTION 'kategori ibadah tidak aktif';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER worship_schedules_category_active
BEFORE INSERT ON "worship_schedules"
FOR EACH ROW EXECUTE FUNCTION enforce_worship_category_active();

CREATE OR REPLACE FUNCTION enforce_worship_officer_member() RETURNS trigger AS $$
DECLARE
    member_status "member_status";
BEGIN
    IF NEW."member_id" IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT "status" INTO member_status
    FROM "members"
    WHERE "id" = NEW."member_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'anggota petugas tidak ditemukan';
    END IF;

    IF member_status <> 'ACTIVE' THEN
        RAISE EXCEPTION 'anggota petugas harus aktif';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER worship_officers_member_active
BEFORE INSERT OR UPDATE OF "member_id"
ON "worship_officers"
FOR EACH ROW EXECUTE FUNCTION enforce_worship_officer_member();

CREATE OR REPLACE FUNCTION enforce_worship_attendance_scope() RETURNS trigger AS $$
DECLARE
    schedule_row "worship_schedules"%ROWTYPE;
BEGIN
    SELECT * INTO schedule_row
    FROM "worship_schedules"
    WHERE "id" = NEW."schedule_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'jadwal ibadah tidak ditemukan';
    END IF;

    IF schedule_row."status" = 'CANCELLED' THEN
        RAISE EXCEPTION 'jadwal ibadah dibatalkan';
    END IF;

    IF schedule_row."service_date" > CURRENT_DATE THEN
        RAISE EXCEPTION 'kehadiran belum dapat dicatat untuk jadwal mendatang';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER worship_attendance_summaries_scope
BEFORE INSERT OR UPDATE ON "worship_attendance_summaries"
FOR EACH ROW EXECUTE FUNCTION enforce_worship_attendance_scope();

CREATE OR REPLACE VIEW "v_worship_public_schedule" AS
SELECT
    s."id" AS "schedule_id",
    s."service_date",
    s."start_time",
    s."end_time",
    c."id" AS "category_id",
    c."code" AS "category_code",
    c."name" AS "category_name",
    s."location",
    s."theme",
    s."status",
    o."role" AS "officer_role",
    COALESCE(m."full_name", o."external_name") AS "officer_name",
    CASE WHEN o."member_id" IS NULL THEN o."external_origin" ELSE NULL END AS "officer_origin",
    o."sort_order" AS "officer_sort_order"
FROM "worship_schedules" s
JOIN "worship_categories" c ON c."id" = s."category_id"
LEFT JOIN "worship_officers" o ON o."schedule_id" = s."id"
LEFT JOIN "members" m ON m."id" = o."member_id"
WHERE s."status" = 'PUBLISHED'
  AND s."service_date" >= CURRENT_DATE;

CREATE OR REPLACE VIEW "v_worship_schedule_detail" AS
SELECT
    s."id" AS "schedule_id",
    s."service_date",
    s."start_time",
    s."end_time",
    c."id" AS "category_id",
    c."code" AS "category_code",
    c."name" AS "category_name",
    s."location",
    s."theme",
    s."notes",
    s."status",
    s."cancel_reason",
    s."published_at",
    s."completed_at",
    o."id" AS "officer_id",
    o."role" AS "officer_role",
    o."member_id",
    m."member_number",
    m."full_name" AS "member_full_name",
    o."external_name",
    o."external_origin",
    o."note" AS "officer_note",
    o."sort_order" AS "officer_sort_order",
    a."id" AS "attendance_id",
    a."member_count",
    a."guest_count",
    a."total_count",
    a."recorded_at"
FROM "worship_schedules" s
JOIN "worship_categories" c ON c."id" = s."category_id"
LEFT JOIN "worship_officers" o ON o."schedule_id" = s."id"
LEFT JOIN "members" m ON m."id" = o."member_id"
LEFT JOIN "worship_attendance_summaries" a ON a."schedule_id" = s."id";

CREATE OR REPLACE VIEW "v_worship_report_monthly" AS
SELECT
    date_trunc('month', s."service_date")::date AS "month",
    c."id" AS "category_id",
    c."name" AS "category_name",
    s."location",
    count(*) FILTER (WHERE s."status" IN ('PUBLISHED', 'COMPLETED')) AS "schedule_count",
    count(*) FILTER (WHERE s."status" = 'CANCELLED') AS "cancelled_count",
    count(*) FILTER (
        WHERE s."status" IN ('PUBLISHED', 'COMPLETED')
          AND a."id" IS NULL
    ) AS "completed_without_attendance",
    COALESCE(sum(a."total_count") FILTER (WHERE s."status" IN ('PUBLISHED', 'COMPLETED')), 0) AS "total_attendance",
    COALESCE(round(avg(a."total_count") FILTER (WHERE s."status" IN ('PUBLISHED', 'COMPLETED')), 1), 0) AS "average_attendance"
FROM "worship_schedules" s
JOIN "worship_categories" c ON c."id" = s."category_id"
LEFT JOIN "worship_attendance_summaries" a ON a."schedule_id" = s."id"
GROUP BY date_trunc('month', s."service_date"), c."id", c."name", s."location";
