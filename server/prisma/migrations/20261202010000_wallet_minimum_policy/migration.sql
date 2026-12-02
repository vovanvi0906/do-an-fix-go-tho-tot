-- AlterTable
ALTER TABLE "system_settings" ADD COLUMN     "walletPolicyUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "walletPolicyUpdatedBy" TEXT,
ADD COLUMN     "workerMinimumBalance" INTEGER NOT NULL DEFAULT 500000;

