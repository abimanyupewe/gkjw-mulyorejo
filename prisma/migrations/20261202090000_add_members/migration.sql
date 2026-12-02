-- Members core: kategori, anggota, kontak, riwayat status, transfer, dan konfirmasi kematian minimum.
-- Domain families dan administration akan memperluas tabel terkait pada slice berikutnya.

CREATE TYPE "gender" AS ENUM ('MALE', 'FEMALE');
CREATE TYPE "member_status" AS ENUM ('ACTIVE', 'INACTIVE', 'TRANSFERRED', 'DECEASED');
CREATE TYPE "contact_type" AS ENUM ('PHONE', 'EMAIL', 'WHATSAPP');
CREATE TYPE "transfer_direction" AS ENUM ('IN', 'OUT');

-- Nomor anggota global, tidak pernah dipakai ulang.
CREATE SEQUENCE "member_number_seq" AS BIGINT START WITH 1 INCREMENT BY 1 MINVALUE 1 NO MAXVALUE CACHE 1;

CREATE TABLE "member_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_categories_code_check" CHECK ("code" ~ '^[A-Z][A-Z0-9_]{1,29}$'),
    CONSTRAINT "member_categories_name_check" CHECK (char_length("name") BETWEEN 2 AND 100),
    CONSTRAINT "member_categories_description_check" CHECK ("description" IS NULL OR char_length("description") <= 255)
);

CREATE TABLE "members" (
    "id" UUID NOT NULL,
    "member_number" VARCHAR(10) NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "normalized_name" VARCHAR(100) NOT NULL,
    "gender" "gender" NOT NULL,
    "birth_place" VARCHAR(100),
    "birth_date" DATE,
    "nik" VARCHAR(16),
    "photo_url" TEXT,
    "photo_public_id" VARCHAR(255),
    "category_id" UUID NOT NULL,
    "status" "member_status" NOT NULL DEFAULT 'ACTIVE',
    "address_street" VARCHAR(200),
    "address_rt" VARCHAR(3),
    "address_rw" VARCHAR(3),
    "address_village" VARCHAR(100),
    "address_district" VARCHAR(100),
    "address_city" VARCHAR(100),
    "address_province" VARCHAR(100),
    "address_postal_code" VARCHAR(5),
    "notes" VARCHAR(500),
    "created_by" UUID NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "members_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "members_member_number_check" CHECK ("member_number" ~ '^MBR-[0-9]{6}$'),
    CONSTRAINT "members_full_name_check" CHECK (char_length("full_name") BETWEEN 2 AND 100),
    CONSTRAINT "members_normalized_name_check" CHECK (char_length("normalized_name") BETWEEN 2 AND 100),
    CONSTRAINT "members_birth_place_check" CHECK ("birth_place" IS NULL OR char_length("birth_place") <= 100),
    CONSTRAINT "members_birth_date_check" CHECK ("birth_date" IS NULL OR ("birth_date" >= DATE '1900-01-01' AND "birth_date" <= CURRENT_DATE)),
    CONSTRAINT "members_nik_check" CHECK ("nik" IS NULL OR "nik" ~ '^[0-9]{16}$'),
    CONSTRAINT "members_address_rt_check" CHECK ("address_rt" IS NULL OR "address_rt" ~ '^[0-9]{1,3}$'),
    CONSTRAINT "members_address_rw_check" CHECK ("address_rw" IS NULL OR "address_rw" ~ '^[0-9]{1,3}$'),
    CONSTRAINT "members_address_postal_code_check" CHECK ("address_postal_code" IS NULL OR "address_postal_code" ~ '^[0-9]{5}$'),
    CONSTRAINT "members_notes_check" CHECK ("notes" IS NULL OR char_length("notes") <= 500)
);

CREATE TABLE "member_contacts" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "type" "contact_type" NOT NULL,
    "value" VARCHAR(254) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_contacts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "member_status_histories" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "from_status" "member_status",
    "to_status" "member_status" NOT NULL,
    "effective_date" DATE NOT NULL,
    "reason" VARCHAR(200),
    "actor_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_status_histories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_status_histories_effective_date_check" CHECK ("effective_date" <= CURRENT_DATE),
    CONSTRAINT "member_status_histories_reason_check" CHECK (
        ("from_status" IS NULL AND "reason" IS NULL)
        OR ("reason" IS NOT NULL AND char_length("reason") BETWEEN 10 AND 200)
    )
);

CREATE TABLE "church_transfers" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "direction" "transfer_direction" NOT NULL,
    "church_name" VARCHAR(150) NOT NULL,
    "transfer_date" DATE NOT NULL,
    "letter_number" VARCHAR(50),
    "notes" VARCHAR(500),
    "actor_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "church_transfers_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "church_transfers_church_name_check" CHECK (char_length("church_name") BETWEEN 2 AND 150),
    CONSTRAINT "church_transfers_transfer_date_check" CHECK ("transfer_date" <= CURRENT_DATE),
    CONSTRAINT "church_transfers_letter_number_check" CHECK ("letter_number" IS NULL OR char_length("letter_number") <= 50),
    CONSTRAINT "church_transfers_notes_check" CHECK ("notes" IS NULL OR char_length("notes") <= 500)
);

CREATE TABLE "death_confirmations" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "death_date" DATE NOT NULL,
    "death_place" VARCHAR(150),
    "cause" VARCHAR(150),
    "document_number" VARCHAR(50),
    "notes" VARCHAR(500),
    "confirmed_by" UUID NOT NULL,
    "administration_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "death_confirmations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "death_confirmations_death_date_check" CHECK ("death_date" <= CURRENT_DATE),
    CONSTRAINT "death_confirmations_notes_check" CHECK ("notes" IS NULL OR char_length("notes") <= 500)
);

CREATE UNIQUE INDEX "member_categories_code_key" ON "member_categories"("code");
CREATE INDEX "member_categories_is_active_sort_order_idx" ON "member_categories"("is_active", "sort_order");

CREATE UNIQUE INDEX "members_member_number_key" ON "members"("member_number");
CREATE UNIQUE INDEX "members_nik_key" ON "members"("nik");
CREATE INDEX "members_status_idx" ON "members"("status");
CREATE INDEX "members_category_id_idx" ON "members"("category_id");
CREATE INDEX "members_normalized_name_idx" ON "members"("normalized_name");
CREATE INDEX "members_birth_date_idx" ON "members"("birth_date");

CREATE INDEX "member_contacts_member_id_idx" ON "member_contacts"("member_id");
CREATE UNIQUE INDEX "member_contacts_primary_type_key"
    ON "member_contacts"("member_id", "type")
    WHERE "is_primary" = true;

CREATE INDEX "member_status_histories_member_id_created_at_idx"
    ON "member_status_histories"("member_id", "created_at" DESC);
CREATE INDEX "member_status_histories_actor_id_idx" ON "member_status_histories"("actor_id");

CREATE UNIQUE INDEX "church_transfers_letter_number_key" ON "church_transfers"("letter_number");
CREATE INDEX "church_transfers_member_id_transfer_date_idx"
    ON "church_transfers"("member_id", "transfer_date" DESC);
CREATE INDEX "church_transfers_actor_id_idx" ON "church_transfers"("actor_id");

CREATE UNIQUE INDEX "death_confirmations_member_id_key" ON "death_confirmations"("member_id");

ALTER TABLE "members" ADD CONSTRAINT "members_category_id_fkey"
    FOREIGN KEY ("category_id") REFERENCES "member_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "members" ADD CONSTRAINT "members_created_by_fkey"
    FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "members" ADD CONSTRAINT "members_updated_by_fkey"
    FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "member_contacts" ADD CONSTRAINT "member_contacts_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "member_status_histories" ADD CONSTRAINT "member_status_histories_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "member_status_histories" ADD CONSTRAINT "member_status_histories_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "church_transfers" ADD CONSTRAINT "church_transfers_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "church_transfers" ADD CONSTRAINT "church_transfers_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "death_confirmations" ADD CONSTRAINT "death_confirmations_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "death_confirmations" ADD CONSTRAINT "death_confirmations_confirmed_by_fkey"
    FOREIGN KEY ("confirmed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION reject_member_history_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'member history is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER member_status_histories_no_update
BEFORE UPDATE OR DELETE ON "member_status_histories"
FOR EACH ROW EXECUTE FUNCTION reject_member_history_mutation();

CREATE TRIGGER church_transfers_no_update
BEFORE UPDATE OR DELETE ON "church_transfers"
FOR EACH ROW EXECUTE FUNCTION reject_member_history_mutation();

CREATE TRIGGER death_confirmations_no_update
BEFORE UPDATE OR DELETE ON "death_confirmations"
FOR EACH ROW EXECUTE FUNCTION reject_member_history_mutation();

CREATE OR REPLACE FUNCTION enforce_member_status_integrity() RETURNS trigger AS $$
DECLARE
    latest_direction "transfer_direction";
BEGIN
    IF NEW."status" = 'DECEASED' AND NOT EXISTS (
        SELECT 1 FROM "death_confirmations" WHERE "member_id" = NEW."id"
    ) THEN
        RAISE EXCEPTION 'status DECEASED memerlukan death_confirmations';
    END IF;

    IF NEW."status" = 'TRANSFERRED' THEN
        SELECT "direction" INTO latest_direction
        FROM "church_transfers"
        WHERE "member_id" = NEW."id"
        ORDER BY "created_at" DESC
        LIMIT 1;

        IF latest_direction IS DISTINCT FROM 'OUT' THEN
            RAISE EXCEPTION 'status TRANSFERRED memerlukan catatan transfer keluar';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER members_status_integrity
BEFORE INSERT OR UPDATE OF "status" ON "members"
FOR EACH ROW EXECUTE FUNCTION enforce_member_status_integrity();

INSERT INTO "member_categories" ("id", "code", "name", "description", "is_active", "sort_order")
VALUES
    (gen_random_uuid(), 'BAPTIS', 'Baptis', 'Anggota yang telah dibaptis.', true, 10),
    (gen_random_uuid(), 'SIDI', 'Sidi', 'Anggota yang telah sidi.', true, 20),
    (gen_random_uuid(), 'BELUM_SIDI', 'Belum Sidi', 'Anggota yang belum sidi.', true, 30);
