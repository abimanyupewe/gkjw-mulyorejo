-- Organization core: periode, posisi, penugasan struktural, dan penugasan pendeta.
-- Data historis dipertahankan; tidak ada hard delete.

CREATE TYPE "org_position_level" AS ENUM ('MAJELIS', 'PENGURUS', 'PELAYANAN', 'LAINNYA');
CREATE TYPE "pastor_assignment_type" AS ENUM ('PENDETA_JEMAAT', 'PENDETA_PEMBANTU', 'PENDETA_TAMU');

CREATE TABLE "organization_periods" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(6),
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_periods_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_org_period_start" CHECK ("start_date" >= DATE '2000-01-01'),
    CONSTRAINT "ck_org_period_range" CHECK ("end_date" > "start_date"),
    CONSTRAINT "ck_org_period_max_range" CHECK ("end_date" <= ("start_date" + INTERVAL '10 years')::date),
    CONSTRAINT "ck_org_period_publish" CHECK (NOT "is_published" OR "is_active")
);

CREATE TABLE "organization_positions" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "level" "org_position_level" NOT NULL,
    "max_holders" SMALLINT NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_positions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_org_position_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    CONSTRAINT "ck_org_position_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_org_position_description" CHECK ("description" IS NULL OR char_length("description") <= 255),
    CONSTRAINT "ck_org_position_max_holders" CHECK ("max_holders" BETWEEN 1 AND 20),
    CONSTRAINT "ck_org_position_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "organization_assignments" (
    "id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "position_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "decree_number" VARCHAR(50),
    "notes" VARCHAR(500),
    "ended_reason" VARCHAR(200),
    "created_by" UUID NOT NULL,
    "ended_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_assignments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_org_assignment_date_range" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
    CONSTRAINT "ck_org_assignment_active_end" CHECK ((NOT "is_active") OR "end_date" IS NULL)
);

CREATE TABLE "pastor_assignments" (
    "id" UUID NOT NULL,
    "pastor_name" VARCHAR(100) NOT NULL,
    "pastor_member_id" UUID,
    "type" "pastor_assignment_type" NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "decree_number" VARCHAR(50),
    "notes" VARCHAR(500),
    "ended_reason" VARCHAR(200),
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pastor_assignments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_pastor_start" CHECK ("start_date" >= DATE '2000-01-01'),
    CONSTRAINT "ck_pastor_date_range" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
    CONSTRAINT "ck_pastor_active_end" CHECK ((NOT "is_active") OR "end_date" IS NULL)
);

CREATE UNIQUE INDEX "organization_periods_name_key" ON "organization_periods"("name");
CREATE INDEX "organization_periods_is_active_idx" ON "organization_periods"("is_active");
CREATE INDEX "organization_periods_start_date_idx" ON "organization_periods"("start_date" DESC);
CREATE UNIQUE INDEX "ux_org_period_active" ON "organization_periods"("is_active") WHERE "is_active" = true;

CREATE UNIQUE INDEX "organization_positions_code_key" ON "organization_positions"("code");
CREATE INDEX "organization_positions_is_active_sort_order_idx" ON "organization_positions"("is_active", "sort_order");
CREATE INDEX "organization_positions_level_idx" ON "organization_positions"("level");

CREATE INDEX "organization_assignments_period_id_is_active_idx" ON "organization_assignments"("period_id", "is_active");
CREATE INDEX "organization_assignments_position_id_is_active_idx" ON "organization_assignments"("position_id", "is_active");
CREATE INDEX "organization_assignments_member_id_start_date_idx" ON "organization_assignments"("member_id", "start_date" DESC);
CREATE UNIQUE INDEX "ux_org_assignment_member_active" ON "organization_assignments"("member_id") WHERE "is_active" = true;
CREATE UNIQUE INDEX "ux_org_assignment_unique_active" ON "organization_assignments"("period_id", "position_id", "member_id") WHERE "is_active" = true;

CREATE INDEX "pastor_assignments_is_active_start_date_idx" ON "pastor_assignments"("is_active", "start_date" DESC);
CREATE INDEX "pastor_assignments_pastor_member_id_idx" ON "pastor_assignments"("pastor_member_id");
CREATE UNIQUE INDEX "ux_pastor_single_active_jemaat" ON "pastor_assignments"("type") WHERE "is_active" = true AND "type" = 'PENDETA_JEMAAT';

ALTER TABLE "organization_periods" ADD CONSTRAINT "organization_periods_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organization_periods" ADD CONSTRAINT "organization_periods_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization_assignments" ADD CONSTRAINT "organization_assignments_period_id_fkey"
    FOREIGN KEY ("period_id") REFERENCES "organization_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organization_assignments" ADD CONSTRAINT "organization_assignments_position_id_fkey"
    FOREIGN KEY ("position_id") REFERENCES "organization_positions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organization_assignments" ADD CONSTRAINT "organization_assignments_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organization_assignments" ADD CONSTRAINT "organization_assignments_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organization_assignments" ADD CONSTRAINT "organization_assignments_ended_by_fkey"
    FOREIGN KEY ("ended_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "pastor_assignments" ADD CONSTRAINT "pastor_assignments_pastor_member_id_fkey"
    FOREIGN KEY ("pastor_member_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "pastor_assignments" ADD CONSTRAINT "pastor_assignments_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION reject_organization_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION '% tidak boleh dihapus', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organization_periods_no_delete
BEFORE DELETE ON "organization_periods"
FOR EACH ROW EXECUTE FUNCTION reject_organization_delete();

CREATE TRIGGER organization_positions_no_delete
BEFORE DELETE ON "organization_positions"
FOR EACH ROW EXECUTE FUNCTION reject_organization_delete();

CREATE TRIGGER organization_assignments_no_delete
BEFORE DELETE ON "organization_assignments"
FOR EACH ROW EXECUTE FUNCTION reject_organization_delete();

CREATE TRIGGER pastor_assignments_no_delete
BEFORE DELETE ON "pastor_assignments"
FOR EACH ROW EXECUTE FUNCTION reject_organization_delete();

CREATE OR REPLACE FUNCTION enforce_org_assignment_scope() RETURNS trigger AS $$
DECLARE
    period_row "organization_periods"%ROWTYPE;
    member_status "member_status";
BEGIN
    SELECT * INTO period_row
    FROM "organization_periods"
    WHERE "id" = NEW."period_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'periode penugasan tidak ditemukan';
    END IF;

    IF NEW."start_date" < period_row."start_date"
        OR NEW."start_date" > period_row."end_date"
        OR (
            NEW."end_date" IS NOT NULL
            AND (
                NEW."end_date" < period_row."start_date"
                OR NEW."end_date" > period_row."end_date"
            )
        )
    THEN
        RAISE EXCEPTION 'tanggal penugasan harus berada di dalam periode';
    END IF;

    IF NEW."is_active" AND NEW."end_date" IS NOT NULL THEN
        RAISE EXCEPTION 'penugasan aktif tidak boleh memiliki tanggal berakhir';
    END IF;

    IF TG_OP = 'INSERT' THEN
        SELECT "status" INTO member_status
        FROM "members"
        WHERE "id" = NEW."member_id";

        IF NOT FOUND THEN
            RAISE EXCEPTION 'anggota penugasan tidak ditemukan';
        END IF;

        IF member_status <> 'ACTIVE' THEN
            RAISE EXCEPTION 'anggota penugasan harus aktif';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organization_assignments_scope
BEFORE INSERT OR UPDATE OF "period_id", "start_date", "end_date", "is_active"
ON "organization_assignments"
FOR EACH ROW EXECUTE FUNCTION enforce_org_assignment_scope();

CREATE OR REPLACE FUNCTION enforce_org_period_assignment_range() RETURNS trigger AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "organization_assignments"
        WHERE "period_id" = NEW."id"
          AND (
              "start_date" < NEW."start_date"
              OR "start_date" > NEW."end_date"
              OR ("end_date" IS NOT NULL AND "end_date" > NEW."end_date")
          )
    ) THEN
        RAISE EXCEPTION 'ada penugasan di luar rentang periode';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organization_periods_assignment_range
BEFORE UPDATE OF "start_date", "end_date" ON "organization_periods"
FOR EACH ROW EXECUTE FUNCTION enforce_org_period_assignment_range();

CREATE OR REPLACE VIEW "v_org_structure" AS
SELECT
    p."id" AS "period_id",
    p."name" AS "period_name",
    p."start_date" AS "period_start_date",
    p."end_date" AS "period_end_date",
    pos."id" AS "position_id",
    pos."code" AS "position_code",
    pos."name" AS "position_name",
    pos."level" AS "position_level",
    pos."max_holders",
    pos."sort_order",
    a."id" AS "assignment_id",
    m."id" AS "member_id",
    m."member_number",
    m."full_name",
    m."photo_url",
    m."status" AS "member_status",
    a."start_date",
    a."end_date"
FROM "organization_periods" p
JOIN "organization_positions" pos ON pos."is_active" = true
LEFT JOIN "organization_assignments" a
    ON a."period_id" = p."id"
    AND a."position_id" = pos."id"
    AND a."is_active" = true
LEFT JOIN "members" m ON m."id" = a."member_id"
WHERE p."is_active" = true;

CREATE OR REPLACE VIEW "v_org_public_structure" AS
SELECT
    p."name" AS "period_name",
    p."start_date" AS "period_start_date",
    p."end_date" AS "period_end_date",
    pos."name" AS "position_name",
    pos."sort_order",
    m."full_name",
    m."photo_url"
FROM "organization_periods" p
JOIN "organization_assignments" a
    ON a."period_id" = p."id"
    AND a."is_active" = true
JOIN "organization_positions" pos
    ON pos."id" = a."position_id"
    AND pos."is_public" = true
JOIN "members" m
    ON m."id" = a."member_id"
    AND m."status" = 'ACTIVE'
WHERE p."is_active" = true
  AND p."is_published" = true;

CREATE OR REPLACE VIEW "v_pastor_active" AS
SELECT
    pa."id",
    pa."pastor_name",
    pa."type",
    pa."start_date",
    pa."pastor_member_id",
    m."member_number",
    m."full_name" AS "member_full_name"
FROM "pastor_assignments" pa
LEFT JOIN "members" m ON m."id" = pa."pastor_member_id"
WHERE pa."is_active" = true;
