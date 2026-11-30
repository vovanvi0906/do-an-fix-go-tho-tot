-- Worker service approval (per-service review independent from profile approval). Additive only.
-- CreateEnum
CREATE TYPE "WorkerServiceApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "WorkerServiceAuditAction" AS ENUM ('REQUESTED', 'RESUBMITTED', 'APPROVED', 'REJECTED', 'PROFILE_APPROVED', 'DEACTIVATED', 'REACTIVATED');

-- AlterTable
ALTER TABLE "worker_services" ADD COLUMN     "approvalStatus" "WorkerServiceApprovalStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "worker_service_audits" (
    "id" TEXT NOT NULL,
    "workerServiceId" TEXT,
    "workerId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "action" "WorkerServiceAuditAction" NOT NULL,
    "actorId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "worker_service_audits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "worker_service_audits_workerId_createdAt_idx" ON "worker_service_audits"("workerId", "createdAt");

-- CreateIndex
CREATE INDEX "worker_service_audits_workerServiceId_idx" ON "worker_service_audits"("workerServiceId");

-- CreateIndex
CREATE INDEX "worker_services_approvalStatus_requestedAt_idx" ON "worker_services"("approvalStatus", "requestedAt");

-- AddForeignKey
ALTER TABLE "worker_services" ADD CONSTRAINT "worker_services_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_service_audits" ADD CONSTRAINT "worker_service_audits_workerServiceId_fkey" FOREIGN KEY ("workerServiceId") REFERENCES "worker_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worker_service_audits" ADD CONSTRAINT "worker_service_audits_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Backfill (evidence-based, no blanket approval):
-- 1) requestedAt = the original registration time.
UPDATE "worker_services" SET "requestedAt" = "createdAt";
-- 2) Services of profiles already APPROVED were part of the application the admin reviewed
--    and approved, so they become APPROVED (keeps every current worker's valid dispatch scope).
--    reviewedAt/reviewedById stay NULL because the exact review time/actor was never recorded.
UPDATE "worker_services" ws SET "approvalStatus" = 'APPROVED'
FROM "worker_profiles" wp
WHERE wp."id" = ws."workerId" AND wp."approvalStatus" = 'APPROVED';
-- 3) Services of DRAFT / PENDING / REJECTED profiles stay PENDING: they are approved together
--    with the profile when the admin approves it (see AdminService.approveWorker).
