-- Forward upgrade: multiple bank accounts, evidence and reauthenticated actions.
-- Preserves account versions, audits, payments and all business data.
BEGIN;
-- DropIndex
DROP INDEX "worker_bank_accounts_workerId_key";

-- AlterTable
ALTER TABLE "worker_bank_accounts" ADD COLUMN     "deactivatedAt" TIMESTAMP(3),
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "worker_bank_account_versions" ADD COLUMN     "defaultRequested" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "evidenceReviewNote" VARCHAR(500),
ADD COLUMN     "verificationMethod" VARCHAR(40);

-- AlterTable
ALTER TABLE "bank_account_audits" ADD COLUMN     "correlationId" VARCHAR(100),
ADD COLUMN     "newStatus" VARCHAR(32),
ADD COLUMN     "previousStatus" VARCHAR(32);

-- CreateTable
CREATE TABLE "bank_account_identities" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "bankAccountId" TEXT NOT NULL,

    CONSTRAINT "bank_account_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_account_action_requests" (
    "id" TEXT NOT NULL,
    "clientRequestId" TEXT NOT NULL,
    "bankAccountId" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_account_action_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_account_evidence" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "versionId" TEXT,
    "storageKey" TEXT NOT NULL,
    "fileType" VARCHAR(32) NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_account_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bank_account_identities_bankAccountId_idx" ON "bank_account_identities"("bankAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "bank_account_identities_workerId_fingerprint_key" ON "bank_account_identities"("workerId", "fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "bank_account_action_requests_clientRequestId_key" ON "bank_account_action_requests"("clientRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "bank_account_evidence_versionId_key" ON "bank_account_evidence"("versionId");

-- CreateIndex
CREATE UNIQUE INDEX "bank_account_evidence_storageKey_key" ON "bank_account_evidence"("storageKey");

-- CreateIndex
CREATE INDEX "bank_account_evidence_workerId_createdAt_idx" ON "bank_account_evidence"("workerId", "createdAt");

-- CreateIndex
CREATE INDEX "worker_bank_accounts_workerId_isActive_idx" ON "worker_bank_accounts"("workerId", "isActive");

-- AddForeignKey
ALTER TABLE "bank_account_identities" ADD CONSTRAINT "bank_account_identities_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "worker_bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_account_action_requests" ADD CONSTRAINT "bank_account_action_requests_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "worker_bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_account_evidence" ADD CONSTRAINT "bank_account_evidence_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "worker_bank_account_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_account_evidence" ADD CONSTRAINT "bank_account_evidence_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "worker_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "worker_bank_accounts_one_active_default" ON "worker_bank_accounts" ("workerId") WHERE "isDefault" AND "isActive";
ALTER TABLE "worker_bank_accounts" ADD CONSTRAINT "bank_default_requires_active_version" CHECK (NOT "isDefault" OR ("isActive" AND "currentVersionId" IS NOT NULL));
COMMIT;
