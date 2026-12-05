-- Penerima eksternal (mis. peserta event) boleh tidak memiliki email. Baris
-- seperti ini tetap dicatat agar delivery log dapat menyimpan status SKIPPED.
ALTER TABLE "notification_recipients"
  DROP CONSTRAINT "ck_notification_recipient_identity";

ALTER TABLE "notification_recipients"
  ADD CONSTRAINT "ck_notification_recipient_identity"
  CHECK ("user_id" IS NOT NULL OR "user_email" IS NOT NULL OR char_length("user_label") >= 1);

CREATE UNIQUE INDEX "notification_recipients_notification_id_external_email_key"
  ON "notification_recipients" ("notification_id", lower("user_email"))
  WHERE "user_id" IS NULL AND "user_email" IS NOT NULL;
