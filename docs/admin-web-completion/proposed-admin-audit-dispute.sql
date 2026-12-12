-- PROPOSED MIGRATION (DO NOT EXECUTE ON ondemand_db WITHOUT USER APPROVAL)
-- Mục đích: Chuẩn bị cột chuyên biệt cho Dispute workflow và AdminAuditLog nếu hệ thống mở rộng khỏi JSONB technicalContext trong SupportTicket.
-- Tested design only; current runtime hoạt động đầy đủ qua SupportTicket (category = 'DISPUTE') mà chưa cần migrate DB dự án.

BEGIN;

CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
  "id" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" VARCHAR(80) NOT NULL,
  "entityType" VARCHAR(60) NOT NULL,
  "entityId" TEXT NOT NULL,
  "beforeState" JSONB,
  "afterState" JSONB,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "admin_audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "admin_audit_logs_entity_idx" ON "admin_audit_logs"("entityType", "entityId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "admin_audit_logs_actor_idx" ON "admin_audit_logs"("actorId", "createdAt" DESC);

ALTER TABLE "support_tickets"
  ADD COLUMN IF NOT EXISTS "disputeType" VARCHAR(60),
  ADD COLUMN IF NOT EXISTS "priority" VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  ADD COLUMN IF NOT EXISTS "disputeStage" VARCHAR(30);

COMMIT;
