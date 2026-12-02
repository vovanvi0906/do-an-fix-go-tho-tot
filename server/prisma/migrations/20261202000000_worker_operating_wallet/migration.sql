-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "WalletTransactionType" ADD VALUE 'DEPOSIT';
ALTER TYPE "WalletTransactionType" ADD VALUE 'COMMISSION';
ALTER TYPE "WalletTransactionType" ADD VALUE 'BONUS';
ALTER TYPE "WalletTransactionType" ADD VALUE 'FEE';
ALTER TYPE "WalletTransactionType" ADD VALUE 'WITHDRAW_REFUND';

-- AlterTable
ALTER TABLE "wallet_transactions" ADD COLUMN     "actorId" TEXT,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "note" TEXT;

-- CreateTable
CREATE TABLE "platform_bank_accounts" (
    "id" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "bankCode" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "holderName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worker_wallet_requests" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "clientRequestId" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "transferCode" TEXT NOT NULL,
    "platformBankAccountId" TEXT,
    "bankAccountVersionId" TEXT,
    "note" TEXT,
    "reviewedBy" TEXT,
    "reviewNote" TEXT,
    "bankTransferRef" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worker_wallet_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_bank_accounts_bankCode_accountNumber_key" ON "platform_bank_accounts"("bankCode", "accountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "worker_wallet_requests_transferCode_key" ON "worker_wallet_requests"("transferCode");

-- CreateIndex
CREATE UNIQUE INDEX "worker_wallet_requests_bankTransferRef_key" ON "worker_wallet_requests"("bankTransferRef");

-- CreateIndex
CREATE INDEX "worker_wallet_requests_status_createdAt_idx" ON "worker_wallet_requests"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "worker_wallet_requests_workerId_clientRequestId_key" ON "worker_wallet_requests"("workerId", "clientRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_idempotencyKey_key" ON "wallet_transactions"("idempotencyKey");

-- AddForeignKey
ALTER TABLE "worker_wallet_requests" ADD CONSTRAINT "worker_wallet_requests_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "worker_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_wallet_requests" ADD CONSTRAINT "worker_wallet_requests_platformBankAccountId_fkey" FOREIGN KEY ("platformBankAccountId") REFERENCES "platform_bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_wallet_requests" ADD CONSTRAINT "worker_wallet_requests_bankAccountVersionId_fkey" FOREIGN KEY ("bankAccountVersionId") REFERENCES "worker_bank_account_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

