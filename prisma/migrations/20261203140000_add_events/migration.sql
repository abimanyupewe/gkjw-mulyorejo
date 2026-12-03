-- Events core: event, jadwal, konfigurasi pendaftaran, peserta, dan view publik.
-- Event, konfigurasi pendaftaran, dan peserta tidak boleh dihapus.

CREATE TYPE "event_category" AS ENUM ('IBADAH', 'PELAYANAN', 'PENDIDIKAN', 'SOSIAL', 'LAINNYA');
CREATE TYPE "event_status" AS ENUM ('DRAFT', 'PUBLISHED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "event_participant_status" AS ENUM ('REGISTERED', 'CONFIRMED', 'CANCELLED', 'ATTENDED', 'NO_SHOW');

CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "category" "event_category" NOT NULL,
    "description" TEXT,
    "cover_image_url" VARCHAR(500),
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "status" "event_status" NOT NULL DEFAULT 'DRAFT',
    "cancel_reason" VARCHAR(200),
    "first_schedule_date" DATE,
    "last_schedule_date" DATE,
    "published_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_events_title" CHECK (char_length("title") BETWEEN 3 AND 150),
    CONSTRAINT "ck_events_slug" CHECK (
        char_length("slug") BETWEEN 3 AND 160
        AND "slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    ),
    CONSTRAINT "ck_events_description" CHECK ("description" IS NULL OR char_length("description") <= 5000),
    CONSTRAINT "ck_events_cover_image" CHECK ("cover_image_url" IS NULL OR char_length("cover_image_url") <= 500),
    CONSTRAINT "ck_events_cancel" CHECK (
        "status" <> 'CANCELLED'
        OR (
            "cancel_reason" IS NOT NULL
            AND char_length("cancel_reason") BETWEEN 10 AND 200
        )
    ),
    CONSTRAINT "ck_events_published" CHECK (
        "status" <> 'PUBLISHED'
        OR (
            "published_at" IS NOT NULL
            AND "description" IS NOT NULL
            AND btrim("description") <> ''
        )
    ),
    CONSTRAINT "ck_events_completed" CHECK ("status" <> 'COMPLETED' OR "completed_at" IS NOT NULL),
    CONSTRAINT "ck_events_schedule_range" CHECK (
        "last_schedule_date" IS NULL
        OR "first_schedule_date" IS NULL
        OR "last_schedule_date" >= "first_schedule_date"
    )
);

CREATE TABLE "event_schedules" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "title" VARCHAR(100),
    "schedule_date" DATE NOT NULL,
    "start_time" TIME(0) NOT NULL,
    "end_time" TIME(0) NOT NULL,
    "location" VARCHAR(200) NOT NULL,
    "notes" VARCHAR(500),
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_schedules_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_event_schedule_date" CHECK (
        "schedule_date" >= DATE '2000-01-01'
        AND "schedule_date" <= (
            (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date
            + INTERVAL '3 years'
        )::date
    ),
    CONSTRAINT "ck_event_schedule_start_time" CHECK ("start_time" BETWEEN TIME '04:00' AND TIME '23:00'),
    CONSTRAINT "ck_event_schedule_time" CHECK ("end_time" > "start_time"),
    CONSTRAINT "ck_event_schedule_duration" CHECK (("end_time" - "start_time") <= INTERVAL '12 hours'),
    CONSTRAINT "ck_event_schedule_title" CHECK ("title" IS NULL OR char_length("title") <= 100),
    CONSTRAINT "ck_event_schedule_location" CHECK (char_length("location") BETWEEN 2 AND 200),
    CONSTRAINT "ck_event_schedule_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 500),
    CONSTRAINT "ck_event_schedule_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "event_registrations" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "opens_at" TIMESTAMPTZ(6) NOT NULL,
    "closes_at" TIMESTAMPTZ(6) NOT NULL,
    "quota" INTEGER,
    "is_open" BOOLEAN NOT NULL DEFAULT false,
    "opened_at" TIMESTAMPTZ(6),
    "closed_at" TIMESTAMPTZ(6),
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_event_registration_period" CHECK ("closes_at" > "opens_at"),
    CONSTRAINT "ck_event_registration_quota" CHECK ("quota" IS NULL OR "quota" BETWEEN 1 AND 10000)
);

CREATE TABLE "event_participants" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "member_id" UUID,
    "display_name" VARCHAR(100) NOT NULL,
    "external_email" VARCHAR(150),
    "external_phone" VARCHAR(20),
    "external_origin" VARCHAR(100),
    "status" "event_participant_status" NOT NULL DEFAULT 'REGISTERED',
    "registered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "cancel_reason" VARCHAR(200),
    "notes" VARCHAR(500),
    "created_by" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_participants_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_event_participant_display_name" CHECK (char_length("display_name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_event_participant_email" CHECK (
        "external_email" IS NULL
        OR (
            char_length("external_email") <= 150
            AND "external_email" ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
        )
    ),
    CONSTRAINT "ck_event_participant_phone" CHECK (
        "external_phone" IS NULL
        OR "external_phone" ~ '^\+?[0-9]{8,20}$'
    ),
    CONSTRAINT "ck_event_participant_origin" CHECK ("external_origin" IS NULL OR char_length("external_origin") <= 100),
    CONSTRAINT "ck_event_participant_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 500),
    CONSTRAINT "ck_event_participant_cancel" CHECK (
        "status" <> 'CANCELLED'
        OR (
            "cancelled_at" IS NOT NULL
            AND "cancel_reason" IS NOT NULL
        )
    ),
    CONSTRAINT "ck_event_participant_confirmed" CHECK (
        "status" <> 'CONFIRMED'
        OR "confirmed_at" IS NOT NULL
    )
);

CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_status_first_schedule_date_idx" ON "events"("status", "first_schedule_date");
CREATE INDEX "events_is_public_status_idx" ON "events"("is_public", "status");
CREATE INDEX "events_category_idx" ON "events"("category");
CREATE INDEX "events_last_schedule_date_idx" ON "events"("last_schedule_date");

CREATE UNIQUE INDEX "ux_event_schedule_slot" ON "event_schedules"("event_id", "schedule_date", "start_time");
CREATE INDEX "event_schedules_event_id_schedule_date_start_time_idx" ON "event_schedules"("event_id", "schedule_date", "start_time");

CREATE UNIQUE INDEX "event_registrations_event_id_key" ON "event_registrations"("event_id");
CREATE INDEX "event_registrations_is_open_closes_at_idx" ON "event_registrations"("is_open", "closes_at");

CREATE INDEX "event_participants_event_id_status_idx" ON "event_participants"("event_id", "status");
CREATE INDEX "event_participants_member_id_idx" ON "event_participants"("member_id");
CREATE INDEX "event_participants_lower_external_email_idx" ON "event_participants"(lower("external_email"));
CREATE UNIQUE INDEX "ux_event_participant_member_active" ON "event_participants"("event_id", "member_id")
    WHERE "member_id" IS NOT NULL AND "status" <> 'CANCELLED';

ALTER TABLE "events" ADD CONSTRAINT "events_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "event_schedules" ADD CONSTRAINT "event_schedules_event_id_fkey"
    FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_fkey"
    FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_event_id_fkey"
    FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION reject_event_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION '% tidak boleh dihapus', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER events_no_delete
BEFORE DELETE ON "events"
FOR EACH ROW EXECUTE FUNCTION reject_event_delete();

CREATE TRIGGER event_registrations_no_delete
BEFORE DELETE ON "event_registrations"
FOR EACH ROW EXECUTE FUNCTION reject_event_delete();

CREATE TRIGGER event_participants_no_delete
BEFORE DELETE ON "event_participants"
FOR EACH ROW EXECUTE FUNCTION reject_event_delete();

CREATE OR REPLACE FUNCTION enforce_event_terminal() RETURNS trigger AS $$
BEGIN
    IF OLD."status" IN ('COMPLETED', 'CANCELLED') THEN
        RAISE EXCEPTION 'event yang sudah selesai atau dibatalkan tidak dapat diubah';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER events_terminal_immutable
BEFORE UPDATE ON "events"
FOR EACH ROW EXECUTE FUNCTION enforce_event_terminal();

CREATE OR REPLACE FUNCTION enforce_event_publish_ready() RETURNS trigger AS $$
DECLARE
    schedule_count INTEGER;
BEGIN
    IF NEW."status" = 'PUBLISHED' THEN
        IF NEW."description" IS NULL OR btrim(NEW."description") = '' THEN
            RAISE EXCEPTION 'deskripsi event wajib diisi';
        END IF;

        SELECT count(*) INTO schedule_count
        FROM "event_schedules"
        WHERE "event_id" = NEW."id";

        IF schedule_count = 0 THEN
            RAISE EXCEPTION 'event terbit wajib memiliki jadwal';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER events_publish_ready
BEFORE INSERT OR UPDATE ON "events"
FOR EACH ROW EXECUTE FUNCTION enforce_event_publish_ready();

CREATE OR REPLACE FUNCTION refresh_event_schedule_range() RETURNS trigger AS $$
DECLARE
    target_event_id UUID;
    event_status "event_status";
    schedule_count INTEGER;
    first_date DATE;
    last_date DATE;
BEGIN
    target_event_id := COALESCE(NEW."event_id", OLD."event_id");

    SELECT "status" INTO event_status
    FROM "events"
    WHERE "id" = target_event_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'event tidak ditemukan';
    END IF;

    IF TG_OP = 'DELETE' THEN
        SELECT count(*) INTO schedule_count
        FROM "event_schedules"
        WHERE "event_id" = target_event_id;

        IF event_status = 'PUBLISHED' AND schedule_count = 0 THEN
            RAISE EXCEPTION 'event terbit wajib memiliki minimal satu jadwal';
        END IF;
    END IF;

    SELECT min("schedule_date"), max("schedule_date")
    INTO first_date, last_date
    FROM "event_schedules"
    WHERE "event_id" = target_event_id;

    UPDATE "events"
    SET "first_schedule_date" = first_date,
        "last_schedule_date" = last_date
    WHERE "id" = target_event_id;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER event_schedules_refresh_range
AFTER INSERT OR UPDATE OR DELETE ON "event_schedules"
FOR EACH ROW EXECUTE FUNCTION refresh_event_schedule_range();

CREATE VIEW "v_event_participant_summary" AS
SELECT
    "event_id",
    count(*) FILTER (WHERE "status" = 'REGISTERED')::int AS "registered_count",
    count(*) FILTER (WHERE "status" = 'CONFIRMED')::int AS "confirmed_count",
    count(*) FILTER (WHERE "status" = 'CANCELLED')::int AS "cancelled_count",
    count(*) FILTER (WHERE "status" = 'ATTENDED')::int AS "attended_count",
    count(*) FILTER (WHERE "status" = 'NO_SHOW')::int AS "no_show_count",
    count(*) FILTER (WHERE "status" <> 'CANCELLED')::int AS "active_count",
    count(*)::int AS "total_count"
FROM "event_participants"
GROUP BY "event_id";

CREATE VIEW "v_event_list" AS
SELECT
    e."id",
    e."title",
    e."slug",
    e."category",
    e."status",
    e."first_schedule_date",
    e."last_schedule_date",
    e."is_public",
    (SELECT count(*)::int FROM "event_schedules" s WHERE s."event_id" = e."id") AS "schedule_count",
    (
        SELECT count(*)::int
        FROM "event_participants" p
        WHERE p."event_id" = e."id" AND p."status" <> 'CANCELLED'
    ) AS "active_participant_count"
FROM "events" e;

CREATE VIEW "v_event_public" AS
SELECT
    e."id",
    e."slug",
    e."title",
    e."category",
    e."description",
    e."cover_image_url",
    e."first_schedule_date",
    e."last_schedule_date",
    er."opens_at",
    er."closes_at",
    er."quota",
    er."is_open",
    COALESCE(pc."active_count", 0) AS "active_participant_count",
    CASE
        WHEN er."id" IS NULL OR NOT er."is_open" THEN 'CLOSED'
        WHEN CURRENT_TIMESTAMP < er."opens_at" THEN 'SCHEDULED'
        WHEN CURRENT_TIMESTAMP >= er."closes_at" THEN 'CLOSED'
        WHEN er."quota" IS NOT NULL AND COALESCE(pc."active_count", 0) >= er."quota" THEN 'FULL'
        ELSE 'OPEN'
    END AS "registration_status"
FROM "events" e
LEFT JOIN "event_registrations" er ON er."event_id" = e."id"
LEFT JOIN LATERAL (
    SELECT count(*)::int AS "active_count"
    FROM "event_participants" p
    WHERE p."event_id" = e."id" AND p."status" <> 'CANCELLED'
) pc ON true
WHERE e."status" = 'PUBLISHED'
  AND e."is_public" = true
  AND e."last_schedule_date" >= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date;
