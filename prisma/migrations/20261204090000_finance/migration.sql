-- CreateTable
CREATE TABLE "chart_of_accounts" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "account_type" VARCHAR(20) NOT NULL,
    "normal_balance" VARCHAR(10) NOT NULL,
    "parent_id" UUID,
    "is_postable" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chart_of_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_accounts" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "ministry_id" UUID,
    "coa_account_id" UUID NOT NULL,
    "type" VARCHAR(10) NOT NULL,
    "bank_name" VARCHAR(100),
    "bank_account_number" VARCHAR(30),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "type" VARCHAR(10) NOT NULL,
    "coa_account_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_periods" (
    "id" UUID NOT NULL,
    "period_year" SMALLINT NOT NULL,
    "period_month" SMALLINT NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'OPEN',
    "closed_at" TIMESTAMPTZ(6),
    "closed_by" UUID,
    "reopened_at" TIMESTAMPTZ(6),
    "reopened_by" UUID,
    "reopen_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_import_batches" (
    "id" UUID NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_type" VARCHAR(10) NOT NULL,
    "file_size" INTEGER NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PREVIEWED',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "valid_rows" INTEGER NOT NULL DEFAULT 0,
    "invalid_rows" INTEGER NOT NULL DEFAULT 0,
    "preview_payload" JSONB NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "committed_at" TIMESTAMPTZ(6),
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" UUID NOT NULL,
    "transfer_number" VARCHAR(20) NOT NULL,
    "from_account_id" UUID NOT NULL,
    "to_account_id" UUID NOT NULL,
    "transfer_date" DATE NOT NULL,
    "amount" BIGINT NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'DRAFT',
    "last_review_note" VARCHAR(300),
    "submitted_at" TIMESTAMPTZ(6),
    "verified_at" TIMESTAMPTZ(6),
    "verified_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "approved_by" UUID,
    "posted_at" TIMESTAMPTZ(6),
    "posted_by" UUID,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_transactions" (
    "id" UUID NOT NULL,
    "transaction_number" VARCHAR(20) NOT NULL,
    "type" VARCHAR(10) NOT NULL,
    "kind" VARCHAR(10) NOT NULL DEFAULT 'NORMAL',
    "account_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "transaction_date" DATE NOT NULL,
    "amount" BIGINT NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "external_reference" VARCHAR(100),
    "notes" VARCHAR(500),
    "status" VARCHAR(10) NOT NULL DEFAULT 'DRAFT',
    "correction_of_id" UUID,
    "import_batch_id" UUID,
    "last_review_note" VARCHAR(300),
    "submitted_at" TIMESTAMPTZ(6),
    "verified_at" TIMESTAMPTZ(6),
    "verified_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "approved_by" UUID,
    "posted_at" TIMESTAMPTZ(6),
    "posted_by" UUID,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "financial_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_approvals" (
    "id" UUID NOT NULL,
    "subject_type" VARCHAR(20) NOT NULL,
    "transaction_id" UUID,
    "transfer_id" UUID,
    "level" VARCHAR(20) NOT NULL,
    "action" VARCHAR(20) NOT NULL,
    "actor_id" UUID NOT NULL,
    "notes" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journals" (
    "id" UUID NOT NULL,
    "journal_number" VARCHAR(20) NOT NULL,
    "journal_date" DATE NOT NULL,
    "source_type" VARCHAR(20) NOT NULL,
    "source_id" UUID NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "reversal_of_journal_id" UUID,
    "posted_by" UUID NOT NULL,
    "posted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_lines" (
    "id" UUID NOT NULL,
    "journal_id" UUID NOT NULL,
    "line_no" SMALLINT NOT NULL,
    "coa_account_id" UUID NOT NULL,
    "debit" BIGINT NOT NULL DEFAULT 0,
    "credit" BIGINT NOT NULL DEFAULT 0,
    "memo" VARCHAR(200),

    CONSTRAINT "journal_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opening_balances" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'DRAFT',
    "notes" VARCHAR(500),
    "journal_id" UUID,
    "verified_at" TIMESTAMPTZ(6),
    "verified_by" UUID,
    "posted_at" TIMESTAMPTZ(6),
    "posted_by" UUID,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "opening_balances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "chart_of_accounts_code_key" ON "chart_of_accounts"("code");

-- CreateIndex
CREATE INDEX "chart_of_accounts_parent_id_idx" ON "chart_of_accounts"("parent_id");

-- CreateIndex
CREATE INDEX "chart_of_accounts_account_type_idx" ON "chart_of_accounts"("account_type");

-- CreateIndex
CREATE INDEX "chart_of_accounts_is_active_idx" ON "chart_of_accounts"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "financial_accounts_code_key" ON "financial_accounts"("code");

-- CreateIndex
CREATE UNIQUE INDEX "financial_accounts_coa_account_id_key" ON "financial_accounts"("coa_account_id");

-- CreateIndex
CREATE INDEX "financial_accounts_ministry_id_idx" ON "financial_accounts"("ministry_id");

-- CreateIndex
CREATE INDEX "financial_accounts_is_active_idx" ON "financial_accounts"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_categories_code_key" ON "transaction_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "financial_periods_period_year_period_month_key" ON "financial_periods"("period_year", "period_month");

-- CreateIndex
CREATE INDEX "financial_import_batches_created_by_created_at_idx" ON "financial_import_batches"("created_by", "created_at" DESC);

-- CreateIndex
CREATE INDEX "financial_import_batches_status_expires_at_idx" ON "financial_import_batches"("status", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "transfers_transfer_number_key" ON "transfers"("transfer_number");

-- CreateIndex
CREATE INDEX "transfers_from_account_id_transfer_date_idx" ON "transfers"("from_account_id", "transfer_date" DESC);

-- CreateIndex
CREATE INDEX "transfers_to_account_id_transfer_date_idx" ON "transfers"("to_account_id", "transfer_date" DESC);

-- CreateIndex
CREATE INDEX "transfers_status_idx" ON "transfers"("status");

-- CreateIndex
CREATE UNIQUE INDEX "financial_transactions_transaction_number_key" ON "financial_transactions"("transaction_number");

-- CreateIndex
CREATE INDEX "financial_transactions_account_id_transaction_date_idx" ON "financial_transactions"("account_id", "transaction_date" DESC);

-- CreateIndex
CREATE INDEX "financial_transactions_status_idx" ON "financial_transactions"("status");

-- CreateIndex
CREATE INDEX "financial_transactions_category_id_idx" ON "financial_transactions"("category_id");

-- CreateIndex
CREATE INDEX "financial_transactions_transaction_date_idx" ON "financial_transactions"("transaction_date");

-- CreateIndex
CREATE INDEX "financial_transactions_import_batch_id_idx" ON "financial_transactions"("import_batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "financial_transactions_account_id_external_reference_key" ON "financial_transactions"("account_id", "external_reference");

-- CreateIndex
CREATE INDEX "transaction_approvals_transaction_id_created_at_idx" ON "transaction_approvals"("transaction_id", "created_at");

-- CreateIndex
CREATE INDEX "transaction_approvals_transfer_id_created_at_idx" ON "transaction_approvals"("transfer_id", "created_at");

-- CreateIndex
CREATE INDEX "transaction_approvals_actor_id_idx" ON "transaction_approvals"("actor_id");

-- CreateIndex
CREATE UNIQUE INDEX "journals_journal_number_key" ON "journals"("journal_number");

-- CreateIndex
CREATE UNIQUE INDEX "journals_reversal_of_journal_id_key" ON "journals"("reversal_of_journal_id");

-- CreateIndex
CREATE INDEX "journals_journal_date_idx" ON "journals"("journal_date");

-- CreateIndex
CREATE UNIQUE INDEX "journals_source_type_source_id_key" ON "journals"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "journal_lines_journal_id_idx" ON "journal_lines"("journal_id");

-- CreateIndex
CREATE INDEX "journal_lines_coa_account_id_idx" ON "journal_lines"("coa_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "journal_lines_journal_id_line_no_key" ON "journal_lines"("journal_id", "line_no");

-- CreateIndex
CREATE UNIQUE INDEX "opening_balances_journal_id_key" ON "opening_balances"("journal_id");

-- CreateIndex
CREATE UNIQUE INDEX "opening_balances_account_id_period_id_key" ON "opening_balances"("account_id", "period_id");

-- AddForeignKey
ALTER TABLE "chart_of_accounts" ADD CONSTRAINT "chart_of_accounts_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chart_of_accounts" ADD CONSTRAINT "chart_of_accounts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chart_of_accounts" ADD CONSTRAINT "chart_of_accounts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_accounts" ADD CONSTRAINT "financial_accounts_ministry_id_fkey" FOREIGN KEY ("ministry_id") REFERENCES "ministries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_accounts" ADD CONSTRAINT "financial_accounts_coa_account_id_fkey" FOREIGN KEY ("coa_account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_accounts" ADD CONSTRAINT "financial_accounts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_accounts" ADD CONSTRAINT "financial_accounts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_categories" ADD CONSTRAINT "transaction_categories_coa_account_id_fkey" FOREIGN KEY ("coa_account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_categories" ADD CONSTRAINT "transaction_categories_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_categories" ADD CONSTRAINT "transaction_categories_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_periods" ADD CONSTRAINT "financial_periods_closed_by_fkey" FOREIGN KEY ("closed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_periods" ADD CONSTRAINT "financial_periods_reopened_by_fkey" FOREIGN KEY ("reopened_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_import_batches" ADD CONSTRAINT "financial_import_batches_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from_account_id_fkey" FOREIGN KEY ("from_account_id") REFERENCES "financial_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "financial_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "financial_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "transaction_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_correction_of_id_fkey" FOREIGN KEY ("correction_of_id") REFERENCES "financial_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "financial_import_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_approvals" ADD CONSTRAINT "transaction_approvals_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "financial_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_approvals" ADD CONSTRAINT "transaction_approvals_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "transfers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_approvals" ADD CONSTRAINT "transaction_approvals_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_reversal_of_journal_id_fkey" FOREIGN KEY ("reversal_of_journal_id") REFERENCES "journals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_coa_account_id_fkey" FOREIGN KEY ("coa_account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opening_balances" ADD CONSTRAINT "opening_balances_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "financial_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opening_balances" ADD CONSTRAINT "opening_balances_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "financial_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opening_balances" ADD CONSTRAINT "opening_balances_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opening_balances" ADD CONSTRAINT "opening_balances_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opening_balances" ADD CONSTRAINT "opening_balances_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opening_balances" ADD CONSTRAINT "opening_balances_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ============================================================
-- Finance constraints
-- ============================================================

ALTER TABLE "chart_of_accounts"
  ADD CONSTRAINT "chart_of_accounts_code_check" CHECK ("code" ~ '^[A-Za-z0-9._-]{1,20}$'),
  ADD CONSTRAINT "chart_of_accounts_name_check" CHECK (length(btrim("name")) BETWEEN 2 AND 100),
  ADD CONSTRAINT "chart_of_accounts_type_check" CHECK ("account_type" IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
  ADD CONSTRAINT "chart_of_accounts_normal_balance_check" CHECK ("normal_balance" IN ('DEBIT', 'CREDIT')),
  ADD CONSTRAINT "chart_of_accounts_parent_check" CHECK ("parent_id" IS NULL OR "parent_id" <> "id");

ALTER TABLE "financial_accounts"
  ADD CONSTRAINT "financial_accounts_code_check" CHECK ("code" ~ '^[A-Za-z0-9._-]{1,20}$'),
  ADD CONSTRAINT "financial_accounts_name_check" CHECK (length(btrim("name")) BETWEEN 2 AND 100),
  ADD CONSTRAINT "financial_accounts_type_check" CHECK ("type" IN ('CASH', 'BANK')),
  ADD CONSTRAINT "financial_accounts_bank_check" CHECK (
    "type" <> 'BANK' OR (btrim(coalesce("bank_name", '')) <> '' AND btrim(coalesce("bank_account_number", '')) <> '')
  );

ALTER TABLE "transaction_categories"
  ADD CONSTRAINT "transaction_categories_code_check" CHECK ("code" ~ '^[A-Za-z0-9._-]{1,30}$'),
  ADD CONSTRAINT "transaction_categories_name_check" CHECK (length(btrim("name")) BETWEEN 2 AND 100),
  ADD CONSTRAINT "transaction_categories_type_check" CHECK ("type" IN ('INCOME', 'EXPENSE')),
  ADD CONSTRAINT "transaction_categories_sort_order_check" CHECK ("sort_order" >= 0);

ALTER TABLE "financial_periods"
  ADD CONSTRAINT "financial_periods_year_check" CHECK ("period_year" BETWEEN 2000 AND 2100),
  ADD CONSTRAINT "financial_periods_month_check" CHECK ("period_month" BETWEEN 1 AND 12),
  ADD CONSTRAINT "financial_periods_status_check" CHECK ("status" IN ('OPEN', 'CLOSED')),
  ADD CONSTRAINT "financial_periods_closed_check" CHECK (
    ("status" = 'CLOSED' AND "closed_at" IS NOT NULL AND "closed_by" IS NOT NULL)
    OR ("status" = 'OPEN')
  ),
  ADD CONSTRAINT "financial_periods_reopen_check" CHECK (
    ("reopened_at" IS NULL AND "reopened_by" IS NULL AND "reopen_reason" IS NULL)
    OR ("reopened_at" IS NOT NULL AND "reopened_by" IS NOT NULL AND length(btrim("reopen_reason")) BETWEEN 5 AND 1000)
  );

ALTER TABLE "financial_transactions"
  ADD CONSTRAINT "financial_transactions_amount_check" CHECK ("amount" BETWEEN 1 AND 999999999999),
  ADD CONSTRAINT "financial_transactions_description_check" CHECK (length(btrim("description")) BETWEEN 5 AND 500),
  ADD CONSTRAINT "financial_transactions_type_check" CHECK ("type" IN ('INCOME', 'EXPENSE')),
  ADD CONSTRAINT "financial_transactions_kind_check" CHECK ("kind" IN ('NORMAL', 'REVERSAL', 'ADJUSTMENT')),
  ADD CONSTRAINT "financial_transactions_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'VERIFIED', 'APPROVED', 'POSTED')),
  ADD CONSTRAINT "financial_transactions_correction_check" CHECK ("correction_of_id" IS NULL OR "correction_of_id" <> "id"),
  ADD CONSTRAINT "financial_transactions_kind_reference_check" CHECK (
    ("kind" = 'NORMAL' AND "correction_of_id" IS NULL)
    OR ("kind" IN ('REVERSAL', 'ADJUSTMENT') AND "correction_of_id" IS NOT NULL)
  ),
  ADD CONSTRAINT "financial_transactions_posted_check" CHECK (
    "status" <> 'POSTED' OR ("posted_at" IS NOT NULL AND "posted_by" IS NOT NULL)
  ),
  ADD CONSTRAINT "financial_transactions_verified_check" CHECK (
    "status" NOT IN ('VERIFIED', 'APPROVED', 'POSTED') OR ("verified_at" IS NOT NULL AND "verified_by" IS NOT NULL)
  ),
  ADD CONSTRAINT "financial_transactions_approved_check" CHECK (
    "status" <> 'APPROVED' OR ("approved_at" IS NOT NULL AND "approved_by" IS NOT NULL)
  );

ALTER TABLE "transaction_approvals"
  ADD CONSTRAINT "transaction_approvals_subject_check" CHECK (
    ("subject_type" = 'TRANSACTION' AND "transaction_id" IS NOT NULL AND "transfer_id" IS NULL)
    OR ("subject_type" = 'TRANSFER' AND "transfer_id" IS NOT NULL AND "transaction_id" IS NULL)
  ),
  ADD CONSTRAINT "transaction_approvals_level_check" CHECK ("level" IN ('VERIFICATION', 'APPROVAL', 'REVIEW')),
  ADD CONSTRAINT "transaction_approvals_action_check" CHECK ("action" IN ('VERIFY', 'APPROVE', 'RETURN', 'REJECT'));

ALTER TABLE "journals"
  ADD CONSTRAINT "journals_source_type_check" CHECK ("source_type" IN ('TRANSACTION', 'TRANSFER', 'OPENING_BALANCE', 'REVERSAL')),
  ADD CONSTRAINT "journals_description_check" CHECK (length(btrim("description")) BETWEEN 5 AND 500);

ALTER TABLE "journal_lines"
  ADD CONSTRAINT "journal_lines_line_no_check" CHECK ("line_no" > 0),
  ADD CONSTRAINT "journal_lines_amount_check" CHECK ("debit" >= 0 AND "credit" >= 0 AND "debit" <= 999999999999 AND "credit" <= 999999999999),
  ADD CONSTRAINT "journal_lines_one_side_check" CHECK (
    ("debit" > 0 AND "credit" = 0) OR ("debit" = 0 AND "credit" > 0)
  );

ALTER TABLE "transfers"
  ADD CONSTRAINT "transfers_amount_check" CHECK ("amount" BETWEEN 1 AND 999999999999),
  ADD CONSTRAINT "transfers_description_check" CHECK (length(btrim("description")) BETWEEN 5 AND 500),
  ADD CONSTRAINT "transfers_accounts_check" CHECK ("from_account_id" <> "to_account_id"),
  ADD CONSTRAINT "transfers_status_check" CHECK ("status" IN ('DRAFT', 'SUBMITTED', 'VERIFIED', 'APPROVED', 'POSTED')),
  ADD CONSTRAINT "transfers_posted_check" CHECK (
    "status" <> 'POSTED' OR ("posted_at" IS NOT NULL AND "posted_by" IS NOT NULL)
  ),
  ADD CONSTRAINT "transfers_verified_check" CHECK (
    "status" NOT IN ('VERIFIED', 'APPROVED', 'POSTED') OR ("verified_at" IS NOT NULL AND "verified_by" IS NOT NULL)
  ),
  ADD CONSTRAINT "transfers_approved_check" CHECK (
    "status" NOT IN ('APPROVED', 'POSTED') OR ("approved_at" IS NOT NULL AND "approved_by" IS NOT NULL)
  );

ALTER TABLE "opening_balances"
  ADD CONSTRAINT "opening_balances_amount_check" CHECK ("amount" BETWEEN 0 AND 999999999999),
  ADD CONSTRAINT "opening_balances_status_check" CHECK ("status" IN ('DRAFT', 'VERIFIED', 'POSTED')),
  ADD CONSTRAINT "opening_balances_posted_check" CHECK (
    "status" <> 'POSTED' OR ("posted_at" IS NOT NULL AND "posted_by" IS NOT NULL)
  ),
  ADD CONSTRAINT "opening_balances_verified_check" CHECK (
    "status" NOT IN ('VERIFIED', 'POSTED') OR ("verified_at" IS NOT NULL AND "verified_by" IS NOT NULL)
  );

ALTER TABLE "financial_import_batches"
  ADD CONSTRAINT "financial_import_batches_file_type_check" CHECK ("file_type" IN ('CSV', 'XLSX')),
  ADD CONSTRAINT "financial_import_batches_file_size_check" CHECK ("file_size" BETWEEN 1 AND 5242880),
  ADD CONSTRAINT "financial_import_batches_status_check" CHECK ("status" IN ('PREVIEWED', 'COMMITTED', 'EXPIRED', 'FAILED')),
  ADD CONSTRAINT "financial_import_batches_rows_check" CHECK (
    "total_rows" >= 0 AND "valid_rows" >= 0 AND "invalid_rows" >= 0 AND "total_rows" = "valid_rows" + "invalid_rows"
  );

CREATE UNIQUE INDEX "financial_transactions_reversal_correction_key"
  ON "financial_transactions" ("correction_of_id")
  WHERE "kind" = 'REVERSAL';

CREATE SEQUENCE "financial_transaction_number_seq" START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE "financial_journal_number_seq" START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE "financial_transfer_number_seq" START WITH 1 INCREMENT BY 1;

-- ============================================================
-- Finance integrity functions and triggers
-- ============================================================

CREATE OR REPLACE FUNCTION fn_finance_assert_period_open(p_date DATE)
RETURNS VOID AS $$
DECLARE
  v_status VARCHAR(10);
BEGIN
  SELECT status INTO v_status
  FROM financial_periods
  WHERE period_year = EXTRACT(YEAR FROM p_date)::INT
    AND period_month = EXTRACT(MONTH FROM p_date)::INT;

  IF v_status = 'CLOSED' THEN
    RAISE EXCEPTION 'FIN_PERIOD_CLOSED' USING ERRCODE = 'P0001';
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_finance_transaction_period_guard()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM fn_finance_assert_period_open(NEW.transaction_date);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER financial_transactions_period_guard
BEFORE INSERT OR UPDATE OF transaction_date ON financial_transactions
FOR EACH ROW EXECUTE FUNCTION fn_finance_transaction_period_guard();

CREATE OR REPLACE FUNCTION fn_finance_transfer_period_guard()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM fn_finance_assert_period_open(NEW.transfer_date);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transfers_period_guard
BEFORE INSERT OR UPDATE OF transfer_date ON transfers
FOR EACH ROW EXECUTE FUNCTION fn_finance_transfer_period_guard();

CREATE OR REPLACE FUNCTION fn_finance_opening_period_guard()
RETURNS TRIGGER AS $$
DECLARE
  v_status VARCHAR(10);
BEGIN
  SELECT status INTO v_status FROM financial_periods WHERE id = NEW.period_id;
  IF v_status = 'CLOSED' THEN
    RAISE EXCEPTION 'FIN_PERIOD_CLOSED' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER opening_balances_period_guard
BEFORE INSERT OR UPDATE OF period_id ON opening_balances
FOR EACH ROW EXECUTE FUNCTION fn_finance_opening_period_guard();

CREATE OR REPLACE FUNCTION fn_finance_guard_transaction()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'POSTED' THEN
    RAISE EXCEPTION 'FIN_TRANSACTION_LOCKED' USING ERRCODE = 'P0001';
  END IF;

  IF OLD.status <> 'DRAFT' AND (
    NEW.type <> OLD.type OR NEW.kind <> OLD.kind OR NEW.account_id <> OLD.account_id
    OR NEW.category_id <> OLD.category_id OR NEW.transaction_date <> OLD.transaction_date
    OR NEW.amount <> OLD.amount OR NEW.description <> OLD.description
    OR coalesce(NEW.external_reference, '') <> coalesce(OLD.external_reference, '')
    OR coalesce(NEW.correction_of_id::text, '') <> coalesce(OLD.correction_of_id::text, '')
    OR coalesce(NEW.import_batch_id::text, '') <> coalesce(OLD.import_batch_id::text, '')
    OR NEW.created_by <> OLD.created_by
  ) THEN
    RAISE EXCEPTION 'FIN_TRANSACTION_LOCKED' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.status <> OLD.status AND NOT (
    (OLD.status = 'DRAFT' AND NEW.status IN ('DRAFT', 'SUBMITTED'))
    OR (OLD.status = 'SUBMITTED' AND NEW.status IN ('DRAFT', 'VERIFIED'))
    OR (OLD.status = 'VERIFIED' AND NEW.status IN ('DRAFT', 'APPROVED', 'POSTED'))
    OR (OLD.status = 'APPROVED' AND NEW.status = 'POSTED')
  ) THEN
    RAISE EXCEPTION 'FIN_INVALID_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER financial_transactions_status_guard
BEFORE UPDATE ON financial_transactions
FOR EACH ROW EXECUTE FUNCTION fn_finance_guard_transaction();

CREATE OR REPLACE FUNCTION fn_finance_guard_transfer()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'POSTED' THEN
    RAISE EXCEPTION 'FIN_TRANSFER_LOCKED' USING ERRCODE = 'P0001';
  END IF;

  IF OLD.status <> 'DRAFT' AND (
    NEW.from_account_id <> OLD.from_account_id OR NEW.to_account_id <> OLD.to_account_id
    OR NEW.transfer_date <> OLD.transfer_date OR NEW.amount <> OLD.amount
    OR NEW.description <> OLD.description OR NEW.created_by <> OLD.created_by
  ) THEN
    RAISE EXCEPTION 'FIN_TRANSFER_LOCKED' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.status <> OLD.status AND NOT (
    (OLD.status = 'DRAFT' AND NEW.status IN ('DRAFT', 'SUBMITTED'))
    OR (OLD.status = 'SUBMITTED' AND NEW.status IN ('DRAFT', 'VERIFIED'))
    OR (OLD.status = 'VERIFIED' AND NEW.status IN ('DRAFT', 'APPROVED'))
    OR (OLD.status = 'APPROVED' AND NEW.status = 'POSTED')
  ) THEN
    RAISE EXCEPTION 'FIN_INVALID_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transfers_status_guard
BEFORE UPDATE ON transfers
FOR EACH ROW EXECUTE FUNCTION fn_finance_guard_transfer();

CREATE OR REPLACE FUNCTION fn_finance_guard_opening_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'POSTED' THEN
    RAISE EXCEPTION 'FIN_OPENING_BALANCE_LOCKED' USING ERRCODE = 'P0001';
  END IF;

  IF OLD.status <> 'DRAFT' AND (
    NEW.account_id <> OLD.account_id OR NEW.period_id <> OLD.period_id
    OR NEW.amount <> OLD.amount OR coalesce(NEW.notes, '') <> coalesce(OLD.notes, '')
    OR NEW.created_by <> OLD.created_by
  ) THEN
    RAISE EXCEPTION 'FIN_OPENING_BALANCE_LOCKED' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.status <> OLD.status AND NOT (
    (OLD.status = 'DRAFT' AND NEW.status IN ('DRAFT', 'VERIFIED'))
    OR (OLD.status = 'VERIFIED' AND NEW.status = 'POSTED')
  ) THEN
    RAISE EXCEPTION 'FIN_INVALID_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER opening_balances_status_guard
BEFORE UPDATE ON opening_balances
FOR EACH ROW EXECUTE FUNCTION fn_finance_guard_opening_balance();

CREATE OR REPLACE FUNCTION fn_finance_reject_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'FIN_IMMUTABLE_RECORD' USING ERRCODE = 'P0001';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER journals_immutable
BEFORE UPDATE OR DELETE ON journals
FOR EACH ROW EXECUTE FUNCTION fn_finance_reject_mutation();

CREATE TRIGGER journal_lines_immutable
BEFORE UPDATE OR DELETE ON journal_lines
FOR EACH ROW EXECUTE FUNCTION fn_finance_reject_mutation();

CREATE TRIGGER transaction_approvals_immutable
BEFORE UPDATE OR DELETE ON transaction_approvals
FOR EACH ROW EXECUTE FUNCTION fn_finance_reject_mutation();

CREATE OR REPLACE FUNCTION fn_finance_assert_journal_balanced()
RETURNS TRIGGER AS $$
DECLARE
  v_journal_id UUID;
  v_debit BIGINT;
  v_credit BIGINT;
BEGIN
  v_journal_id := COALESCE(NEW.journal_id, OLD.journal_id);
  SELECT coalesce(sum(debit), 0), coalesce(sum(credit), 0)
  INTO v_debit, v_credit
  FROM journal_lines
  WHERE journal_id = v_journal_id;

  IF v_debit <> v_credit THEN
    RAISE EXCEPTION 'FIN_JOURNAL_UNBALANCED' USING ERRCODE = 'P0001';
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER journal_lines_balanced
AFTER INSERT OR UPDATE OR DELETE ON journal_lines
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION fn_finance_assert_journal_balanced();

CREATE OR REPLACE FUNCTION fn_finance_validate_category_coa()
RETURNS TRIGGER AS $$
DECLARE
  v_type VARCHAR(20);
  v_postable BOOLEAN;
  v_active BOOLEAN;
BEGIN
  SELECT account_type, is_postable, is_active INTO v_type, v_postable, v_active
  FROM chart_of_accounts WHERE id = NEW.coa_account_id;

  IF NOT FOUND OR NOT v_postable OR NOT v_active THEN
    RAISE EXCEPTION 'FIN_COA_NOT_POSTABLE' USING ERRCODE = 'P0001';
  END IF;

  IF (NEW.type = 'INCOME' AND v_type <> 'REVENUE')
     OR (NEW.type = 'EXPENSE' AND v_type <> 'EXPENSE') THEN
    RAISE EXCEPTION 'FIN_CATEGORY_COA_MISMATCH' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transaction_categories_coa_guard
BEFORE INSERT OR UPDATE OF coa_account_id, type ON transaction_categories
FOR EACH ROW EXECUTE FUNCTION fn_finance_validate_category_coa();

CREATE OR REPLACE FUNCTION fn_finance_validate_account_coa()
RETURNS TRIGGER AS $$
DECLARE
  v_type VARCHAR(20);
  v_postable BOOLEAN;
  v_active BOOLEAN;
BEGIN
  SELECT account_type, is_postable, is_active INTO v_type, v_postable, v_active
  FROM chart_of_accounts WHERE id = NEW.coa_account_id;

  IF NOT FOUND OR NOT v_postable OR NOT v_active OR v_type <> 'ASSET' THEN
    RAISE EXCEPTION 'FIN_ACCOUNT_COA_MISMATCH' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER financial_accounts_coa_guard
BEFORE INSERT OR UPDATE OF coa_account_id ON financial_accounts
FOR EACH ROW EXECUTE FUNCTION fn_finance_validate_account_coa();

CREATE OR REPLACE FUNCTION fn_finance_prevent_coa_cycle()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.parent_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.parent_id = NEW.id THEN
    RAISE EXCEPTION 'FIN_COA_CYCLE' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    WITH RECURSIVE ancestors AS (
      SELECT id, parent_id FROM chart_of_accounts WHERE id = NEW.parent_id
      UNION ALL
      SELECT c.id, c.parent_id FROM chart_of_accounts c
      JOIN ancestors a ON c.id = a.parent_id
    )
    SELECT 1 FROM ancestors WHERE id = NEW.id
  ) THEN
    RAISE EXCEPTION 'FIN_COA_CYCLE' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER chart_of_accounts_cycle_guard
BEFORE INSERT OR UPDATE OF parent_id ON chart_of_accounts
FOR EACH ROW EXECUTE FUNCTION fn_finance_prevent_coa_cycle();

-- ============================================================
-- Finance reporting views
-- ============================================================

CREATE OR REPLACE VIEW v_financial_account_balances AS
SELECT
  fa.id AS account_id,
  fa.code,
  fa.name,
  fa.ministry_id,
  m.name AS ministry_name,
  fa.coa_account_id,
  COALESCE(SUM(jl.debit), 0)::BIGINT AS total_debit,
  COALESCE(SUM(jl.credit), 0)::BIGINT AS total_credit,
  COALESCE(SUM(jl.debit - jl.credit), 0)::BIGINT AS balance
FROM financial_accounts fa
LEFT JOIN ministries m ON m.id = fa.ministry_id
LEFT JOIN journal_lines jl ON jl.coa_account_id = fa.coa_account_id
LEFT JOIN journals j ON j.id = jl.journal_id
GROUP BY fa.id, fa.code, fa.name, fa.ministry_id, m.name, fa.coa_account_id;

CREATE OR REPLACE VIEW v_finance_monthly_summary AS
SELECT
  date_trunc('month', ft.transaction_date)::DATE AS period_start,
  ft.type,
  SUM(ft.amount)::BIGINT AS total_amount,
  COUNT(*)::INT AS transaction_count
FROM financial_transactions ft
WHERE ft.status = 'POSTED' AND ft.deleted_at IS NULL
GROUP BY 1, ft.type;

CREATE OR REPLACE VIEW v_finance_category_summary AS
SELECT
  date_trunc('month', ft.transaction_date)::DATE AS period_start,
  ft.category_id,
  tc.code AS category_code,
  tc.name AS category_name,
  ft.type,
  SUM(ft.amount)::BIGINT AS total_amount,
  COUNT(*)::INT AS transaction_count
FROM financial_transactions ft
JOIN transaction_categories tc ON tc.id = ft.category_id
WHERE ft.status = 'POSTED' AND ft.deleted_at IS NULL
GROUP BY 1, ft.category_id, tc.code, tc.name, ft.type;
