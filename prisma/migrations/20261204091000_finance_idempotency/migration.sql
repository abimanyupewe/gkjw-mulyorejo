CREATE TABLE "finance_idempotency_keys" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "key" VARCHAR(128) NOT NULL,
    "operation" VARCHAR(50) NOT NULL,
    "request_hash" VARCHAR(64) NOT NULL,
    "resource_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "finance_idempotency_keys_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "finance_idempotency_keys_actor_id_key_operation_key"
  ON "finance_idempotency_keys"("actor_id", "key", "operation");

CREATE INDEX "finance_idempotency_keys_expires_at_idx"
  ON "finance_idempotency_keys"("expires_at");
