-- CreateEnum
CREATE TYPE "Moneda" AS ENUM ('ORO', 'PERLAS');

-- AlterTable "Donation": normalize existing free-text "moneda" data into the
-- new enum instead of dropping the column, to avoid data loss on values that
-- were already loaded (production may have typos/casing not present locally
-- — anything outside ORO/PERLAS falls back to ORO rather than failing the
-- migration).
ALTER TABLE "Donation" ADD COLUMN "moneda_new" "Moneda";

UPDATE "Donation"
SET "moneda_new" = CASE
  WHEN UPPER(TRIM("moneda")) IN ('ORO', 'PERLAS') THEN UPPER(TRIM("moneda"))::"Moneda"
  ELSE 'ORO'::"Moneda"
END;

ALTER TABLE "Donation" ALTER COLUMN "moneda_new" SET NOT NULL;
ALTER TABLE "Donation" DROP COLUMN "moneda";
ALTER TABLE "Donation" RENAME COLUMN "moneda_new" TO "moneda";

-- AlterTable "DonationRule": same normalization strategy as "Donation".
ALTER TABLE "DonationRule" ADD COLUMN "moneda_new" "Moneda";

UPDATE "DonationRule"
SET "moneda_new" = CASE
  WHEN UPPER(TRIM("moneda")) IN ('ORO', 'PERLAS') THEN UPPER(TRIM("moneda"))::"Moneda"
  ELSE 'ORO'::"Moneda"
END;

ALTER TABLE "DonationRule" ALTER COLUMN "moneda_new" SET NOT NULL;
ALTER TABLE "DonationRule" DROP COLUMN "moneda";
ALTER TABLE "DonationRule" RENAME COLUMN "moneda_new" TO "moneda";
