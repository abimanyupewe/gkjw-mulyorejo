-- Families core: keluarga, keanggotaan, integritas kepala keluarga, dan view baca.
-- Riwayat keanggotaan memakai baris family_members; tidak ada hard delete.

CREATE TYPE "family_status" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "family_role" AS ENUM ('HEAD', 'SPOUSE', 'CHILD', 'OTHER');

-- Nomor keluarga global, tidak pernah dipakai ulang.
CREATE SEQUENCE "family_number_seq" AS BIGINT START WITH 1 INCREMENT BY 1 MINVALUE 1 NO MAXVALUE CACHE 1;

CREATE TABLE "families" (
    "id" UUID NOT NULL,
    "family_number" VARCHAR(10) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "head_member_id" UUID NOT NULL,
    "address_street" VARCHAR(200),
    "address_rt" VARCHAR(3),
    "address_rw" VARCHAR(3),
    "address_village" VARCHAR(100),
    "address_district" VARCHAR(100),
    "address_city" VARCHAR(100),
    "address_province" VARCHAR(100),
    "address_postal_code" VARCHAR(5),
    "phone" VARCHAR(20),
    "status" "family_status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "families_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "families_family_number_check" CHECK ("family_number" ~ '^FAM-[0-9]{6}$'),
    CONSTRAINT "families_name_check" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "families_address_street_check" CHECK ("address_street" IS NULL OR char_length("address_street") <= 200),
    CONSTRAINT "families_address_rt_check" CHECK ("address_rt" IS NULL OR "address_rt" ~ '^[0-9]{1,3}$'),
    CONSTRAINT "families_address_rw_check" CHECK ("address_rw" IS NULL OR "address_rw" ~ '^[0-9]{1,3}$'),
    CONSTRAINT "families_address_postal_code_check" CHECK ("address_postal_code" IS NULL OR "address_postal_code" ~ '^[0-9]{5}$'),
    CONSTRAINT "families_phone_check" CHECK ("phone" IS NULL OR "phone" ~ '^\+62[0-9]{9,15}$')
);

CREATE TABLE "family_members" (
    "id" UUID NOT NULL,
    "family_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "role" "family_role" NOT NULL,
    "joined_at" DATE NOT NULL,
    "left_at" DATE,
    "reason" VARCHAR(200),
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "family_members_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "family_members_joined_at_check" CHECK ("joined_at" <= CURRENT_DATE),
    CONSTRAINT "family_members_leave_date_check" CHECK (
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

CREATE UNIQUE INDEX "families_family_number_key" ON "families"("family_number");
CREATE INDEX "families_status_idx" ON "families"("status");
CREATE INDEX "families_head_member_id_idx" ON "families"("head_member_id");
CREATE INDEX "families_lower_name_idx" ON "families"(lower("name"));
CREATE INDEX "families_address_city_idx" ON "families"("address_city");

CREATE UNIQUE INDEX "ux_family_members_active_member"
    ON "family_members"("member_id")
    WHERE "left_at" IS NULL;
CREATE UNIQUE INDEX "ux_family_members_active_head"
    ON "family_members"("family_id")
    WHERE "role" = 'HEAD' AND "left_at" IS NULL;
CREATE INDEX "ix_family_members_family_active"
    ON "family_members"("family_id")
    WHERE "left_at" IS NULL;
CREATE INDEX "ix_family_members_family"
    ON "family_members"("family_id");
CREATE INDEX "ix_family_members_member"
    ON "family_members"("member_id", "joined_at" DESC);

ALTER TABLE "families" ADD CONSTRAINT "families_head_member_id_fkey"
    FOREIGN KEY ("head_member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "families" ADD CONSTRAINT "families_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "families" ADD CONSTRAINT "families_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "family_members" ADD CONSTRAINT "family_members_family_id_fkey"
    FOREIGN KEY ("family_id") REFERENCES "families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "family_members" ADD CONSTRAINT "family_members_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "family_members" ADD CONSTRAINT "family_members_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION reject_family_delete() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'families tidak boleh dihapus';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER families_no_delete
BEFORE DELETE ON "families"
FOR EACH ROW EXECUTE FUNCTION reject_family_delete();

CREATE OR REPLACE FUNCTION enforce_family_member_mutation() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'family_members tidak boleh dihapus';
    END IF;

    IF OLD."left_at" IS NOT NULL
        AND (NEW."left_at" IS DISTINCT FROM OLD."left_at")
    THEN
        RAISE EXCEPTION 'keanggotaan keluarga sudah tidak aktif';
    END IF;

    IF NEW."member_id" IS DISTINCT FROM OLD."member_id"
        OR NEW."family_id" IS DISTINCT FROM OLD."family_id"
        OR NEW."joined_at" IS DISTINCT FROM OLD."joined_at"
    THEN
        RAISE EXCEPTION 'identitas keanggotaan keluarga tidak dapat diubah';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER family_members_no_delete_or_identity_change
BEFORE UPDATE OR DELETE ON "family_members"
FOR EACH ROW EXECUTE FUNCTION enforce_family_member_mutation();

CREATE OR REPLACE FUNCTION check_family_integrity(target_family_id uuid) RETURNS void AS $$
DECLARE
    family_row "families"%ROWTYPE;
    head_status "member_status";
BEGIN
    SELECT * INTO family_row FROM "families" WHERE "id" = target_family_id;

    IF NOT FOUND THEN
        RETURN;
    END IF;

    IF family_row."status" = 'ACTIVE' THEN
        IF EXISTS (
            SELECT 1
            FROM "family_members"
            WHERE "family_id" = target_family_id
              AND "member_id" = family_row."head_member_id"
              AND "role" = 'HEAD'
              AND "left_at" IS NULL
        ) THEN
            RETURN;
        END IF;

        SELECT "status" INTO head_status
        FROM "members"
        WHERE "id" = family_row."head_member_id";

        -- Kepala yang sudah meninggal/pindah tetap disimpan sebagai jejak.
        -- Keluarga dapat aktif tanpa kepala aktif dan UI menampilkan peringatan.
        IF head_status IN ('DECEASED', 'TRANSFERRED') THEN
            RETURN;
        END IF;

        RAISE EXCEPTION 'keluarga ACTIVE memerlukan kepala keluarga aktif';
    ELSE
        IF EXISTS (
            SELECT 1
            FROM "family_members"
            WHERE "family_id" = target_family_id
              AND "left_at" IS NULL
        ) THEN
            RAISE EXCEPTION 'keluarga INACTIVE tidak boleh memiliki anggota aktif';
        END IF;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION check_family_integrity_trigger() RETURNS trigger AS $$
BEGIN
    PERFORM check_family_integrity(NEW."id");
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER families_integrity_after_change
AFTER INSERT OR UPDATE OF "head_member_id", "status" ON "families"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION check_family_integrity_trigger();

CREATE OR REPLACE FUNCTION check_family_member_integrity_trigger() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM check_family_integrity(OLD."family_id");
        RETURN NULL;
    END IF;

    PERFORM check_family_integrity(NEW."family_id");

    IF TG_OP = 'UPDATE' AND OLD."family_id" IS DISTINCT FROM NEW."family_id" THEN
        PERFORM check_family_integrity(OLD."family_id");
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER family_members_integrity_after_change
AFTER INSERT OR UPDATE OR DELETE ON "family_members"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION check_family_member_integrity_trigger();

CREATE OR REPLACE FUNCTION enforce_member_family_status() RETURNS trigger AS $$
BEGIN
    IF NEW."status" IN ('DECEASED', 'TRANSFERRED')
        AND EXISTS (
            SELECT 1
            FROM "family_members"
            WHERE "member_id" = NEW."id"
              AND "left_at" IS NULL
        )
    THEN
        RAISE EXCEPTION 'anggota dengan status % masih memiliki keluarga aktif', NEW."status";
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER members_family_integrity
BEFORE UPDATE OF "status" ON "members"
FOR EACH ROW EXECUTE FUNCTION enforce_member_family_status();

CREATE OR REPLACE VIEW "v_family_list" AS
SELECT
    f."id",
    f."family_number",
    f."name",
    f."head_member_id",
    hm."full_name" AS "head_full_name",
    hm."member_number" AS "head_member_number",
    COUNT(fm."id") FILTER (
        WHERE fm."left_at" IS NULL AND m."status" = 'ACTIVE'
    ) AS "active_member_count",
    f."address_city",
    f."address_province",
    f."status",
    f."created_at",
    f."updated_at"
FROM "families" f
JOIN "members" hm ON hm."id" = f."head_member_id"
LEFT JOIN "family_members" fm ON fm."family_id" = f."id"
LEFT JOIN "members" m ON m."id" = fm."member_id"
GROUP BY f."id", hm."id";

CREATE OR REPLACE VIEW "v_family_export" AS
SELECT
    f."family_number",
    f."name",
    hm."full_name" AS "head_full_name",
    COUNT(fm."id") FILTER (
        WHERE fm."left_at" IS NULL AND m."status" = 'ACTIVE'
    ) AS "active_member_count",
    f."address_street",
    f."address_rt",
    f."address_rw",
    f."address_village",
    f."address_district",
    f."address_city",
    f."address_province",
    f."address_postal_code",
    f."phone",
    f."status"
FROM "families" f
JOIN "members" hm ON hm."id" = f."head_member_id"
LEFT JOIN "family_members" fm ON fm."family_id" = f."id"
LEFT JOIN "members" m ON m."id" = fm."member_id"
GROUP BY f."id", hm."id";

CREATE OR REPLACE VIEW "v_member_family_active" AS
SELECT
    fm."member_id",
    fm."family_id",
    f."family_number",
    f."name" AS "family_name",
    fm."role"
FROM "family_members" fm
JOIN "families" f ON f."id" = fm."family_id"
WHERE fm."left_at" IS NULL AND f."status" = 'ACTIVE';
