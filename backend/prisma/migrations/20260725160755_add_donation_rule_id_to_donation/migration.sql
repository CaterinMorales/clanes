-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "donationRuleId" TEXT;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_donationRuleId_fkey" FOREIGN KEY ("donationRuleId") REFERENCES "DonationRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
