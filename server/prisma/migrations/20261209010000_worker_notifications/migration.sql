-- Durable worker inbox. All domain-event inserts run in the originating transaction.
BEGIN;
ALTER TABLE worker_profiles ADD COLUMN "approvalRejectionReason" VARCHAR(500);
CREATE TABLE worker_notifications (
 id TEXT PRIMARY KEY, "workerId" TEXT NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
 "eventKey" VARCHAR(200) NOT NULL, category VARCHAR(16) NOT NULL, type VARCHAR(64) NOT NULL,
 title VARCHAR(160) NOT NULL, body VARCHAR(1000) NOT NULL, target VARCHAR(32) NOT NULL, "targetId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "readAt" TIMESTAMP(3), "broadcastAt" TIMESTAMP(3),
 CONSTRAINT worker_notifications_category CHECK (category IN ('JOB','ACCOUNT','EARNING')),
 CONSTRAINT worker_notifications_target CHECK (target IN ('ORDER','AVAILABLE_JOBS','PROFILE','FACE','SERVICES','BANK','WALLET','SUPPORT'))
);
CREATE UNIQUE INDEX "worker_notifications_workerId_eventKey_key" ON worker_notifications("workerId","eventKey");
CREATE INDEX "worker_notifications_workerId_createdAt_id_idx" ON worker_notifications("workerId","createdAt",id);
CREATE INDEX "worker_notifications_workerId_readAt_idx" ON worker_notifications("workerId","readAt");
CREATE INDEX "worker_notifications_broadcastAt_createdAt_idx" ON worker_notifications("broadcastAt","createdAt");
CREATE FUNCTION worker_inbox_add(w TEXT,k TEXT,c TEXT,t TEXT,heading TEXT,message TEXT,destination TEXT,ref TEXT,at_time TIMESTAMP) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF w IS NULL OR NOT EXISTS(SELECT 1 FROM worker_profiles WHERE id=w) THEN RETURN; END IF;
 INSERT INTO worker_notifications(id,"workerId","eventKey",category,type,title,body,target,"targetId","createdAt")
 VALUES(gen_random_uuid()::text,w,k,c,t,left(heading,160),left(coalesce(message,''),1000),destination,ref,at_time)
 ON CONFLICT("workerId","eventKey") DO NOTHING;
END $$;
CREATE FUNCTION worker_inbox_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (to_jsonb(NEW)-'readAt'-'broadcastAt') IS DISTINCT FROM (to_jsonb(OLD)-'readAt'-'broadcastAt') OR
 (OLD."readAt" IS NOT NULL AND NEW."readAt" IS DISTINCT FROM OLD."readAt") OR
 (OLD."broadcastAt" IS NOT NULL AND NEW."broadcastAt" IS DISTINCT FROM OLD."broadcastAt")
 THEN RAISE EXCEPTION 'WORKER_NOTIFICATION_IMMUTABLE'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_immutable BEFORE UPDATE ON worker_notifications FOR EACH ROW EXECUTE FUNCTION worker_inbox_immutable();

CREATE FUNCTION worker_inbox_order(h order_status_histories) RETURNS void LANGUAGE plpgsql AS $$
DECLARE w TEXT; heading TEXT;
BEGIN
 SELECT "workerId" INTO w FROM orders WHERE id=h."orderId";
 heading:=CASE h.status::text
 WHEN 'MATCHED' THEN 'Đã nhận công việc' WHEN 'ASSIGNED' THEN 'Bạn có công việc được phân công'
 WHEN 'WORKER_EN_ROUTE' THEN 'Đã bắt đầu di chuyển' WHEN 'WORKER_ARRIVING' THEN 'Đã bắt đầu di chuyển'
 WHEN 'ARRIVED' THEN 'Đã xác nhận đến nơi' WHEN 'IN_PROGRESS' THEN 'Công việc đã bắt đầu'
 WHEN 'AWAITING_ACCEPTANCE' THEN 'Đang chờ khách nghiệm thu' WHEN 'AWAITING_CONFIRMATION' THEN 'Đang chờ xác nhận'
 WHEN 'AWAITING_PAYMENT' THEN 'Công việc đang chờ thanh toán' WHEN 'COMPLETED' THEN 'Công việc đã hoàn thành'
 WHEN 'PAID' THEN 'Thanh toán công việc đã được xác nhận' WHEN 'CANCELLED' THEN 'Công việc đã bị hủy'
 WHEN 'DISPUTED' THEN 'Công việc cần hỗ trợ' ELSE NULL END;
 IF heading IS NOT NULL THEN
 PERFORM worker_inbox_add(w,'order-history:'||h.id,'JOB','ORDER_'||h.status::text,heading,
 'Công việc #'||upper(right(h."orderId",6))||CASE WHEN h.status::text='CANCELLED' AND h.note IS NOT NULL THEN '. '||left(h.note,500) ELSE '. Mở chi tiết để xem cập nhật.' END,'ORDER',h."orderId",h."createdAt");
 END IF;
END $$;
CREATE FUNCTION worker_inbox_service(a worker_service_audits) RETURNS void LANGUAGE plpgsql AS $$
DECLARE service_name TEXT;
BEGIN
 IF a.action::text NOT IN ('APPROVED','REJECTED','PROFILE_APPROVED') THEN RETURN; END IF;
 SELECT name INTO service_name FROM services WHERE id=a."serviceId";
 PERFORM worker_inbox_add(a."workerId",'service:'||a.id,'ACCOUNT','SERVICE_'||a.action::text,
 CASE WHEN a.action::text='REJECTED' THEN 'Dịch vụ chưa được duyệt' ELSE 'Dịch vụ đã được duyệt' END,
 coalesce(service_name,'Dịch vụ')||CASE WHEN a.action::text='REJECTED' AND a.note IS NOT NULL THEN '. Lý do: '||a.note ELSE '' END,'SERVICES',a."workerServiceId",a."createdAt");
END $$;
CREATE FUNCTION worker_inbox_face(a biometric_audits) RETURNS void LANGUAGE plpgsql AS $$
DECLARE heading TEXT;
BEGIN
 heading:=CASE a.action WHEN 'ENROLLED' THEN 'Đã gửi hồ sơ FaceID' WHEN 'INITIAL_IDENTITY_APPROVED' THEN 'FaceID của bạn đã được duyệt'
 WHEN 'INITIAL_IDENTITY_REJECTED' THEN 'Hồ sơ FaceID bị từ chối' WHEN 'WITHDRAW_AND_DELETE' THEN 'Đã thu hồi mẫu FaceID' ELSE NULL END;
 IF heading IS NOT NULL THEN
 PERFORM worker_inbox_add(a."workerId",'face:'||a.id,'ACCOUNT','FACE_'||a.action,heading,
 CASE WHEN a.action='INITIAL_IDENTITY_REJECTED' AND a.reason<>'CANDIDATE_DELETED' THEN 'Lý do: '||a.reason
 WHEN a.action='INITIAL_IDENTITY_APPROVED' THEN 'Danh tính đã được xác nhận. Bạn có thể xác thực khuôn mặt khi đến nơi làm việc.'
 WHEN a.action='ENROLLED' THEN 'Ảnh và mẫu đăng ký đã được gửi, đang chờ Admin đối chiếu danh tính.'
 ELSE 'Mở mục FaceID để kiểm tra trạng thái và hướng dẫn tiếp theo.' END,'FACE',a."targetId",a."createdAt");
 END IF;
END $$;
CREATE FUNCTION worker_inbox_bank(a bank_account_audits) RETURNS void LANGUAGE plpgsql AS $$
DECLARE w TEXT; last_four TEXT; heading TEXT;
BEGIN
 heading:=CASE a.action WHEN 'SUBMITTED' THEN 'Đã lưu tài khoản ngân hàng' WHEN 'VERIFIED' THEN 'Tài khoản ngân hàng đã được xác minh'
 WHEN 'REJECTED' THEN 'Tài khoản ngân hàng cần bổ sung' WHEN 'DEFAULT_CHANGED' THEN 'Đã đổi tài khoản ngân hàng mặc định'
 WHEN 'DEACTIVATED' THEN 'Đã ngừng sử dụng tài khoản ngân hàng' ELSE NULL END;
 IF heading IS NULL THEN RETURN; END IF;
 SELECT b."workerId",v."lastFour" INTO w,last_four FROM worker_bank_account_versions v JOIN worker_bank_accounts b ON b.id=v."bankAccountId" WHERE v.id=a."versionId";
 PERFORM worker_inbox_add(w,'bank:'||a.id,'ACCOUNT','BANK_'||a.action,heading,'Tài khoản số cuối '||coalesce(last_four,'••••')||'. Mở mục ngân hàng để xem chi tiết.','BANK',a."versionId",a."createdAt");
END $$;
CREATE FUNCTION worker_inbox_wallet(a wallet_transactions) RETURNS void LANGUAGE plpgsql AS $$
DECLARE w TEXT; heading TEXT;
BEGIN
 SELECT "workerId" INTO w FROM worker_wallets WHERE id=a."walletId";
 heading:=CASE a.type::text WHEN 'DEPOSIT' THEN 'Ví đã được cộng tiền nạp' WHEN 'WITHDRAW' THEN 'Đã xử lý rút tiền'
 WHEN 'WITHDRAW_REFUND' THEN 'Đã hoàn tiền rút về ví' WHEN 'COMMISSION' THEN 'Đã ghi nhận phí công việc'
 WHEN 'PAYOUT' THEN 'Đã ghi nhận thanh toán' WHEN 'BONUS' THEN 'Ví được cộng tiền thưởng' ELSE 'Ví có giao dịch mới' END;
 PERFORM worker_inbox_add(w,'wallet:'||a.id,'EARNING','WALLET_'||a.type::text,heading,
 'Biến động ví: '||CASE WHEN a.amount>=0 THEN '+' ELSE '' END||a.amount::text||' đ. Mở ví để xem số dư và lịch sử.','WALLET',a.id,a."createdAt");
END $$;
CREATE FUNCTION worker_inbox_capture() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='order_status_histories' THEN PERFORM worker_inbox_order(NEW);
 ELSIF TG_TABLE_NAME='worker_service_audits' THEN PERFORM worker_inbox_service(NEW);
 ELSIF TG_TABLE_NAME='biometric_audits' THEN PERFORM worker_inbox_face(NEW);
 ELSIF TG_TABLE_NAME='bank_account_audits' THEN PERFORM worker_inbox_bank(NEW);
 ELSIF TG_TABLE_NAME='wallet_transactions' THEN PERFORM worker_inbox_wallet(NEW);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_order AFTER INSERT ON order_status_histories FOR EACH ROW EXECUTE FUNCTION worker_inbox_capture();
CREATE TRIGGER worker_inbox_service AFTER INSERT ON worker_service_audits FOR EACH ROW EXECUTE FUNCTION worker_inbox_capture();
CREATE TRIGGER worker_inbox_face AFTER INSERT ON biometric_audits FOR EACH ROW EXECUTE FUNCTION worker_inbox_capture();
CREATE TRIGGER worker_inbox_bank AFTER INSERT ON bank_account_audits FOR EACH ROW EXECUTE FUNCTION worker_inbox_capture();
CREATE TRIGGER worker_inbox_wallet AFTER INSERT ON wallet_transactions FOR EACH ROW EXECUTE FUNCTION worker_inbox_capture();
CREATE FUNCTION worker_inbox_profile() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW."approvalStatus" IS DISTINCT FROM OLD."approvalStatus" AND NEW."approvalStatus"::text IN ('APPROVED','REJECTED') THEN
 PERFORM worker_inbox_add(NEW.id,'profile:'||gen_random_uuid()::text,'ACCOUNT','PROFILE_'||NEW."approvalStatus"::text,
 CASE WHEN NEW."approvalStatus"::text='APPROVED' THEN 'Hồ sơ thợ đã được duyệt' ELSE 'Hồ sơ thợ chưa được duyệt' END,
 CASE WHEN NEW."approvalStatus"::text='APPROVED' THEN 'Chúc mừng! Hồ sơ đối tác của bạn đã được phê duyệt. Kiểm tra dịch vụ và điều kiện nhận việc trong ứng dụng.'
 ELSE coalesce(NEW."approvalRejectionReason",'Hồ sơ cần được kiểm tra và bổ sung. Vui lòng xem lại thông tin tài khoản.') END,'PROFILE',NEW.id,clock_timestamp()::timestamp);
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_profile AFTER UPDATE OF "approvalStatus" ON worker_profiles FOR EACH ROW EXECUTE FUNCTION worker_inbox_profile();
CREATE FUNCTION worker_inbox_expired_face() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD."deletedAt" IS NULL AND NEW."deletedAt" IS NOT NULL AND NEW."expiresAt"<=clock_timestamp() THEN
 PERFORM worker_inbox_add(NEW."workerId",'face-expired:'||NEW."sessionId",'ACCOUNT','FACE_EXPIRED','Hồ sơ FaceID đã hết hạn',
 'Ảnh đối chiếu đã hết hạn lưu trữ. Vui lòng đăng ký lại theo hướng dẫn trong mục FaceID.','FACE',NEW."sessionId",clock_timestamp()::timestamp);
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_expired_face AFTER UPDATE ON biometric_enrollment_evidence FOR EACH ROW EXECUTE FUNCTION worker_inbox_expired_face();

CREATE FUNCTION worker_inbox_wallet_request(a worker_wallet_requests) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF a.status NOT IN ('APPROVED','REJECTED','CANCELLED') THEN RETURN; END IF;
 PERFORM worker_inbox_add(a."workerId",'wallet-request:'||a.id||':'||a.status,'EARNING','WALLET_REQUEST_'||a.status,
 CASE a.status WHEN 'APPROVED' THEN 'Yêu cầu ví đã được duyệt' WHEN 'REJECTED' THEN 'Yêu cầu ví bị từ chối' ELSE 'Yêu cầu ví đã được hủy' END,
 coalesce(a."reviewNote",'Mở ví để xem chi tiết yêu cầu và số tiền.'),'WALLET',a.id,coalesce(a."reviewedAt",a."updatedAt"));
END $$;
CREATE FUNCTION worker_inbox_wallet_request_capture() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status THEN PERFORM worker_inbox_wallet_request(NEW); END IF; RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_wallet_request AFTER UPDATE OF status ON worker_wallet_requests FOR EACH ROW EXECUTE FUNCTION worker_inbox_wallet_request_capture();
CREATE FUNCTION worker_inbox_support_message(a support_messages) RETURNS void LANGUAGE plpgsql AS $$
DECLARE w TEXT; code TEXT;
BEGIN
 IF a."senderRole"::text<>'ADMIN' THEN RETURN; END IF;
 SELECT w1.id,t."ticketCode" INTO w,code FROM support_tickets t JOIN worker_profiles w1 ON w1."userId"=t."requesterId" WHERE t.id=a."ticketId";
 PERFORM worker_inbox_add(w,'support-message:'||a.id,'ACCOUNT','SUPPORT_REPLY','Bộ phận hỗ trợ đã phản hồi',
 'Yêu cầu '||code||' có phản hồi mới. Mở yêu cầu để xem nội dung.','SUPPORT',a."ticketId",a."createdAt");
END $$;
CREATE FUNCTION worker_inbox_support_history(a support_ticket_histories) RETURNS void LANGUAGE plpgsql AS $$
DECLARE w TEXT; code TEXT;
BEGIN
 IF a.action::text<>'STATUS_CHANGED' THEN RETURN; END IF;
 SELECT w1.id,t."ticketCode" INTO w,code FROM support_tickets t JOIN worker_profiles w1 ON w1."userId"=t."requesterId" WHERE t.id=a."ticketId";
 PERFORM worker_inbox_add(w,'support-history:'||a.id,'ACCOUNT','SUPPORT_STATUS','Yêu cầu hỗ trợ có cập nhật',
 'Yêu cầu '||code||' đã được cập nhật trạng thái. Mở yêu cầu để xem kết quả.','SUPPORT',a."ticketId",a."createdAt");
END $$;
CREATE FUNCTION worker_inbox_support_capture() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='support_messages' THEN PERFORM worker_inbox_support_message(NEW); ELSE PERFORM worker_inbox_support_history(NEW); END IF; RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_support_message AFTER INSERT ON support_messages FOR EACH ROW EXECUTE FUNCTION worker_inbox_support_capture();
CREATE TRIGGER worker_inbox_support_history AFTER INSERT ON support_ticket_histories FOR EACH ROW EXECUTE FUNCTION worker_inbox_support_capture();

-- Backfill durable domain events, not synthetic examples. Current order status only:
-- earlier states may belong to a worker assigned before the current partner.
SELECT worker_inbox_order(h) FROM order_status_histories h JOIN orders o ON o.id=h."orderId" AND o.status=h.status
 WHERE o."workerId" IS NOT NULL AND h.id=(SELECT h2.id FROM order_status_histories h2 WHERE h2."orderId"=o.id AND h2.status=o.status ORDER BY h2."createdAt" DESC,h2.id DESC LIMIT 1);
SELECT worker_inbox_service(a) FROM worker_service_audits a;
SELECT worker_inbox_face(a) FROM biometric_audits a WHERE a.action IN ('ENROLLED','INITIAL_IDENTITY_APPROVED','INITIAL_IDENTITY_REJECTED','WITHDRAW_AND_DELETE');
SELECT worker_inbox_bank(a) FROM bank_account_audits a WHERE a.action IN ('SUBMITTED','VERIFIED','REJECTED','DEFAULT_CHANGED','DEACTIVATED');
SELECT worker_inbox_wallet(a) FROM wallet_transactions a;
SELECT worker_inbox_wallet_request(a) FROM worker_wallet_requests a WHERE a.status IN ('APPROVED','REJECTED','CANCELLED');
SELECT worker_inbox_support_message(a) FROM support_messages a WHERE a."senderRole"::text='ADMIN';
SELECT worker_inbox_support_history(a) FROM support_ticket_histories a WHERE a.action::text='STATUS_CHANGED';
-- No historic approval timestamp exists for some old profiles: report a current-state sync at migration time.
SELECT worker_inbox_add(w.id,'profile-sync:'||w.id||':'||w."approvalStatus"::text,'ACCOUNT','PROFILE_STATUS_SYNC',
 CASE WHEN w."approvalStatus"::text='APPROVED' THEN 'Hồ sơ thợ hiện đã được duyệt' ELSE 'Hồ sơ thợ hiện chưa được duyệt' END,
 'Thông tin trạng thái hồ sơ hiện tại đã được đồng bộ vào hộp thư thông báo.','PROFILE',w.id,clock_timestamp()::timestamp)
 FROM worker_profiles w WHERE w."approvalStatus"::text IN ('APPROVED','REJECTED');
COMMIT;
