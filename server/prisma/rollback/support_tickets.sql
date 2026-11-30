-- Rollback for 20261130000000_support_tickets. DESTROYS support ticket data: export first.
-- Only touches support_* objects; no existing business table is modified.
BEGIN;
DROP TABLE IF EXISTS "support_ticket_histories";
DROP TABLE IF EXISTS "support_attachments";
DROP TABLE IF EXISTS "support_messages";
DROP TABLE IF EXISTS "support_tickets";
DROP TYPE IF EXISTS "SupportTicketAction";
DROP TYPE IF EXISTS "SupportTicketStatus";
DROP TYPE IF EXISTS "SupportTicketCategory";
COMMIT;
