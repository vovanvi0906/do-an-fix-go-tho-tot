-- Destructive: only for a disposable DB or an approved rollback after backup.
BEGIN;
DROP TABLE "bank_account_audits";
ALTER TABLE "worker_bank_accounts" DROP CONSTRAINT "worker_bank_accounts_currentVersionId_fkey";
ALTER TABLE "worker_bank_accounts" DROP CONSTRAINT "worker_bank_accounts_latestVersionId_fkey";
DROP TABLE "worker_bank_account_versions";
DROP TABLE "worker_bank_accounts";
DROP TABLE "banks";
DROP TYPE "BankAccountStatus";
COMMIT;
