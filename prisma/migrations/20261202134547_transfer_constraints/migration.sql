-- AlterTable
ALTER TABLE "otps" ADD COLUMN     "transfer_id" UUID;

-- CreateIndex
CREATE INDEX "otps_transfer_id_idx" ON "otps"("transfer_id");

-- AddForeignKey
ALTER TABLE "otps" ADD CONSTRAINT "otps_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "transfers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "transfers"
  ADD CONSTRAINT "transfers_amount_positive" CHECK ("amount" > 0),
  ADD CONSTRAINT "transfers_distinct_accounts"
  CHECK ("from_account_id" <> "to_account_id");

ALTER TABLE "otps"
  ADD CONSTRAINT "otps_transfer_matches_purpose"
  CHECK (("purpose" = 'TRANSFER_CONFIRMATION') = ("transfer_id" IS NOT NULL));

CREATE SEQUENCE "transfer_reference_seq"
AS BIGINT START WITH 1 MINVALUE 1 MAXVALUE 9999999999 NO CYCLE;