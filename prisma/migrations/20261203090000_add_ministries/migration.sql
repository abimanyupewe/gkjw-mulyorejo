-- Ministries core: kategori, komisi, periode, jabatan, keanggotaan, dan penugasan.
-- Riwayat dipertahankan; tidak ada hard delete.

CREATE TYPE "ministry_status" AS ENUM ('ACTIVE', 'INACTIVE');

CREATE TABLE "ministry_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministry_categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_ministry_category_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    CONSTRAINT "ck_ministry_category_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_ministry_category_description" CHECK ("description" IS NULL OR char_length("description") <= 255),
    CONSTRAINT "ck_ministry_category_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "ministries" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "category_id" UUID NOT NULL,
    "description" VARCHAR(500),
    "established_date" DATE,
    "status" "ministry_status" NOT NULL DEFAULT 'ACTIVE',
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_ministry_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    CONSTRAINT "ck_ministry_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_ministry_description" CHECK ("description" IS NULL OR char_length("description") <= 500),
    CONSTRAINT "ck_ministry_established_date" CHECK ("established_date" IS NULL OR "established_date" <= CURRENT_DATE),
    CONSTRAINT "ck_ministry_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "ministry_periods" (
    "id" UUID NOT NULL,
    "ministry_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministry_periods_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_ministry_period_name" CHECK (char_length("name") BETWEEN 4 AND 100),
    CONSTRAINT "ck_ministry_period_range" CHECK ("end_date" > "start_date"),
    CONSTRAINT "ck_ministry_period_max_range" CHECK ("end_date" <= ("start_date" + INTERVAL '10 years')::date)
);

CREATE TABLE "ministry_positions" (
    "id" UUID NOT NULL,
    "ministry_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "max_holders" SMALLINT NOT NULL DEFAULT 1,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministry_positions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_ministry_position_code" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    CONSTRAINT "ck_ministry_position_name" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "ck_ministry_position_max_holders" CHECK ("max_holders" BETWEEN 1 AND 20),
    CONSTRAINT "ck_ministry_position_sort_order" CHECK ("sort_order" BETWEEN 0 AND 999)
);

CREATE TABLE "ministry_memberships" (
    "id" UUID NOT NULL,
    "ministry_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "joined_at" DATE NOT NULL,
    "left_at" DATE,
    "reason" VARCHAR(200),
    "notes" VARCHAR(500),
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministry_memberships_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_ministry_membership_joined" CHECK ("joined_at" <= CURRENT_DATE),
    CONSTRAINT "ck_ministry_membership_notes" CHECK ("notes" IS NULL OR char_length("notes") <= 500),
    CONSTRAINT "ck_ministry_membership_dates" CHECK (
        ("left_at" IS NULL AND "reason" IS NULL)
        OR (
            "left_at" IS NOT NULL
            AND "left_at" >= "joined_at"
            AND "left_at" <= CURRENT_DATE
            AND "reason" IS NOT NULL
            AND char_length("reason") BETWEEN 10 AND 200
        )
    )
);

CREATE TABLE "ministry_assignments" (
    "id" UUID NOT NULL,
    "ministry_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "position_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "reason" VARCHAR(200),
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ministry_assignments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_ministry_assignment_dates" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
    CONSTRAINT "ck_ministry_assignment_state" CHECK (
        (
            "is_active"
            AND "end_date" IS NULL
            AND "reason" IS NULL
        )
        OR (
            NOT "is_active"
            AND "end_date" IS NOT NULL
            AND "reason" IS NOT NULL
            AND char_length("reason") BETWEEN 10 AND 200
        )
    )
);

CREATE UNIQUE INDEX "ministry_categories_code_key" ON "ministry_categories"("code");
CREATE INDEX "ministry_categories_is_active_sort_order_idx" ON "ministry_categories"("is_active", "sort_order");

CREATE UNIQUE INDEX "ministries_code_key" ON "ministries"("code");
CREATE INDEX "ministries_status_idx" ON "ministries"("status");
CREATE INDEX "ministries_category_id_idx" ON "ministries"("category_id");
CREATE INDEX "ministries_is_public_sort_order_idx" ON "ministries"("is_public", "sort_order");
CREATE INDEX "ministries_name_idx" ON "ministries"("name");
CREATE INDEX "ix_ministries_lower_name" ON "ministries"(lower("name"));

CREATE INDEX "ministry_periods_ministry_id_is_active_idx" ON "ministry_periods"("ministry_id", "is_active");
CREATE INDEX "ministry_periods_start_date_idx" ON "ministry_periods"("start_date" DESC);
CREATE UNIQUE INDEX "ministry_periods_ministry_id_name_key" ON "ministry_periods"("ministry_id", "name");
CREATE UNIQUE INDEX "ministry_periods_id_ministry_id_key" ON "ministry_periods"("id", "ministry_id");
CREATE UNIQUE INDEX "ux_ministry_period_active" ON "ministry_periods"("ministry_id") WHERE "is_active" = true;

CREATE INDEX "ministry_positions_ministry_id_is_active_sort_order_idx" ON "ministry_positions"("ministry_id", "is_active", "sort_order");
CREATE UNIQUE INDEX "ministry_positions_ministry_id_code_key" ON "ministry_positions"("ministry_id", "code");
CREATE UNIQUE INDEX "ministry_positions_id_ministry_id_key" ON "ministry_positions"("id", "ministry_id");

CREATE INDEX "ministry_memberships_member_id_joined_at_idx" ON "ministry_memberships"("member_id", "joined_at" DESC);
CREATE INDEX "ministry_memberships_period_id_idx" ON "ministry_memberships"("period_id");
CREATE UNIQUE INDEX "ministry_memberships_id_ministry_id_key" ON "ministry_memberships"("id", "ministry_id");
CREATE INDEX "ix_ministry_memberships_ministry_active" ON "ministry_memberships"("ministry_id") WHERE "left_at" IS NULL;
CREATE UNIQUE INDEX "ux_ministry_membership_active" ON "ministry_memberships"("ministry_id", "member_id") WHERE "left_at" IS NULL;

CREATE INDEX "ministry_assignments_position_id_is_active_idx" ON "ministry_assignments"("position_id", "is_active");
CREATE INDEX "ministry_assignments_ministry_id_is_active_idx" ON "ministry_assignments"("ministry_id", "is_active");
CREATE INDEX "ministry_assignments_membership_id_is_active_idx" ON "ministry_assignments"("membership_id", "is_active");
CREATE INDEX "ix_ministry_assignments_position_active" ON "ministry_assignments"("position_id") WHERE "is_active" = true;
CREATE UNIQUE INDEX "ux_ministry_assignment_member_active" ON "ministry_assignments"("membership_id") WHERE "is_active" = true;

ALTER TABLE "ministries" ADD CONSTRAINT "ministries_category_id_fkey"
    FOREIGN KEY ("category_id") REFERENCES "ministry_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministries" ADD CONSTRAINT "ministries_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministries" ADD CONSTRAINT "ministries_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ministry_periods" ADD CONSTRAINT "ministry_periods_ministry_id_fkey"
    FOREIGN KEY ("ministry_id") REFERENCES "ministries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ministry_positions" ADD CONSTRAINT "ministry_positions_ministry_id_fkey"
    FOREIGN KEY ("ministry_id") REFERENCES "ministries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ministry_memberships" ADD CONSTRAINT "ministry_memberships_ministry_id_fkey"
    FOREIGN KEY ("ministry_id") REFERENCES "ministries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministry_memberships" ADD CONSTRAINT "ministry_memberships_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministry_memberships" ADD CONSTRAINT "ministry_memberships_period_id_ministry_id_fkey"
    FOREIGN KEY ("period_id", "ministry_id") REFERENCES "ministry_periods"("id", "ministry_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministry_memberships" ADD CONSTRAINT "ministry_memberships_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ministry_assignments" ADD CONSTRAINT "ministry_assignments_ministry_id_fkey"
    FOREIGN KEY ("ministry_id") REFERENCES "ministries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministry_assignments" ADD CONSTRAINT "ministry_assignments_membership_id_ministry_id_fkey"
    FOREIGN KEY ("membership_id", "ministry_id") REFERENCES "ministry_memberships"("id", "ministry_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministry_assignments" ADD CONSTRAINT "ministry_assignments_position_id_ministry_id_fkey"
    FOREIGN KEY ("position_id", "ministry_id") REFERENCES "ministry_positions"("id", "ministry_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ministry_assignments" ADD CONSTRAINT "ministry_assignments_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION reject_ministry_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION '% tidak boleh dihapus', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ministry_categories_no_delete
BEFORE DELETE ON "ministry_categories"
FOR EACH ROW EXECUTE FUNCTION reject_ministry_delete();

CREATE TRIGGER ministries_no_delete
BEFORE DELETE ON "ministries"
FOR EACH ROW EXECUTE FUNCTION reject_ministry_delete();

CREATE TRIGGER ministry_periods_no_delete
BEFORE DELETE ON "ministry_periods"
FOR EACH ROW EXECUTE FUNCTION reject_ministry_delete();

CREATE TRIGGER ministry_positions_no_delete
BEFORE DELETE ON "ministry_positions"
FOR EACH ROW EXECUTE FUNCTION reject_ministry_delete();

CREATE TRIGGER ministry_memberships_no_delete
BEFORE DELETE ON "ministry_memberships"
FOR EACH ROW EXECUTE FUNCTION reject_ministry_delete();

CREATE TRIGGER ministry_assignments_no_delete
BEFORE DELETE ON "ministry_assignments"
FOR EACH ROW EXECUTE FUNCTION reject_ministry_delete();

CREATE OR REPLACE FUNCTION enforce_ministry_membership_scope() RETURNS trigger AS $$
DECLARE
    period_row "ministry_periods"%ROWTYPE;
    member_status "member_status";
BEGIN
    SELECT * INTO period_row
    FROM "ministry_periods"
    WHERE "id" = NEW."period_id"
      AND "ministry_id" = NEW."ministry_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'periode keanggotaan tidak sesuai dengan komisi';
    END IF;

    IF NEW."joined_at" < period_row."start_date"
        OR NEW."joined_at" > period_row."end_date"
    THEN
        RAISE EXCEPTION 'tanggal bergabung harus berada di dalam periode';
    END IF;

    IF TG_OP = 'INSERT' THEN
        SELECT "status" INTO member_status
        FROM "members"
        WHERE "id" = NEW."member_id";

        IF NOT FOUND THEN
            RAISE EXCEPTION 'anggota keanggotaan tidak ditemukan';
        END IF;

        IF member_status <> 'ACTIVE' THEN
            RAISE EXCEPTION 'anggota keanggotaan harus aktif';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ministry_memberships_scope
BEFORE INSERT ON "ministry_memberships"
FOR EACH ROW EXECUTE FUNCTION enforce_ministry_membership_scope();

CREATE OR REPLACE FUNCTION enforce_ministry_membership_mutation() RETURNS trigger AS $$
BEGIN
    IF OLD."left_at" IS NOT NULL
        AND (NEW."left_at" IS DISTINCT FROM OLD."left_at")
    THEN
        RAISE EXCEPTION 'keanggotaan komisi sudah tidak aktif';
    END IF;

    IF NEW."ministry_id" IS DISTINCT FROM OLD."ministry_id"
        OR NEW."member_id" IS DISTINCT FROM OLD."member_id"
        OR NEW."period_id" IS DISTINCT FROM OLD."period_id"
        OR NEW."joined_at" IS DISTINCT FROM OLD."joined_at"
    THEN
        RAISE EXCEPTION 'identitas keanggotaan komisi tidak dapat diubah';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ministry_memberships_mutation
BEFORE UPDATE ON "ministry_memberships"
FOR EACH ROW EXECUTE FUNCTION enforce_ministry_membership_mutation();

CREATE OR REPLACE FUNCTION enforce_ministry_assignment_scope() RETURNS trigger AS $$
DECLARE
    membership_row "ministry_memberships"%ROWTYPE;
    period_row "ministry_periods"%ROWTYPE;
    member_status "member_status";
BEGIN
    SELECT * INTO membership_row
    FROM "ministry_memberships"
    WHERE "id" = NEW."membership_id"
      AND "ministry_id" = NEW."ministry_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'keanggotaan penugasan tidak ditemukan';
    END IF;

    SELECT * INTO period_row
    FROM "ministry_periods"
    WHERE "id" = membership_row."period_id"
      AND "ministry_id" = NEW."ministry_id";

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

    IF NEW."start_date" < membership_row."joined_at" THEN
        RAISE EXCEPTION 'penugasan tidak boleh sebelum anggota bergabung';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF membership_row."left_at" IS NOT NULL THEN
            RAISE EXCEPTION 'anggota sudah keluar dari komisi';
        END IF;

        SELECT "status" INTO member_status
        FROM "members"
        WHERE "id" = membership_row."member_id";

        IF NOT FOUND OR member_status <> 'ACTIVE' THEN
            RAISE EXCEPTION 'anggota penugasan harus aktif';
        END IF;

        IF NEW."start_date" > CURRENT_DATE THEN
            RAISE EXCEPTION 'tanggal penugasan tidak boleh melebihi hari ini';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ministry_assignments_scope
BEFORE INSERT OR UPDATE OF "membership_id", "position_id", "start_date", "end_date", "is_active"
ON "ministry_assignments"
FOR EACH ROW EXECUTE FUNCTION enforce_ministry_assignment_scope();

CREATE OR REPLACE VIEW "v_ministry_list" AS
SELECT
    m."id",
    m."code",
    m."name",
    m."category_id",
    c."code" AS "category_code",
    c."name" AS "category_name",
    m."description",
    m."status",
    m."is_public",
    m."sort_order",
    m."established_date",
    (
        SELECT count(*)
        FROM "ministry_memberships" mm
        WHERE mm."ministry_id" = m."id"
          AND mm."left_at" IS NULL
    ) AS "active_member_count",
    p."id" AS "active_period_id",
    p."name" AS "active_period_name",
    p."start_date" AS "active_period_start_date",
    p."end_date" AS "active_period_end_date"
FROM "ministries" m
JOIN "ministry_categories" c ON c."id" = m."category_id"
LEFT JOIN LATERAL (
    SELECT mp."id", mp."name", mp."start_date", mp."end_date"
    FROM "ministry_periods" mp
    WHERE mp."ministry_id" = m."id"
      AND mp."is_active" = true
    ORDER BY mp."start_date" DESC
    LIMIT 1
) p ON true;

CREATE OR REPLACE VIEW "v_ministry_members_active" AS
SELECT
    mm."id" AS "membership_id",
    mm."ministry_id",
    m."code" AS "ministry_code",
    m."name" AS "ministry_name",
    mm."member_id",
    mem."member_number",
    mem."full_name",
    mem."status" AS "member_status",
    mm."period_id",
    mp."name" AS "period_name",
    mm."joined_at",
    a."id" AS "assignment_id",
    pos."id" AS "position_id",
    pos."code" AS "position_code",
    pos."name" AS "position_name",
    a."start_date" AS "assignment_start_date"
FROM "ministry_memberships" mm
JOIN "ministries" m ON m."id" = mm."ministry_id"
JOIN "members" mem ON mem."id" = mm."member_id"
JOIN "ministry_periods" mp ON mp."id" = mm."period_id"
LEFT JOIN "ministry_assignments" a
    ON a."membership_id" = mm."id"
    AND a."is_active" = true
LEFT JOIN "ministry_positions" pos ON pos."id" = a."position_id"
WHERE mm."left_at" IS NULL;

CREATE OR REPLACE VIEW "v_ministry_public" AS
SELECT
    m."id" AS "ministry_id",
    m."code",
    m."name",
    m."description",
    c."name" AS "category_name",
    (
        SELECT count(*)
        FROM "ministry_memberships" mm
        WHERE mm."ministry_id" = m."id"
          AND mm."left_at" IS NULL
    ) AS "active_member_count",
    pos."name" AS "position_name",
    pos."sort_order" AS "position_sort_order",
    mem."full_name",
    mp."name" AS "period_name"
FROM "ministries" m
JOIN "ministry_categories" c ON c."id" = m."category_id"
JOIN "ministry_periods" mp
    ON mp."ministry_id" = m."id"
    AND mp."is_active" = true
LEFT JOIN "ministry_assignments" a
    ON a."ministry_id" = m."id"
    AND a."is_active" = true
LEFT JOIN "ministry_positions" pos
    ON pos."id" = a."position_id"
    AND pos."is_active" = true
LEFT JOIN "ministry_memberships" mm
    ON mm."id" = a."membership_id"
LEFT JOIN "members" mem
    ON mem."id" = mm."member_id"
    AND mem."status" = 'ACTIVE'
WHERE m."status" = 'ACTIVE'
  AND m."is_public" = true;
