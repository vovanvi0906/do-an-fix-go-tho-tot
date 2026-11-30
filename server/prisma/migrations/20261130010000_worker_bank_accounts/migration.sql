-- Additive bank account module. Does not alter wallets, orders or payments.
BEGIN;
-- CreateEnum
CREATE TYPE "BankAccountStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUPERSEDED');

-- CreateTable
CREATE TABLE "banks" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "accountLengths" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "banks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worker_bank_accounts" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "lastVersion" INTEGER NOT NULL DEFAULT 0,
    "currentVersionId" TEXT,
    "latestVersionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worker_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worker_bank_account_versions" (
    "id" TEXT NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "bankId" TEXT NOT NULL,
    "bankCode" VARCHAR(20) NOT NULL,
    "bankName" VARCHAR(120) NOT NULL,
    "encryptedAccountNumber" TEXT NOT NULL,
    "lastFour" VARCHAR(4) NOT NULL,
    "holderName" VARCHAR(100) NOT NULL,
    "workerNameAtSubmission" VARCHAR(100) NOT NULL,
    "status" "BankAccountStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" VARCHAR(500),
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "clientRequestId" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worker_bank_account_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_account_audits" (
    "id" TEXT NOT NULL,
    "versionId" TEXT,
    "bankId" TEXT,
    "actorId" TEXT NOT NULL,
    "action" VARCHAR(32) NOT NULL,
    "reason" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_account_audits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "banks_code_key" ON "banks"("code");

-- CreateIndex
CREATE UNIQUE INDEX "worker_bank_accounts_workerId_key" ON "worker_bank_accounts"("workerId");

-- CreateIndex
CREATE UNIQUE INDEX "worker_bank_accounts_currentVersionId_key" ON "worker_bank_accounts"("currentVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "worker_bank_accounts_latestVersionId_key" ON "worker_bank_accounts"("latestVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "worker_bank_account_versions_clientRequestId_key" ON "worker_bank_account_versions"("clientRequestId");

-- CreateIndex
CREATE INDEX "worker_bank_account_versions_status_createdAt_idx" ON "worker_bank_account_versions"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "worker_bank_account_versions_bankAccountId_version_key" ON "worker_bank_account_versions"("bankAccountId", "version");

-- CreateIndex
CREATE INDEX "bank_account_audits_versionId_createdAt_idx" ON "bank_account_audits"("versionId", "createdAt");

-- AddForeignKey
ALTER TABLE "worker_bank_accounts" ADD CONSTRAINT "worker_bank_accounts_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "worker_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_bank_accounts" ADD CONSTRAINT "worker_bank_accounts_currentVersionId_fkey" FOREIGN KEY ("currentVersionId") REFERENCES "worker_bank_account_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_bank_accounts" ADD CONSTRAINT "worker_bank_accounts_latestVersionId_fkey" FOREIGN KEY ("latestVersionId") REFERENCES "worker_bank_account_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_bank_account_versions" ADD CONSTRAINT "worker_bank_account_versions_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "worker_bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_bank_account_versions" ADD CONSTRAINT "worker_bank_account_versions_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "banks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_account_audits" ADD CONSTRAINT "bank_account_audits_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "worker_bank_account_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_account_audits" ADD CONSTRAINT "bank_account_audits_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "banks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_account_audits" ADD CONSTRAINT "bank_account_audits_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
