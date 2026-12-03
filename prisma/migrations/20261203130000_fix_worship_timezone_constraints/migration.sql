-- Perbaikan constraint publikasi dan batas tanggal berbasis WIB.
-- Jadwal DRAFT boleh diselesaikan untuk pencatatan historis tanpa published_at.

ALTER TABLE "worship_schedules"
    DROP CONSTRAINT "ck_worship_schedule_publish";

ALTER TABLE "worship_schedules"
    ADD CONSTRAINT "ck_worship_schedule_publish"
    CHECK ("status" <> 'PUBLISHED' OR "published_at" IS NOT NULL);

ALTER TABLE "worship_schedules"
    DROP CONSTRAINT "ck_worship_schedule_date";

ALTER TABLE "worship_schedules"
    ADD CONSTRAINT "ck_worship_schedule_date"
    CHECK (
        "service_date" >= DATE '2000-01-01'
        AND "service_date" <= (
            (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date
            + INTERVAL '2 years'
        )::date
    );

CREATE OR REPLACE FUNCTION enforce_worship_attendance_scope() RETURNS trigger AS $$
DECLARE
    schedule_row "worship_schedules"%ROWTYPE;
    today_wib DATE;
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

    today_wib := (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date;

    IF schedule_row."service_date" > today_wib THEN
        RAISE EXCEPTION 'kehadiran belum dapat dicatat untuk jadwal mendatang';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
