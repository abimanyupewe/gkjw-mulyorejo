-- Selaraskan nilai status/action/source finance dengan dev/spec/domains/finance/data.md.

ALTER TABLE "financial_periods" DROP CONSTRAINT "financial_periods_status_check";
ALTER TABLE "financial_periods" DROP CONSTRAINT "financial_periods_closed_check";
ALTER TABLE "financial_periods" DROP CONSTRAINT "financial_periods_reopen_check";

ALTER TABLE "financial_periods"
  ADD CONSTRAINT "financial_periods_status_check" CHECK ("status" IN ('OPEN', 'CLOSED', 'REOPENED')),
  ADD CONSTRAINT "financial_periods_closed_check" CHECK (
    "status" <> 'CLOSED' OR ("closed_at" IS NOT NULL AND "closed_by" IS NOT NULL)
  ),
  ADD CONSTRAINT "financial_periods_reopened_check" CHECK (
    "status" <> 'REOPENED' OR (
      "reopened_at" IS NOT NULL
      AND "reopened_by" IS NOT NULL
      AND length(btrim("reopen_reason")) >= 20
    )
  );

ALTER TABLE "journals" DROP CONSTRAINT "journals_source_type_check";
ALTER TABLE "journals"
  ADD CONSTRAINT "journals_source_type_check" CHECK (
    "source_type" IN ('TRANSACTION', 'TRANSFER', 'OPENING_BALANCE', 'REVERSAL', 'ADJUSTMENT')
  );

ALTER TABLE "transaction_approvals" DROP CONSTRAINT "transaction_approvals_action_check";
ALTER TABLE "transaction_approvals" DROP CONSTRAINT "transaction_approvals_level_check";

UPDATE "transaction_approvals"
SET "action" = CASE "action"
  WHEN 'VERIFY' THEN 'VERIFIED'
  WHEN 'APPROVE' THEN 'APPROVED'
  WHEN 'RETURN' THEN 'RETURNED'
  WHEN 'REJECT' THEN 'REJECTED'
  ELSE "action"
END;

ALTER TABLE "transaction_approvals"
  ADD CONSTRAINT "transaction_approvals_level_check" CHECK ("level" IN ('VERIFICATION', 'APPROVAL')),
  ADD CONSTRAINT "transaction_approvals_action_check" CHECK (
    "action" IN ('VERIFIED', 'APPROVED', 'RETURNED', 'REJECTED')
  ),
  ADD CONSTRAINT "transaction_approvals_notes_check" CHECK (
    "action" NOT IN ('RETURNED', 'REJECTED') OR length(btrim("notes")) >= 10
  );
