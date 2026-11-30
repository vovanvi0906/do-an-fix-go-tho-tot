-- Rollback for 20261130020000_worker_service_approval.
-- Drops review metadata and the audit trail (export first). worker_services rows themselves are kept.
BEGIN;
DROP TABLE IF EXISTS "worker_service_audits";
DROP INDEX IF EXISTS "worker_services_approvalStatus_requestedAt_idx";
ALTER TABLE "worker_services" DROP CONSTRAINT IF EXISTS "worker_services_reviewedById_fkey";
ALTER TABLE "worker_services"
  DROP COLUMN IF EXISTS "approvalStatus",
  DROP COLUMN IF EXISTS "rejectionReason",
  DROP COLUMN IF EXISTS "requestedAt",
  DROP COLUMN IF EXISTS "reviewedAt",
  DROP COLUMN IF EXISTS "reviewedById",
  DROP COLUMN IF EXISTS "version";
DROP TYPE IF EXISTS "WorkerServiceAuditAction";
DROP TYPE IF EXISTS "WorkerServiceApprovalStatus";
COMMIT;
