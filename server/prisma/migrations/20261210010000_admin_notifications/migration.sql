BEGIN;
CREATE TABLE admin_notifications (
 id TEXT PRIMARY KEY,
 sequence BIGSERIAL NOT NULL UNIQUE,
 "eventKey" TEXT NOT NULL UNIQUE,
 section VARCHAR(32) NOT NULL,
 title VARCHAR(160) NOT NULL,
 body VARCHAR(500) NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "broadcastAt" TIMESTAMP(3),
 CONSTRAINT admin_notifications_section CHECK(section IN ('users','workers','worker-services','face-reviews','bank-accounts','categories','services','orders','payments','vouchers','commissions','disputes','support','feedback','reports','settings'))
);
CREATE INDEX "admin_notifications_section_sequence_idx" ON admin_notifications(section,sequence);
CREATE INDEX "admin_notifications_broadcastAt_sequence_idx" ON admin_notifications("broadcastAt",sequence);
CREATE TABLE admin_notification_reads (
 "adminId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 "notificationId" TEXT NOT NULL REFERENCES admin_notifications(id) ON DELETE CASCADE ON UPDATE CASCADE,
 "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY("adminId","notificationId")
);
CREATE INDEX "admin_notification_reads_notificationId_idx" ON admin_notification_reads("notificationId");

-- A business transaction produces at most one notification per management section.
-- The notification commits/rolls back with the originating change.
CREATE FUNCTION admin_inbox_add(destination TEXT, operation TEXT) RETURNS void LANGUAGE plpgsql AS $$
DECLARE label TEXT; heading TEXT;
BEGIN
 label:=CASE destination
 WHEN 'users' THEN 'Người dùng' WHEN 'workers' THEN 'Hồ sơ thợ'
 WHEN 'worker-services' THEN 'Dịch vụ của thợ' WHEN 'face-reviews' THEN 'Hồ sơ FaceID'
 WHEN 'bank-accounts' THEN 'Ngân hàng của thợ' WHEN 'categories' THEN 'Danh mục dịch vụ'
 WHEN 'services' THEN 'Dịch vụ' WHEN 'orders' THEN 'Đơn hàng' WHEN 'payments' THEN 'Thanh toán và ví tiền'
 WHEN 'vouchers' THEN 'Voucher' WHEN 'commissions' THEN 'Hoa hồng'
 WHEN 'disputes' THEN 'Khiếu nại và tranh chấp' WHEN 'support' THEN 'Yêu cầu hỗ trợ'
 WHEN 'feedback' THEN 'Góp ý' WHEN 'reports' THEN 'Báo cáo và thống kê'
 WHEN 'settings' THEN 'Cấu hình hệ thống' ELSE NULL END;
 IF label IS NULL THEN RETURN; END IF;
 heading:=CASE WHEN destination='orders' AND operation='INSERT' THEN 'Có đơn hàng mới'
 WHEN destination='workers' AND operation='INSERT' THEN 'Có hồ sơ thợ mới'
 WHEN destination='support' AND operation='INSERT' THEN 'Có yêu cầu hỗ trợ mới'
 WHEN destination='feedback' AND operation='INSERT' THEN 'Có góp ý mới'
 ELSE label||' có cập nhật' END;
 INSERT INTO admin_notifications(id,"eventKey",section,title,body)
 VALUES(gen_random_uuid()::text,destination||':'||txid_current()::text,destination,heading,
 label||' vừa có thay đổi. Mở chức năng để xem dữ liệu mới nhất.')
 ON CONFLICT("eventKey") DO NOTHING;
END $$;

CREATE FUNCTION admin_inbox_capture() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE previous JSONB; current_row JSONB; destination TEXT;
BEGIN
 previous:=CASE WHEN TG_OP='INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) END;
 current_row:=CASE WHEN TG_OP='DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) END;
 IF TG_OP='UPDATE' AND
 (current_row-'updatedAt'-'currentLat'-'currentLng'-'currentLocation'-'faceVerifiedAt') IS NOT DISTINCT FROM
 (previous-'updatedAt'-'currentLat'-'currentLng'-'currentLocation'-'faceVerifiedAt') THEN RETURN NEW; END IF;
 destination:=TG_ARGV[0];
 IF destination='support' THEN
   IF coalesce(current_row->>'category',previous->>'category')='DISPUTE' THEN destination:='disputes'; END IF;
   IF current_row->>'category' IS DISTINCT FROM previous->>'category' AND previous->>'category'='DISPUTE' THEN PERFORM admin_inbox_add('disputes','UPDATE'); END IF;
 END IF;
 IF TG_TABLE_NAME IN ('support_messages','support_ticket_histories','support_attachments') THEN
   IF EXISTS(SELECT 1 FROM support_tickets WHERE id=coalesce(current_row->>'ticketId',previous->>'ticketId') AND category='DISPUTE') THEN destination:='disputes'; END IF;
 END IF;
 PERFORM admin_inbox_add(destination,CASE WHEN TG_TABLE_NAME IN ('order_images','order_status_histories','reviews') THEN 'UPDATE' ELSE TG_OP END);
 IF TG_TABLE_NAME='orders' AND (current_row->>'status'='DISPUTED' OR previous->>'status'='DISPUTED') THEN PERFORM admin_inbox_add('disputes','UPDATE'); END IF;
 IF TG_TABLE_NAME IN ('payments','commission_records') THEN PERFORM admin_inbox_add('reports','UPDATE'); END IF;
 IF TG_TABLE_NAME='system_settings' THEN
   IF current_row->'defaultCommissionRate' IS DISTINCT FROM previous->'defaultCommissionRate' THEN PERFORM admin_inbox_add('commissions','UPDATE'); END IF;
   IF current_row->'workerMinimumBalance' IS DISTINCT FROM previous->'workerMinimumBalance' THEN PERFORM admin_inbox_add('payments','UPDATE'); END IF;
 END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $$;

DO $$
DECLARE item RECORD;
BEGIN
 FOR item IN SELECT * FROM (VALUES
 ('users','users'),('worker_profiles','workers'),('worker_services','worker-services'),
 ('biometric_reviews','face-reviews'),('biometric_templates','face-reviews'),('face_profiles','face-reviews'),
 ('worker_bank_accounts','bank-accounts'),('worker_bank_account_versions','bank-accounts'),('bank_account_action_requests','bank-accounts'),('banks','bank-accounts'),
 ('service_categories','categories'),('services','services'),('service_targets','services'),
 ('orders','orders'),('order_images','orders'),('order_status_histories','orders'),('reviews','orders'),
 ('payments','payments'),('worker_wallets','payments'),('worker_wallet_requests','payments'),('wallet_transactions','payments'),('platform_bank_accounts','payments'),
 ('vouchers','vouchers'),('commission_records','commissions'),
 ('support_tickets','support'),('support_messages','support'),('support_ticket_histories','support'),('support_attachments','support'),
 ('feedbacks','feedback'),('system_settings','settings')
 ) AS sources(table_name,section_name) LOOP
 EXECUTE format('CREATE TRIGGER admin_inbox_change AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION admin_inbox_capture(%L)',item.table_name,item.section_name);
 END LOOP;
END $$;
COMMIT;
