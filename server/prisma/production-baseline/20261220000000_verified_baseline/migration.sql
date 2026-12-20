-- CANDIDATE: requires explicit baseline adoption approval; no row data included.
-- Public schema captured read-only from local PostgreSQL16; old migrations retained unchanged.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;
--
-- PostgreSQL database dump
--

-- Dumped from database version 16.4
-- Dumped by pg_dump version 16.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: BankAccountStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."BankAccountStatus" AS ENUM (
    'PENDING',
    'VERIFIED',
    'REJECTED',
    'SUPERSEDED'
);


--
-- Name: CatalogReviewStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CatalogReviewStatus" AS ENUM (
    'NEEDS_REVIEW',
    'APPROVED',
    'REJECTED'
);


--
-- Name: FeedbackCategory; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."FeedbackCategory" AS ENUM (
    'APP_FEEDBACK',
    'FEATURE_IDEA',
    'BUG_REPORT',
    'SERVICE_QUALITY',
    'UI_UX',
    'OTHER'
);


--
-- Name: FeedbackStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."FeedbackStatus" AS ENUM (
    'NEW',
    'READ',
    'REPLIED'
);


--
-- Name: KycStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."KycStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);


--
-- Name: OrderImageType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderImageType" AS ENUM (
    'ISSUE',
    'BEFORE',
    'AFTER'
);


--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING_AI',
    'AWAITING_CONFIRM',
    'SEARCHING_WORKER',
    'MATCHED',
    'WORKER_EN_ROUTE',
    'IN_PROGRESS',
    'AWAITING_ACCEPTANCE',
    'DISPUTED',
    'COMPLETED',
    'PAID',
    'CANCELLED',
    'CREATED',
    'SEARCHING',
    'ASSIGNED',
    'WORKER_ARRIVING',
    'ARRIVED',
    'AWAITING_CONFIRMATION',
    'AWAITING_PAYMENT'
);


--
-- Name: SupportTicketAction; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SupportTicketAction" AS ENUM (
    'CREATED',
    'STATUS_CHANGED',
    'ASSIGNED'
);


--
-- Name: SupportTicketCategory; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SupportTicketCategory" AS ENUM (
    'ORDER',
    'PAYMENT',
    'FACE_VERIFICATION',
    'ACCOUNT',
    'TECHNICAL',
    'DISPUTE',
    'SAFETY',
    'OTHER'
);


--
-- Name: SupportTicketStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SupportTicketStatus" AS ENUM (
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED',
    'CLOSED'
);


--
-- Name: SymptomKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SymptomKind" AS ENUM (
    'VISUAL_OBSERVABLE',
    'USER_REPORTED',
    'REQUIRES_TECHNICIAN_CHECK'
);


--
-- Name: UserRole; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserRole" AS ENUM (
    'CUSTOMER',
    'WORKER',
    'ADMIN'
);


--
-- Name: UserStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserStatus" AS ENUM (
    'ACTIVE',
    'BLOCKED'
);


--
-- Name: WalletTransactionType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."WalletTransactionType" AS ENUM (
    'PAYOUT',
    'WITHDRAW',
    'DEPOSIT',
    'COMMISSION',
    'BONUS',
    'FEE',
    'WITHDRAW_REFUND'
);


--
-- Name: WorkerApprovalStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."WorkerApprovalStatus" AS ENUM (
    'DRAFT',
    'PENDING',
    'APPROVED',
    'REJECTED'
);


--
-- Name: WorkerServiceApprovalStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."WorkerServiceApprovalStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);


--
-- Name: WorkerServiceAuditAction; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."WorkerServiceAuditAction" AS ENUM (
    'REQUESTED',
    'RESUBMITTED',
    'APPROVED',
    'REJECTED',
    'PROFILE_APPROVED',
    'DEACTIVATED',
    'REACTIVATED'
);


--
-- Name: admin_inbox_add(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_inbox_add(destination text, operation text) RETURNS void
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: admin_inbox_capture(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_inbox_capture() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: biometric_enrollment_evidence_binding(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_enrollment_evidence_binding() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
   IF (to_jsonb(NEW)-'encrypted'-'deletedAt') IS DISTINCT FROM (to_jsonb(OLD)-'encrypted'-'deletedAt') OR
     NOT (NEW.encrypted IS NULL AND NEW."deletedAt" IS NOT NULL AND (OLD."deletedAt" IS NULL OR NEW."deletedAt"=OLD."deletedAt"))
     THEN RAISE EXCEPTION 'ENROLLMENT_EVIDENCE_IMMUTABLE'; END IF;
 ELSIF NOT EXISTS (
   SELECT 1 FROM biometric_sessions s JOIN biometric_templates t ON t.id=NEW."templateId"
   JOIN biometric_states st ON st."workerId"=NEW."workerId"
   WHERE s.id=NEW."sessionId" AND s."workerId"=NEW."workerId" AND s.purpose='ENROLLMENT' AND s.state='SUCCEEDED'
    AND s."captureDigest"=NEW."captureDigest" AND s."templateVersion"=NEW."templateVersion" AND s.epoch=NEW.epoch
    AND t."workerId"=NEW."workerId" AND t.version=NEW."templateVersion" AND t.epoch=NEW.epoch
    AND t."modelVersion"=s."modelVersion" AND t."reviewId" IS NULL AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
    AND st.epoch=NEW.epoch AND st."withdrawnAt" IS NULL AND st."consentedAt" IS NOT NULL
    AND NEW."consentVersion"='remote-identity-images-v1' AND NEW."consentedAt"=NEW."createdAt"
    AND NEW."createdAt"=t."createdAt"
 ) THEN RAISE EXCEPTION 'ENROLLMENT_EVIDENCE_BINDING_INVALID'; END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_proof_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_proof_guard() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF TG_OP='INSERT' THEN
   IF NEW.purpose='ORDER' THEN
     PERFORM id FROM orders WHERE id=NEW."orderId" AND "workerId"=NEW."workerId" AND status='ARRIVED' FOR SHARE;
     IF NOT FOUND THEN RAISE EXCEPTION 'BIOMETRIC_ORDER_AUTHORITY_INVALID'; END IF;
   END IF;
   IF NOT EXISTS (SELECT 1 FROM biometric_sessions s JOIN biometric_templates t ON t.id=NEW."templateId"
     JOIN biometric_states st ON st."workerId"=NEW."workerId"
     WHERE s.id=NEW."sessionId" AND s.state='SUCCEEDED' AND s."consumedAt" IS NOT NULL AND NEW."issuedAt">=s."consumedAt" AND NEW."issuedAt"<s."expiresAt"
     AND t."workerId"=st."workerId" AND t.epoch=st.epoch AND t.version=st."lastVersion"
     AND NEW.epoch=st.epoch AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
     AND st."consentVersion" IS NOT NULL AND st."consentedAt" IS NOT NULL AND st."withdrawnAt" IS NULL) THEN
      RAISE EXCEPTION 'BIOMETRIC_PROOF_AUTHORITY_INVALID';
   END IF;
 ELSE
   IF (NEW.id,NEW."sessionId",NEW."workerId",NEW."templateId",NEW."templateVersion",NEW.epoch,NEW.purpose,NEW."orderId",NEW."modelVersion",NEW."padModelVersion",NEW."policyVersion",NEW."identityScore",NEW."issuedAt",NEW."expiresAt") IS DISTINCT FROM
      (OLD.id,OLD."sessionId",OLD."workerId",OLD."templateId",OLD."templateVersion",OLD.epoch,OLD.purpose,OLD."orderId",OLD."modelVersion",OLD."padModelVersion",OLD."policyVersion",OLD."identityScore",OLD."issuedAt",OLD."expiresAt") OR
      (OLD."consumedAt" IS NOT NULL AND NEW."consumedAt" IS DISTINCT FROM OLD."consumedAt") OR
      (OLD."revokedAt" IS NOT NULL AND NEW."revokedAt" IS DISTINCT FROM OLD."revokedAt") THEN
      RAISE EXCEPTION 'BIOMETRIC_PROOF_IMMUTABLE';
   END IF;
 END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_session_immutable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_session_immutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF (NEW.id,NEW."workerId",NEW."userId",NEW.purpose,NEW."orderId",NEW."requestKey",NEW.epoch,NEW."templateId",NEW."templateVersion",NEW."modelVersion",NEW."reviewId",NEW."nonceHash",NEW."createdAt",NEW."expiresAt") IS DISTINCT FROM
    (OLD.id,OLD."workerId",OLD."userId",OLD.purpose,OLD."orderId",OLD."requestKey",OLD.epoch,OLD."templateId",OLD."templateVersion",OLD."modelVersion",OLD."reviewId",OLD."nonceHash",OLD."createdAt",OLD."expiresAt") OR
    NEW.attempts < OLD.attempts OR
    (OLD.state IN ('SUCCEEDED','REVOKED') AND (NEW.state,NEW."consumedAt",NEW.attempts,NEW."captureDigest",NEW."claimId") IS DISTINCT FROM (OLD.state,OLD."consumedAt",OLD.attempts,OLD."captureDigest",OLD."claimId")) THEN
   RAISE EXCEPTION 'BIOMETRIC_SESSION_IMMUTABLE';
 END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_state_monotonic(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_state_monotonic() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF NEW."workerId" IS DISTINCT FROM OLD."workerId" OR NEW.epoch<OLD.epoch OR NEW."lastVersion"<OLD."lastVersion" THEN
   RAISE EXCEPTION 'BIOMETRIC_STATE_REGRESSION';
 END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_supervised_proof(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_supervised_proof() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM biometric_templates t JOIN biometric_reviews r ON r.id=t."reviewId"
   WHERE t.id=NEW."templateId" AND t."workerId"=NEW."workerId" AND t.version=NEW."templateVersion"
     AND t.epoch=NEW.epoch AND t."modelVersion"=NEW."modelVersion"
     AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
     AND r."workerId"=t."workerId" AND r.epoch=t.epoch AND r."revokedAt" IS NULL
     AND (r."evidenceReference" LIKE 'supervised:%' OR r."evidenceReference" LIKE 'remote:%')
 ) THEN RAISE EXCEPTION 'SUPERVISED_TEMPLATE_REQUIRED'; END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_template_immutable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_template_immutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF (NEW.id,NEW."workerId",NEW.version,NEW.epoch,NEW."modelVersion",NEW."keyId",NEW."consentVersion",NEW."createdAt") IS DISTINCT FROM
    (OLD.id,OLD."workerId",OLD.version,OLD.epoch,OLD."modelVersion",OLD."keyId",OLD."consentVersion",OLD."createdAt") OR
    (NEW.encrypted IS DISTINCT FROM OLD.encrypted AND NOT (NEW.encrypted IS NULL AND NEW."deletedAt" IS NOT NULL AND NEW."revokedAt" IS NOT NULL)) OR
    (OLD."revokedAt" IS NOT NULL AND NEW."revokedAt" IS DISTINCT FROM OLD."revokedAt") OR
    (OLD."deletedAt" IS NOT NULL AND NEW."deletedAt" IS DISTINCT FROM OLD."deletedAt") THEN
   RAISE EXCEPTION 'BIOMETRIC_TEMPLATE_IMMUTABLE';
 END IF;
 IF NEW."reviewId" IS DISTINCT FROM OLD."reviewId" THEN
   IF OLD."reviewId" IS NOT NULL OR NEW."reviewId" IS NULL OR NEW."revokedAt" IS NOT NULL OR NEW."deletedAt" IS NOT NULL OR NOT EXISTS (
     SELECT 1 FROM biometric_reviews r
     JOIN biometric_states st ON st."workerId"=NEW."workerId"
     JOIN worker_profiles w ON w.id=NEW."workerId" JOIN users u ON u.id=w."userId"
     JOIN users a ON a.id=r."reviewerId"
     JOIN biometric_sessions s ON s."workerId"=NEW."workerId" AND s.purpose='ENROLLMENT'
       AND s."templateVersion"=NEW.version AND s.epoch=NEW.epoch AND s."modelVersion"=NEW."modelVersion"
     WHERE r.id=NEW."reviewId" AND r."workerId"=NEW."workerId" AND r.epoch=NEW.epoch
       AND r."revokedAt" IS NULL AND r."expiresAt">clock_timestamp()
       AND r."evidenceDigest"=s."captureDigest"
       AND r.kind=CASE WHEN NEW.version=1 THEN 'ENROLLMENT' ELSE 'REENROLLMENT' END
       AND r."approvedAt">=NEW."createdAt" AND r."approvedAt"<=clock_timestamp()
       AND (
 (r."evidenceReference" LIKE 'supervised:%' AND NEW."createdAt">clock_timestamp()-interval '15 minutes') OR
 (r."evidenceReference"='remote:'||s.id AND EXISTS (
   SELECT 1 FROM biometric_enrollment_evidence e WHERE e."sessionId"=s.id AND e."templateId"=NEW.id
    AND e."workerId"=NEW."workerId" AND e.epoch=NEW.epoch AND e."templateVersion"=NEW.version
    AND e."captureDigest"=s."captureDigest" AND e.encrypted IS NOT NULL AND e."deletedAt" IS NULL
    AND e."expiresAt">clock_timestamp() AND e."consentVersion"='remote-identity-images-v1'
 )))
       AND s.state='SUCCEEDED' AND s."consumedAt" IS NOT NULL
       AND st.epoch=NEW.epoch AND st."lastVersion"=NEW.version
       AND st."consentVersion"=NEW."consentVersion" AND st."consentedAt" IS NOT NULL AND st."withdrawnAt" IS NULL
       AND w."approvalStatus"='APPROVED' AND u.role='WORKER' AND u.status='ACTIVE'
       AND a.role='ADMIN' AND a.status='ACTIVE'
   ) THEN RAISE EXCEPTION 'SUPERVISED_TEMPLATE_ATTACHMENT_INVALID'; END IF;
 END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_validate_review(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_validate_review() RETURNS trigger
    LANGUAGE plpgsql
    AS $_$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM users WHERE id=NEW."reviewerId" AND role='ADMIN' AND status='ACTIVE') OR
    NOT EXISTS (SELECT 1 FROM worker_profiles w JOIN users u ON w."userId"=u.id
      WHERE w.id=NEW."workerId" AND w."approvalStatus"='APPROVED' AND u.role='WORKER' AND u.status='ACTIVE') OR
    NOT EXISTS (SELECT 1 FROM biometric_states WHERE "workerId"=NEW."workerId" AND epoch=NEW.epoch) OR
    NEW."evidenceDigest" !~ '^[a-f0-9]{64}$' THEN
   RAISE EXCEPTION 'BIOMETRIC_REVIEW_AUTHORITY_INVALID';
 END IF;
 RETURN NEW;
END $_$;


--
-- Name: biometric_validate_session_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_validate_session_insert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF NEW."reviewId" IS NOT NULL OR NOT EXISTS (
   SELECT 1 FROM biometric_states st
   JOIN worker_profiles w ON w.id=st."workerId" JOIN users u ON u.id=w."userId"
   WHERE st."workerId"=NEW."workerId" AND st.epoch=NEW.epoch
   AND st."withdrawnAt" IS NULL AND st."consentedAt" IS NOT NULL
   AND st."consentVersion" IS NOT NULL AND w."userId"=NEW."userId"
   AND w."approvalStatus"='APPROVED' AND u.role='WORKER' AND u.status='ACTIVE'
 ) THEN
   RAISE EXCEPTION 'BIOMETRIC_SESSION_AUTHORITY_INVALID';
 END IF;
 IF NEW.purpose='ENROLLMENT' THEN
   IF NEW."templateId" IS NOT NULL OR NOT EXISTS (
     SELECT 1 FROM biometric_states s WHERE s."workerId"=NEW."workerId"
     AND NEW."templateVersion"=s."lastVersion"+1
   ) OR EXISTS (
     SELECT 1 FROM biometric_templates t WHERE t."workerId"=NEW."workerId"
     AND t.epoch=NEW.epoch AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
   ) THEN RAISE EXCEPTION 'BIOMETRIC_TEMPLATE_AUTHORITY_INVALID'; END IF;
 ELSE
   IF NOT EXISTS (
     SELECT 1 FROM biometric_templates t JOIN biometric_states s ON s."workerId"=t."workerId"
     WHERE t.id=NEW."templateId" AND t."workerId"=NEW."workerId"
     AND t.epoch=NEW.epoch AND t.version=NEW."templateVersion" AND t.version=s."lastVersion"
     AND t."modelVersion"=NEW."modelVersion" AND t."consentVersion"=s."consentVersion"
     AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
   ) THEN RAISE EXCEPTION 'BIOMETRIC_TEMPLATE_AUTHORITY_INVALID'; END IF;
 END IF;
 IF NEW.purpose='ORDER' THEN
   PERFORM id FROM orders WHERE id=NEW."orderId" AND "workerId"=NEW."workerId" AND status='ARRIVED' FOR SHARE;
   IF NOT FOUND THEN RAISE EXCEPTION 'BIOMETRIC_ORDER_AUTHORITY_INVALID'; END IF;
 END IF;
 RETURN NEW;
END $$;


--
-- Name: biometric_validate_template_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.biometric_validate_template_insert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF NEW."reviewId" IS NOT NULL OR NOT EXISTS (
   SELECT 1 FROM biometric_states s
   JOIN worker_profiles w ON w.id=s."workerId"
   JOIN users u ON u.id=w."userId"
   WHERE s."workerId"=NEW."workerId" AND s.epoch=NEW.epoch
   AND NEW.version=s."lastVersion"+1
   AND s."consentVersion"=NEW."consentVersion" AND s."consentedAt" IS NOT NULL
   AND s."withdrawnAt" IS NULL AND w."approvalStatus"='APPROVED'
   AND u.role='WORKER' AND u.status='ACTIVE'
 ) OR EXISTS (
   SELECT 1 FROM biometric_templates t WHERE t."workerId"=NEW."workerId"
   AND t.epoch=NEW.epoch AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
 ) THEN
   RAISE EXCEPTION 'BIOMETRIC_TEMPLATE_AUTHORITY_INVALID';
 END IF;
 RETURN NEW;
END $$;


--
-- Name: worker_inbox_add(text, text, text, text, text, text, text, text, timestamp without time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_add(w text, k text, c text, t text, heading text, message text, destination text, ref text, at_time timestamp without time zone) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF w IS NULL OR NOT EXISTS(SELECT 1 FROM worker_profiles WHERE id=w) THEN RETURN; END IF;
 INSERT INTO worker_notifications(id,"workerId","eventKey",category,type,title,body,target,"targetId","createdAt")
 VALUES(gen_random_uuid()::text,w,k,c,t,left(heading,160),left(coalesce(message,''),1000),destination,ref,at_time)
 ON CONFLICT("workerId","eventKey") DO NOTHING;
END $$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: bank_account_audits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bank_account_audits (
    id text NOT NULL,
    "versionId" text,
    "bankId" text,
    "actorId" text NOT NULL,
    action character varying(32) NOT NULL,
    reason character varying(500),
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "correlationId" character varying(100),
    "newStatus" character varying(32),
    "previousStatus" character varying(32)
);


--
-- Name: worker_inbox_bank(public.bank_account_audits); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_bank(a public.bank_account_audits) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE w TEXT; last_four TEXT; heading TEXT;
BEGIN
 heading:=CASE a.action WHEN 'SUBMITTED' THEN 'Đã lưu tài khoản ngân hàng' WHEN 'VERIFIED' THEN 'Tài khoản ngân hàng đã được xác minh'
 WHEN 'REJECTED' THEN 'Tài khoản ngân hàng cần bổ sung' WHEN 'DEFAULT_CHANGED' THEN 'Đã đổi tài khoản ngân hàng mặc định'
 WHEN 'DEACTIVATED' THEN 'Đã ngừng sử dụng tài khoản ngân hàng' ELSE NULL END;
 IF heading IS NULL THEN RETURN; END IF;
 SELECT b."workerId",v."lastFour" INTO w,last_four FROM worker_bank_account_versions v JOIN worker_bank_accounts b ON b.id=v."bankAccountId" WHERE v.id=a."versionId";
 PERFORM worker_inbox_add(w,'bank:'||a.id,'ACCOUNT','BANK_'||a.action,heading,'Tài khoản số cuối '||coalesce(last_four,'••••')||'. Mở mục ngân hàng để xem chi tiết.','BANK',a."versionId",a."createdAt");
END $$;


--
-- Name: worker_inbox_capture(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_capture() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF TG_TABLE_NAME='order_status_histories' THEN PERFORM worker_inbox_order(NEW);
 ELSIF TG_TABLE_NAME='worker_service_audits' THEN PERFORM worker_inbox_service(NEW);
 ELSIF TG_TABLE_NAME='biometric_audits' THEN PERFORM worker_inbox_face(NEW);
 ELSIF TG_TABLE_NAME='bank_account_audits' THEN PERFORM worker_inbox_bank(NEW);
 ELSIF TG_TABLE_NAME='wallet_transactions' THEN PERFORM worker_inbox_wallet(NEW);
 END IF;
 RETURN NEW;
END $$;


--
-- Name: worker_inbox_expired_face(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_expired_face() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF OLD."deletedAt" IS NULL AND NEW."deletedAt" IS NOT NULL AND NEW."expiresAt"<=clock_timestamp() THEN
 PERFORM worker_inbox_add(NEW."workerId",'face-expired:'||NEW."sessionId",'ACCOUNT','FACE_EXPIRED','Hồ sơ FaceID đã hết hạn',
 'Ảnh đối chiếu đã hết hạn lưu trữ. Vui lòng đăng ký lại theo hướng dẫn trong mục FaceID.','FACE',NEW."sessionId",clock_timestamp()::timestamp);
 END IF; RETURN NEW;
END $$;


--
-- Name: biometric_audits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_audits (
    id text NOT NULL,
    "actorId" text NOT NULL,
    "workerId" text NOT NULL,
    action text NOT NULL,
    reason text NOT NULL,
    "targetId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: worker_inbox_face(public.biometric_audits); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_face(a public.biometric_audits) RETURNS void
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: worker_inbox_immutable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_immutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF (to_jsonb(NEW)-'readAt'-'broadcastAt') IS DISTINCT FROM (to_jsonb(OLD)-'readAt'-'broadcastAt') OR
 (OLD."readAt" IS NOT NULL AND NEW."readAt" IS DISTINCT FROM OLD."readAt") OR
 (OLD."broadcastAt" IS NOT NULL AND NEW."broadcastAt" IS DISTINCT FROM OLD."broadcastAt")
 THEN RAISE EXCEPTION 'WORKER_NOTIFICATION_IMMUTABLE'; END IF;
 RETURN NEW;
END $$;


--
-- Name: order_status_histories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_status_histories (
    id text NOT NULL,
    "orderId" text NOT NULL,
    status public."OrderStatus" NOT NULL,
    note text,
    "changedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: worker_inbox_order(public.order_status_histories); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_order(h public.order_status_histories) RETURNS void
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id text NOT NULL,
    "orderId" text NOT NULL,
    amount numeric(12,2) NOT NULL,
    "commissionAmount" numeric(12,2) DEFAULT 0 NOT NULL,
    "workerPayoutAmount" numeric(12,2) DEFAULT 0 NOT NULL,
    method text DEFAULT 'VNPAY'::text NOT NULL,
    status text DEFAULT 'PENDING'::text NOT NULL,
    "paidAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "paymentMethod" text,
    "transactionCode" text
);


--
-- Name: worker_inbox_payment(public.payments); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_payment(p public.payments) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE w TEXT;
BEGIN
 IF p.status<>'PAID' THEN RETURN; END IF;
 SELECT "workerId" INTO w FROM orders WHERE id=p."orderId";
 PERFORM worker_inbox_add(w,'payment:'||p.id,'EARNING','PAYMENT_CONFIRMED','Thanh toán công việc đã được xác nhận',
 'Công việc #'||upper(right(p."orderId",6))||'. Số tiền thanh toán: '||p.amount::text||' đ. Mở công việc để xem chi tiết thanh toán.',
 'ORDER',p."orderId",coalesce(p."paidAt",clock_timestamp()::timestamp));
END $$;


--
-- Name: worker_inbox_payment_capture(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_payment_capture() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF TG_OP='INSERT' THEN PERFORM worker_inbox_payment(NEW);
 ELSIF NEW.status IS DISTINCT FROM OLD.status THEN PERFORM worker_inbox_payment(NEW);
 END IF; RETURN NEW;
END $$;


--
-- Name: worker_inbox_profile(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_profile() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF NEW."approvalStatus" IS DISTINCT FROM OLD."approvalStatus" AND NEW."approvalStatus"::text IN ('APPROVED','REJECTED') THEN
 PERFORM worker_inbox_add(NEW.id,'profile:'||gen_random_uuid()::text,'ACCOUNT','PROFILE_'||NEW."approvalStatus"::text,
 CASE WHEN NEW."approvalStatus"::text='APPROVED' THEN 'Hồ sơ thợ đã được duyệt' ELSE 'Hồ sơ thợ chưa được duyệt' END,
 CASE WHEN NEW."approvalStatus"::text='APPROVED' THEN 'Chúc mừng! Hồ sơ đối tác của bạn đã được phê duyệt. Kiểm tra dịch vụ và điều kiện nhận việc trong ứng dụng.'
 ELSE coalesce(NEW."approvalRejectionReason",'Hồ sơ cần được kiểm tra và bổ sung. Vui lòng xem lại thông tin tài khoản.') END,'PROFILE',NEW.id,clock_timestamp()::timestamp);
 END IF; RETURN NEW;
END $$;


--
-- Name: worker_service_audits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_service_audits (
    id text NOT NULL,
    "workerServiceId" text,
    "workerId" text NOT NULL,
    "serviceId" text NOT NULL,
    action public."WorkerServiceAuditAction" NOT NULL,
    "actorId" text,
    note text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: worker_inbox_service(public.worker_service_audits); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_service(a public.worker_service_audits) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE service_name TEXT;
BEGIN
 IF a.action::text NOT IN ('APPROVED','REJECTED','PROFILE_APPROVED') THEN RETURN; END IF;
 SELECT name INTO service_name FROM services WHERE id=a."serviceId";
 PERFORM worker_inbox_add(a."workerId",'service:'||a.id,'ACCOUNT','SERVICE_'||a.action::text,
 CASE WHEN a.action::text='REJECTED' THEN 'Dịch vụ chưa được duyệt' ELSE 'Dịch vụ đã được duyệt' END,
 coalesce(service_name,'Dịch vụ')||CASE WHEN a.action::text='REJECTED' AND a.note IS NOT NULL THEN '. Lý do: '||a.note ELSE '' END,'SERVICES',a."workerServiceId",a."createdAt");
END $$;


--
-- Name: worker_inbox_support_capture(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_support_capture() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF TG_TABLE_NAME='support_messages' THEN PERFORM worker_inbox_support_message(NEW); ELSE PERFORM worker_inbox_support_history(NEW); END IF; RETURN NEW;
END $$;


--
-- Name: support_ticket_histories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_ticket_histories (
    id text NOT NULL,
    "ticketId" text NOT NULL,
    action public."SupportTicketAction" NOT NULL,
    "fromStatus" public."SupportTicketStatus",
    "toStatus" public."SupportTicketStatus",
    "actorId" text NOT NULL,
    note text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: worker_inbox_support_history(public.support_ticket_histories); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_support_history(a public.support_ticket_histories) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE w TEXT; code TEXT;
BEGIN
 IF a.action::text<>'STATUS_CHANGED' THEN RETURN; END IF;
 SELECT w1.id,t."ticketCode" INTO w,code FROM support_tickets t JOIN worker_profiles w1 ON w1."userId"=t."requesterId" WHERE t.id=a."ticketId";
 PERFORM worker_inbox_add(w,'support-history:'||a.id,'ACCOUNT','SUPPORT_STATUS','Yêu cầu hỗ trợ có cập nhật',
 'Yêu cầu '||code||' đã được cập nhật trạng thái. Mở yêu cầu để xem kết quả.','SUPPORT',a."ticketId",a."createdAt");
END $$;


--
-- Name: support_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_messages (
    id text NOT NULL,
    "ticketId" text NOT NULL,
    "senderId" text NOT NULL,
    "senderRole" public."UserRole" NOT NULL,
    body text NOT NULL,
    "clientRequestId" character varying(64) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: worker_inbox_support_message(public.support_messages); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_support_message(a public.support_messages) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE w TEXT; code TEXT;
BEGIN
 IF a."senderRole"::text<>'ADMIN' THEN RETURN; END IF;
 SELECT w1.id,t."ticketCode" INTO w,code FROM support_tickets t JOIN worker_profiles w1 ON w1."userId"=t."requesterId" WHERE t.id=a."ticketId";
 PERFORM worker_inbox_add(w,'support-message:'||a.id,'ACCOUNT','SUPPORT_REPLY','Bộ phận hỗ trợ đã phản hồi',
 'Yêu cầu '||code||' có phản hồi mới. Mở yêu cầu để xem nội dung.','SUPPORT',a."ticketId",a."createdAt");
END $$;


--
-- Name: wallet_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wallet_transactions (
    id text NOT NULL,
    "walletId" text NOT NULL,
    "legacyWalletId" text,
    "orderId" text,
    amount numeric(12,2) NOT NULL,
    type public."WalletTransactionType" DEFAULT 'PAYOUT'::public."WalletTransactionType" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    description text,
    "balanceBefore" numeric(12,2),
    "balanceAfter" numeric(12,2),
    "actorId" text,
    "idempotencyKey" text,
    note text
);


--
-- Name: worker_inbox_wallet(public.wallet_transactions); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_wallet(a public.wallet_transactions) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE w TEXT; heading TEXT;
BEGIN
 SELECT "workerId" INTO w FROM worker_wallets WHERE id=a."walletId";
 heading:=CASE a.type::text WHEN 'DEPOSIT' THEN 'Ví đã được cộng tiền nạp' WHEN 'WITHDRAW' THEN 'Đã xử lý rút tiền'
 WHEN 'WITHDRAW_REFUND' THEN 'Đã hoàn tiền rút về ví' WHEN 'COMMISSION' THEN 'Đã ghi nhận phí công việc'
 WHEN 'PAYOUT' THEN 'Đã ghi nhận thanh toán' WHEN 'BONUS' THEN 'Ví được cộng tiền thưởng' ELSE 'Ví có giao dịch mới' END;
 PERFORM worker_inbox_add(w,'wallet:'||a.id,'EARNING','WALLET_'||a.type::text,heading,
 'Biến động ví: '||CASE WHEN a.amount>=0 THEN '+' ELSE '' END||a.amount::text||' đ. Mở ví để xem số dư và lịch sử.','WALLET',a.id,a."createdAt");
END $$;


--
-- Name: worker_wallet_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_wallet_requests (
    id text NOT NULL,
    "workerId" text NOT NULL,
    kind text NOT NULL,
    amount numeric(12,2) NOT NULL,
    status text DEFAULT 'PENDING'::text NOT NULL,
    "clientRequestId" text NOT NULL,
    "requestHash" text NOT NULL,
    "transferCode" text NOT NULL,
    "platformBankAccountId" text,
    "bankAccountVersionId" text,
    note text,
    "reviewedBy" text,
    "reviewNote" text,
    "bankTransferRef" text,
    "reviewedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: worker_inbox_wallet_request(public.worker_wallet_requests); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_wallet_request(a public.worker_wallet_requests) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF a.status NOT IN ('APPROVED','REJECTED','CANCELLED') THEN RETURN; END IF;
 PERFORM worker_inbox_add(a."workerId",'wallet-request:'||a.id||':'||a.status,'EARNING','WALLET_REQUEST_'||a.status,
 CASE a.status WHEN 'APPROVED' THEN 'Yêu cầu ví đã được duyệt' WHEN 'REJECTED' THEN 'Yêu cầu ví bị từ chối' ELSE 'Yêu cầu ví đã được hủy' END,
 coalesce(a."reviewNote",'Mở ví để xem chi tiết yêu cầu và số tiền.'),'WALLET',a.id,coalesce(a."reviewedAt",a."updatedAt"));
END $$;


--
-- Name: worker_inbox_wallet_request_capture(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.worker_inbox_wallet_request_capture() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status THEN PERFORM worker_inbox_wallet_request(NEW); END IF; RETURN NEW;
END $$;


--
-- Name: addresses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.addresses (
    id text NOT NULL,
    "customerId" text NOT NULL,
    title text,
    street text NOT NULL,
    ward text,
    district text,
    city text,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    "isDefault" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: admin_notification_reads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_notification_reads (
    "adminId" text NOT NULL,
    "notificationId" text NOT NULL,
    "readAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: admin_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_notifications (
    id text NOT NULL,
    sequence bigint NOT NULL,
    "eventKey" text NOT NULL,
    section character varying(32) NOT NULL,
    title character varying(160) NOT NULL,
    body character varying(500) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "broadcastAt" timestamp(3) without time zone,
    CONSTRAINT admin_notifications_section CHECK (((section)::text = ANY ((ARRAY['users'::character varying, 'workers'::character varying, 'worker-services'::character varying, 'face-reviews'::character varying, 'bank-accounts'::character varying, 'categories'::character varying, 'services'::character varying, 'orders'::character varying, 'payments'::character varying, 'vouchers'::character varying, 'commissions'::character varying, 'disputes'::character varying, 'support'::character varying, 'feedback'::character varying, 'reports'::character varying, 'settings'::character varying])::text[])))
);


--
-- Name: admin_notifications_sequence_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.admin_notifications_sequence_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: admin_notifications_sequence_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.admin_notifications_sequence_seq OWNED BY public.admin_notifications.sequence;


--
-- Name: ai_analyses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_analyses (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "orderImageId" text,
    "analysisType" text NOT NULL,
    "resultSummary" text,
    "rawResult" jsonb,
    confidence double precision,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: bank_account_action_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bank_account_action_requests (
    id text NOT NULL,
    "clientRequestId" text NOT NULL,
    "bankAccountId" text NOT NULL,
    "requestHash" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: bank_account_evidence; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bank_account_evidence (
    id text NOT NULL,
    "workerId" text NOT NULL,
    "versionId" text,
    "storageKey" text NOT NULL,
    "fileType" character varying(32) NOT NULL,
    "fileSize" integer NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: bank_account_identities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bank_account_identities (
    id text NOT NULL,
    "workerId" text NOT NULL,
    fingerprint text NOT NULL,
    "bankAccountId" text NOT NULL
);


--
-- Name: banks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.banks (
    id text NOT NULL,
    code character varying(20) NOT NULL,
    name character varying(120) NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "accountLengths" integer[] DEFAULT ARRAY[]::integer[],
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: biometric_enrollment_evidence; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_enrollment_evidence (
    "sessionId" text NOT NULL,
    "templateId" text NOT NULL,
    "workerId" text NOT NULL,
    epoch integer NOT NULL,
    "templateVersion" integer NOT NULL,
    "captureDigest" text NOT NULL,
    "documentDigest" text NOT NULL,
    "keyId" text NOT NULL,
    encrypted jsonb,
    "consentVersion" text NOT NULL,
    "consentedAt" timestamp(3) without time zone NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "deletedAt" timestamp(3) without time zone,
    CONSTRAINT biometric_enrollment_evidence_check CHECK ((("expiresAt" > "createdAt") AND ("expiresAt" <= ("createdAt" + '24:00:00'::interval)))),
    CONSTRAINT biometric_enrollment_evidence_check1 CHECK ((("captureDigest" ~ '^[a-f0-9]{64}$'::text) AND ("documentDigest" ~ '^[a-f0-9]{64}$'::text))),
    CONSTRAINT biometric_enrollment_evidence_check2 CHECK ((((encrypted IS NOT NULL) AND ("deletedAt" IS NULL)) OR ((encrypted IS NULL) AND ("deletedAt" IS NOT NULL))))
);


--
-- Name: biometric_proofs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_proofs (
    id text NOT NULL,
    "sessionId" text NOT NULL,
    "workerId" text NOT NULL,
    "templateId" text NOT NULL,
    "templateVersion" integer NOT NULL,
    epoch integer NOT NULL,
    purpose text NOT NULL,
    "orderId" text,
    "modelVersion" text NOT NULL,
    "padModelVersion" text NOT NULL,
    "policyVersion" text NOT NULL,
    "identityScore" double precision NOT NULL,
    "issuedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "consumedAt" timestamp(3) without time zone,
    "revokedAt" timestamp(3) without time zone,
    CONSTRAINT biometric_proof_policy CHECK (((purpose = ANY (ARRAY['DAILY'::text, 'ORDER'::text])) AND (((purpose = 'ORDER'::text) AND ("orderId" IS NOT NULL)) OR ((purpose = 'DAILY'::text) AND ("orderId" IS NULL))) AND ("expiresAt" > "issuedAt") AND (("identityScore" >= ('-1'::integer)::double precision) AND ("identityScore" <= (1)::double precision)) AND ("templateVersion" > 0) AND (epoch >= 0)))
);


--
-- Name: biometric_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_reviews (
    id text NOT NULL,
    "workerId" text NOT NULL,
    "reviewerId" text NOT NULL,
    kind text NOT NULL,
    "evidenceReference" text NOT NULL,
    "evidenceDigest" text NOT NULL,
    reason text NOT NULL,
    "approvedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    epoch integer NOT NULL,
    CONSTRAINT biometric_review_policy CHECK (((kind = ANY (ARRAY['ENROLLMENT'::text, 'REENROLLMENT'::text])) AND ("expiresAt" > "approvedAt") AND (epoch >= 0)))
);


--
-- Name: biometric_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_sessions (
    id text NOT NULL,
    "workerId" text NOT NULL,
    "userId" text NOT NULL,
    purpose text NOT NULL,
    "orderId" text,
    "requestKey" text NOT NULL,
    epoch integer NOT NULL,
    "templateId" text,
    "templateVersion" integer NOT NULL,
    "modelVersion" text NOT NULL,
    "reviewId" text,
    "nonceHash" text NOT NULL,
    state text DEFAULT 'PENDING'::text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    "captureDigest" text,
    "claimId" text,
    "errorCode" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "consumedAt" timestamp(3) without time zone,
    CONSTRAINT biometric_session_policy CHECK (((purpose = ANY (ARRAY['ENROLLMENT'::text, 'DAILY'::text, 'ORDER'::text])) AND (state = ANY (ARRAY['PENDING'::text, 'PROCESSING'::text, 'SUCCEEDED'::text, 'REVOKED'::text])) AND (((purpose = 'ORDER'::text) AND ("orderId" IS NOT NULL)) OR ((purpose <> 'ORDER'::text) AND ("orderId" IS NULL))) AND ("expiresAt" > "createdAt") AND (attempts >= 0) AND ("templateVersion" > 0) AND (epoch >= 0))),
    CONSTRAINT biometric_session_template_required CHECK ((((purpose = 'ENROLLMENT'::text) AND ("templateId" IS NULL)) OR ((purpose = ANY (ARRAY['DAILY'::text, 'ORDER'::text])) AND ("templateId" IS NOT NULL)))),
    CONSTRAINT biometric_session_terminal_state CHECK ((((state = 'SUCCEEDED'::text) AND ("consumedAt" IS NOT NULL) AND ("claimId" IS NOT NULL) AND (attempts > 0)) OR ((state <> 'SUCCEEDED'::text) AND ("consumedAt" IS NULL))))
);


--
-- Name: biometric_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_states (
    "workerId" text NOT NULL,
    epoch integer DEFAULT 0 NOT NULL,
    "lastVersion" integer DEFAULT 0 NOT NULL,
    "consentVersion" text,
    "consentedAt" timestamp(3) without time zone,
    "withdrawnAt" timestamp(3) without time zone,
    CONSTRAINT biometric_state_versions CHECK (((epoch >= 0) AND ("lastVersion" >= 0)))
);


--
-- Name: biometric_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.biometric_templates (
    id text NOT NULL,
    "workerId" text NOT NULL,
    version integer NOT NULL,
    epoch integer NOT NULL,
    "reviewId" text,
    "modelVersion" text NOT NULL,
    "keyId" text NOT NULL,
    encrypted jsonb,
    "consentVersion" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "deletedAt" timestamp(3) without time zone,
    CONSTRAINT biometric_envelope_shape CHECK (((encrypted IS NULL) OR (((jsonb_typeof(encrypted) = 'object'::text) AND ((encrypted ->> 'format'::text) = 'sface-aes256gcm-v1'::text) AND (jsonb_typeof((encrypted -> 'iv'::text)) = 'string'::text) AND (jsonb_typeof((encrypted -> 'tag'::text)) = 'string'::text) AND (jsonb_typeof((encrypted -> 'ciphertext'::text)) = 'string'::text) AND (encrypted ?& ARRAY['format'::text, 'iv'::text, 'tag'::text, 'ciphertext'::text])) IS TRUE))),
    CONSTRAINT biometric_template_policy CHECK (((version > 0) AND (epoch >= 0) AND (((encrypted IS NOT NULL) AND ("deletedAt" IS NULL)) OR ((encrypted IS NULL) AND ("deletedAt" IS NOT NULL) AND ("revokedAt" IS NOT NULL)))))
);


--
-- Name: commission_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.commission_records (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "paymentId" text,
    "grossAmount" numeric(12,2) NOT NULL,
    "commissionRate" double precision NOT NULL,
    "commissionAmount" numeric(12,2) NOT NULL,
    "workerEarnings" numeric(12,2) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: customer_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_profiles (
    id text NOT NULL,
    "userId" text NOT NULL,
    "fullName" text,
    "avatarUrl" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: face_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.face_profiles (
    id text NOT NULL,
    "workerId" text NOT NULL,
    "facePhotoUrl" text NOT NULL,
    "faceEmbedding" jsonb,
    "isRegistered" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: face_verifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.face_verifications (
    id text NOT NULL,
    "faceProfileId" text NOT NULL,
    "orderId" text,
    "capturedPhotoUrl" text NOT NULL,
    "similarityScore" double precision NOT NULL,
    "isMatched" boolean NOT NULL,
    "verifiedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: feedbacks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedbacks (
    id text NOT NULL,
    "feedbackCode" character varying(20) NOT NULL,
    "userId" text NOT NULL,
    category public."FeedbackCategory" NOT NULL,
    title character varying(150) NOT NULL,
    content text NOT NULL,
    status public."FeedbackStatus" DEFAULT 'NEW'::public."FeedbackStatus" NOT NULL,
    "adminReply" text,
    "repliedById" text,
    "readAt" timestamp(3) without time zone,
    "repliedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: order_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_images (
    id text NOT NULL,
    "orderId" text NOT NULL,
    type public."OrderImageType" DEFAULT 'ISSUE'::public."OrderImageType" NOT NULL,
    url text NOT NULL,
    "aiMatchScore" double precision,
    "uploadedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "imageUrl" text,
    "imageType" text,
    description text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: order_travel_locations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_travel_locations (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "workerId" text NOT NULL,
    lat double precision NOT NULL,
    lng double precision NOT NULL,
    accuracy double precision NOT NULL,
    "capturedAt" timestamp(3) without time zone NOT NULL,
    "receivedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT order_travel_location_coords CHECK ((((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision)) AND ((lng >= ('-180'::integer)::double precision) AND (lng <= (180)::double precision)) AND ((accuracy >= (0)::double precision) AND (accuracy <= (100)::double precision))))
);


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id text NOT NULL,
    "customerId" text NOT NULL,
    "workerId" text,
    "categoryId" text NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING_AI'::public."OrderStatus" NOT NULL,
    "addressText" text NOT NULL,
    lat double precision NOT NULL,
    lng double precision NOT NULL,
    note text,
    "aiSuggestedCategoryId" text,
    "aiConfidence" double precision,
    "estimatedPrice" numeric(12,2) NOT NULL,
    "finalPrice" numeric(12,2),
    "commissionPercent" double precision DEFAULT 15.0 NOT NULL,
    "scheduledAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "pickupAddress" text,
    "pickupLat" double precision,
    "pickupLng" double precision,
    "totalPrice" numeric(12,2),
    "commissionRate" double precision DEFAULT 0.15,
    "serviceId" text,
    "customerProfileId" text,
    "addressId" text,
    "cancellationReason" text,
    "cancelledBy" text,
    "startedAt" timestamp(3) without time zone,
    "completedAt" timestamp(3) without time zone,
    "voucherCode" text,
    "voucherDiscount" numeric(12,2) DEFAULT 0 NOT NULL,
    "travelMode" text DEFAULT 'MOTORCYCLE'::text NOT NULL,
    CONSTRAINT orders_voucher_discount_nonnegative CHECK (("voucherDiscount" >= (0)::numeric))
);


--
-- Name: platform_bank_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.platform_bank_accounts (
    id text NOT NULL,
    "bankName" text NOT NULL,
    "bankCode" text NOT NULL,
    "accountNumber" text NOT NULL,
    "holderName" text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdBy" text NOT NULL,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: registration_proofs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registration_proofs (
    "tokenHash" character(64) NOT NULL,
    phone text NOT NULL,
    purpose text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "consumedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviews (
    id text NOT NULL,
    "orderId" text NOT NULL,
    rating integer NOT NULL,
    comment text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "customerId" text,
    "workerId" text,
    "updatedAt" timestamp(3) without time zone
);


--
-- Name: service_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.service_categories (
    id text NOT NULL,
    name text NOT NULL,
    "basePrice" numeric(12,2) DEFAULT 100000 NOT NULL,
    unit text DEFAULT 'lần'::text NOT NULL,
    "estimatedMinutes" integer DEFAULT 60 NOT NULL,
    "warrantyDays" integer DEFAULT 30 NOT NULL,
    slug text,
    description text,
    icon text,
    "iconUrl" text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: service_targets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.service_targets (
    id text NOT NULL,
    "categoryId" text NOT NULL,
    name text NOT NULL,
    slug text,
    icon text,
    description text,
    "isActive" boolean DEFAULT true NOT NULL,
    "sortOrder" integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "aiPrompts" text[] DEFAULT ARRAY[]::text[]
);


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.services (
    id text NOT NULL,
    "categoryId" text NOT NULL,
    name text NOT NULL,
    slug text,
    description text,
    "basePrice" numeric(12,2) NOT NULL,
    "maxPrice" numeric(12,2),
    unit text,
    "estimatedDurationMin" integer,
    "isPopular" boolean DEFAULT false NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "targetId" text
);


--
-- Name: support_attachments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_attachments (
    id text NOT NULL,
    "ticketId" text NOT NULL,
    "messageId" text,
    "storageKey" text NOT NULL,
    "fileName" character varying(160) NOT NULL,
    "fileType" character varying(40) NOT NULL,
    "fileSize" integer NOT NULL,
    "uploadedById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: support_tickets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_tickets (
    id text NOT NULL,
    "ticketCode" character varying(20) NOT NULL,
    "requesterId" text NOT NULL,
    "requesterRole" public."UserRole" NOT NULL,
    "orderId" text,
    category public."SupportTicketCategory" NOT NULL,
    subject character varying(120) NOT NULL,
    description text NOT NULL,
    status public."SupportTicketStatus" DEFAULT 'OPEN'::public."SupportTicketStatus" NOT NULL,
    "assignedAdminId" text,
    "resolutionNote" text,
    "technicalContext" jsonb,
    "clientRequestId" character varying(64) NOT NULL,
    version integer DEFAULT 0 NOT NULL,
    "lastActivityAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "lastStaffActivityAt" timestamp(3) without time zone,
    "requesterReadAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "resolvedAt" timestamp(3) without time zone,
    "closedAt" timestamp(3) without time zone
);


--
-- Name: symptom_catalog_audits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.symptom_catalog_audits (
    id text NOT NULL,
    "actorId" text NOT NULL,
    action text NOT NULL,
    "entityId" text NOT NULL,
    changes jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: symptom_services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.symptom_services (
    "symptomId" text NOT NULL,
    "serviceId" text NOT NULL,
    "targetId" text NOT NULL,
    priority integer DEFAULT 0 NOT NULL,
    reason text,
    "reviewStatus" public."CatalogReviewStatus" DEFAULT 'NEEDS_REVIEW'::public."CatalogReviewStatus" NOT NULL,
    "isActive" boolean DEFAULT false NOT NULL,
    "createdBy" text NOT NULL,
    "updatedBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT symptom_services_priority_check CHECK (((priority >= 0) AND (priority <= 100000))),
    CONSTRAINT symptom_services_review_active_check CHECK (((NOT "isActive") OR ("reviewStatus" = 'APPROVED'::public."CatalogReviewStatus")))
);


--
-- Name: symptoms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.symptoms (
    id text NOT NULL,
    "targetId" text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    aliases text[] DEFAULT ARRAY[]::text[],
    kind public."SymptomKind" DEFAULT 'USER_REPORTED'::public."SymptomKind" NOT NULL,
    "reviewStatus" public."CatalogReviewStatus" DEFAULT 'NEEDS_REVIEW'::public."CatalogReviewStatus" NOT NULL,
    "isActive" boolean DEFAULT false NOT NULL,
    "sortOrder" integer DEFAULT 0 NOT NULL,
    "createdBy" text NOT NULL,
    "updatedBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT symptoms_review_active_check CHECK (((NOT "isActive") OR ("reviewStatus" = 'APPROVED'::public."CatalogReviewStatus"))),
    CONSTRAINT symptoms_sort_order_check CHECK ((("sortOrder" >= 0) AND ("sortOrder" <= 100000)))
);


--
-- Name: system_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.system_settings (
    id text NOT NULL,
    "siteName" text DEFAULT 'FixGo - Nền tảng Dịch vụ Cứu hộ & Sửa chữa'::text NOT NULL,
    "supportEmail" text DEFAULT 'support@fixgo.vn'::text NOT NULL,
    "supportHotline" text DEFAULT '1900-8888'::text NOT NULL,
    "maxSearchRadiusKm" double precision DEFAULT 15.0 NOT NULL,
    "defaultCommissionRate" double precision DEFAULT 15.0 NOT NULL,
    "orderTimeoutSeconds" integer DEFAULT 60 NOT NULL,
    "autoMatching" boolean DEFAULT true NOT NULL,
    "notifyOnArrival" boolean DEFAULT true NOT NULL,
    "smsOtpEnabled" boolean DEFAULT true NOT NULL,
    "maintenanceMode" boolean DEFAULT false NOT NULL,
    "maintenanceMessage" text DEFAULT 'Hệ thống đang bảo trì nâng cấp định kỳ. Xin vui lòng quay lại sau ít phút!'::text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "walletPolicyUpdatedAt" timestamp(3) without time zone,
    "walletPolicyUpdatedBy" text,
    "workerMinimumBalance" integer DEFAULT 500000 NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id text NOT NULL,
    phone text,
    name text,
    email text,
    "passwordHash" text,
    role public."UserRole" DEFAULT 'CUSTOMER'::public."UserRole" NOT NULL,
    "avatarUrl" text,
    status public."UserStatus" DEFAULT 'ACTIVE'::public."UserStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    is_email_verified boolean DEFAULT false NOT NULL,
    google_id text
);


--
-- Name: voucher_redemptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.voucher_redemptions (
    id text NOT NULL,
    "voucherId" text NOT NULL,
    "orderId" text NOT NULL,
    "customerId" text NOT NULL,
    "discountAmount" numeric(12,2) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "releasedAt" timestamp(3) without time zone,
    CONSTRAINT "voucher_redemptions_discountAmount_check" CHECK (("discountAmount" > (0)::numeric))
);


--
-- Name: vouchers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vouchers (
    id text NOT NULL,
    code text NOT NULL,
    title text NOT NULL,
    description text,
    "discountType" text DEFAULT 'PERCENTAGE'::text NOT NULL,
    "discountValue" numeric(12,2) NOT NULL,
    "minOrderValue" numeric(12,2),
    "maxDiscount" numeric(12,2),
    "isActive" boolean DEFAULT true NOT NULL,
    "startDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "endDate" timestamp(3) without time zone NOT NULL,
    "usageLimit" integer,
    "usedCount" integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "perUserLimit" integer DEFAULT 1 NOT NULL,
    "categoryId" text,
    "firstOrderOnly" boolean DEFAULT false NOT NULL
);


--
-- Name: wallets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wallets (
    id text NOT NULL,
    "workerId" text,
    "customerId" text,
    balance numeric(12,2) DEFAULT 0 NOT NULL,
    currency text DEFAULT 'VND'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: worker_bank_account_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_bank_account_versions (
    id text NOT NULL,
    "bankAccountId" text NOT NULL,
    version integer NOT NULL,
    "bankId" text NOT NULL,
    "bankCode" character varying(20) NOT NULL,
    "bankName" character varying(120) NOT NULL,
    "encryptedAccountNumber" text NOT NULL,
    "lastFour" character varying(4) NOT NULL,
    "holderName" character varying(100) NOT NULL,
    "workerNameAtSubmission" character varying(100) NOT NULL,
    status public."BankAccountStatus" DEFAULT 'PENDING'::public."BankAccountStatus" NOT NULL,
    "rejectionReason" character varying(500),
    "reviewedBy" text,
    "reviewedAt" timestamp(3) without time zone,
    "clientRequestId" text NOT NULL,
    "requestHash" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "defaultRequested" boolean DEFAULT false NOT NULL,
    "evidenceReviewNote" character varying(500),
    "verificationMethod" character varying(40)
);


--
-- Name: worker_bank_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_bank_accounts (
    id text NOT NULL,
    "workerId" text NOT NULL,
    revision integer DEFAULT 0 NOT NULL,
    "lastVersion" integer DEFAULT 0 NOT NULL,
    "currentVersionId" text,
    "latestVersionId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "deactivatedAt" timestamp(3) without time zone,
    "isActive" boolean DEFAULT true NOT NULL,
    "isDefault" boolean DEFAULT false NOT NULL,
    CONSTRAINT bank_default_requires_active_version CHECK (((NOT "isDefault") OR ("isActive" AND ("currentVersionId" IS NOT NULL))))
);


--
-- Name: worker_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_notifications (
    id text NOT NULL,
    "workerId" text NOT NULL,
    "eventKey" character varying(200) NOT NULL,
    category character varying(16) NOT NULL,
    type character varying(64) NOT NULL,
    title character varying(160) NOT NULL,
    body character varying(1000) NOT NULL,
    target character varying(32) NOT NULL,
    "targetId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "readAt" timestamp(3) without time zone,
    "broadcastAt" timestamp(3) without time zone,
    CONSTRAINT worker_notifications_category CHECK (((category)::text = ANY ((ARRAY['JOB'::character varying, 'ACCOUNT'::character varying, 'EARNING'::character varying])::text[]))),
    CONSTRAINT worker_notifications_target CHECK (((target)::text = ANY ((ARRAY['ORDER'::character varying, 'AVAILABLE_JOBS'::character varying, 'PROFILE'::character varying, 'FACE'::character varying, 'SERVICES'::character varying, 'BANK'::character varying, 'WALLET'::character varying, 'SUPPORT'::character varying])::text[])))
);


--
-- Name: worker_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_profiles (
    id text NOT NULL,
    "userId" text NOT NULL,
    "faceVerifiedAt" timestamp(3) without time zone,
    rating double precision DEFAULT 5.0 NOT NULL,
    "isOnline" boolean DEFAULT false NOT NULL,
    "currentLat" double precision,
    "currentLng" double precision,
    "serviceCategoryIds" text[] DEFAULT ARRAY[]::text[],
    "kycStatus" public."KycStatus" DEFAULT 'PENDING'::public."KycStatus" NOT NULL,
    "fullName" text,
    "avatarUrl" text,
    "approvalStatus" public."WorkerApprovalStatus" DEFAULT 'DRAFT'::public."WorkerApprovalStatus" NOT NULL,
    "idCardNumber" text,
    "idCardVerified" boolean DEFAULT false NOT NULL,
    skills text[] DEFAULT ARRAY[]::text[],
    bio text,
    "experienceYears" integer,
    "ratingAvg" double precision DEFAULT 5.0 NOT NULL,
    "totalReviews" integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "currentLocation" public.geometry,
    "approvalRejectionReason" character varying(500)
);


--
-- Name: worker_services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_services (
    id text NOT NULL,
    "workerId" text NOT NULL,
    "serviceId" text NOT NULL,
    "customPrice" numeric(12,2),
    "isAvailable" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "approvalStatus" public."WorkerServiceApprovalStatus" DEFAULT 'PENDING'::public."WorkerServiceApprovalStatus" NOT NULL,
    "rejectionReason" text,
    "requestedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "reviewedAt" timestamp(3) without time zone,
    "reviewedById" text,
    version integer DEFAULT 0 NOT NULL
);


--
-- Name: worker_wallets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.worker_wallets (
    id text NOT NULL,
    "workerId" text NOT NULL,
    balance numeric(12,2) DEFAULT 0 NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: admin_notifications sequence; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notifications ALTER COLUMN sequence SET DEFAULT nextval('public.admin_notifications_sequence_seq'::regclass);


--
-- Name: addresses addresses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addresses
    ADD CONSTRAINT addresses_pkey PRIMARY KEY (id);


--
-- Name: admin_notification_reads admin_notification_reads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notification_reads
    ADD CONSTRAINT admin_notification_reads_pkey PRIMARY KEY ("adminId", "notificationId");


--
-- Name: admin_notifications admin_notifications_eventKey_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notifications
    ADD CONSTRAINT "admin_notifications_eventKey_key" UNIQUE ("eventKey");


--
-- Name: admin_notifications admin_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notifications
    ADD CONSTRAINT admin_notifications_pkey PRIMARY KEY (id);


--
-- Name: admin_notifications admin_notifications_sequence_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notifications
    ADD CONSTRAINT admin_notifications_sequence_key UNIQUE (sequence);


--
-- Name: ai_analyses ai_analyses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_analyses
    ADD CONSTRAINT ai_analyses_pkey PRIMARY KEY (id);


--
-- Name: bank_account_action_requests bank_account_action_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_action_requests
    ADD CONSTRAINT bank_account_action_requests_pkey PRIMARY KEY (id);


--
-- Name: bank_account_audits bank_account_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_audits
    ADD CONSTRAINT bank_account_audits_pkey PRIMARY KEY (id);


--
-- Name: bank_account_evidence bank_account_evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_evidence
    ADD CONSTRAINT bank_account_evidence_pkey PRIMARY KEY (id);


--
-- Name: bank_account_identities bank_account_identities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_identities
    ADD CONSTRAINT bank_account_identities_pkey PRIMARY KEY (id);


--
-- Name: banks banks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.banks
    ADD CONSTRAINT banks_pkey PRIMARY KEY (id);


--
-- Name: biometric_audits biometric_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_audits
    ADD CONSTRAINT biometric_audits_pkey PRIMARY KEY (id);


--
-- Name: biometric_enrollment_evidence biometric_enrollment_evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_enrollment_evidence
    ADD CONSTRAINT biometric_enrollment_evidence_pkey PRIMARY KEY ("sessionId");


--
-- Name: biometric_enrollment_evidence biometric_enrollment_evidence_templateId_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_enrollment_evidence
    ADD CONSTRAINT "biometric_enrollment_evidence_templateId_key" UNIQUE ("templateId");


--
-- Name: biometric_proofs biometric_proofs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_proofs
    ADD CONSTRAINT biometric_proofs_pkey PRIMARY KEY (id);


--
-- Name: biometric_reviews biometric_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_reviews
    ADD CONSTRAINT biometric_reviews_pkey PRIMARY KEY (id);


--
-- Name: biometric_sessions biometric_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_sessions
    ADD CONSTRAINT biometric_sessions_pkey PRIMARY KEY (id);


--
-- Name: biometric_states biometric_states_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_states
    ADD CONSTRAINT biometric_states_pkey PRIMARY KEY ("workerId");


--
-- Name: biometric_templates biometric_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_templates
    ADD CONSTRAINT biometric_templates_pkey PRIMARY KEY (id);


--
-- Name: commission_records commission_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.commission_records
    ADD CONSTRAINT commission_records_pkey PRIMARY KEY (id);


--
-- Name: customer_profiles customer_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_profiles
    ADD CONSTRAINT customer_profiles_pkey PRIMARY KEY (id);


--
-- Name: face_profiles face_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.face_profiles
    ADD CONSTRAINT face_profiles_pkey PRIMARY KEY (id);


--
-- Name: face_verifications face_verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.face_verifications
    ADD CONSTRAINT face_verifications_pkey PRIMARY KEY (id);


--
-- Name: feedbacks feedbacks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedbacks
    ADD CONSTRAINT feedbacks_pkey PRIMARY KEY (id);


--
-- Name: order_images order_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_images
    ADD CONSTRAINT order_images_pkey PRIMARY KEY (id);


--
-- Name: order_status_histories order_status_histories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_status_histories
    ADD CONSTRAINT order_status_histories_pkey PRIMARY KEY (id);


--
-- Name: order_travel_locations order_travel_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_travel_locations
    ADD CONSTRAINT order_travel_locations_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: platform_bank_accounts platform_bank_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_bank_accounts
    ADD CONSTRAINT platform_bank_accounts_pkey PRIMARY KEY (id);


--
-- Name: registration_proofs registration_proofs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_proofs
    ADD CONSTRAINT registration_proofs_pkey PRIMARY KEY ("tokenHash");


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: service_categories service_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_categories
    ADD CONSTRAINT service_categories_pkey PRIMARY KEY (id);


--
-- Name: service_targets service_targets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_targets
    ADD CONSTRAINT service_targets_pkey PRIMARY KEY (id);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: support_attachments support_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_attachments
    ADD CONSTRAINT support_attachments_pkey PRIMARY KEY (id);


--
-- Name: support_messages support_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_messages
    ADD CONSTRAINT support_messages_pkey PRIMARY KEY (id);


--
-- Name: support_ticket_histories support_ticket_histories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_histories
    ADD CONSTRAINT support_ticket_histories_pkey PRIMARY KEY (id);


--
-- Name: support_tickets support_tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_pkey PRIMARY KEY (id);


--
-- Name: symptom_catalog_audits symptom_catalog_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.symptom_catalog_audits
    ADD CONSTRAINT symptom_catalog_audits_pkey PRIMARY KEY (id);


--
-- Name: symptom_services symptom_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.symptom_services
    ADD CONSTRAINT symptom_services_pkey PRIMARY KEY ("symptomId", "serviceId");


--
-- Name: symptoms symptoms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.symptoms
    ADD CONSTRAINT symptoms_pkey PRIMARY KEY (id);


--
-- Name: system_settings system_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: voucher_redemptions voucher_redemptions_orderId_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_redemptions
    ADD CONSTRAINT "voucher_redemptions_orderId_key" UNIQUE ("orderId");


--
-- Name: voucher_redemptions voucher_redemptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_redemptions
    ADD CONSTRAINT voucher_redemptions_pkey PRIMARY KEY (id);


--
-- Name: vouchers vouchers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vouchers
    ADD CONSTRAINT vouchers_pkey PRIMARY KEY (id);


--
-- Name: wallet_transactions wallet_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT wallet_transactions_pkey PRIMARY KEY (id);


--
-- Name: wallets wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_pkey PRIMARY KEY (id);


--
-- Name: worker_bank_account_versions worker_bank_account_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_account_versions
    ADD CONSTRAINT worker_bank_account_versions_pkey PRIMARY KEY (id);


--
-- Name: worker_bank_accounts worker_bank_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_accounts
    ADD CONSTRAINT worker_bank_accounts_pkey PRIMARY KEY (id);


--
-- Name: worker_notifications worker_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_notifications
    ADD CONSTRAINT worker_notifications_pkey PRIMARY KEY (id);


--
-- Name: worker_profiles worker_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_profiles
    ADD CONSTRAINT worker_profiles_pkey PRIMARY KEY (id);


--
-- Name: worker_service_audits worker_service_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_service_audits
    ADD CONSTRAINT worker_service_audits_pkey PRIMARY KEY (id);


--
-- Name: worker_services worker_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_services
    ADD CONSTRAINT worker_services_pkey PRIMARY KEY (id);


--
-- Name: worker_wallet_requests worker_wallet_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_wallet_requests
    ADD CONSTRAINT worker_wallet_requests_pkey PRIMARY KEY (id);


--
-- Name: worker_wallets worker_wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_wallets
    ADD CONSTRAINT worker_wallets_pkey PRIMARY KEY (id);


--
-- Name: admin_notification_reads_notificationId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "admin_notification_reads_notificationId_idx" ON public.admin_notification_reads USING btree ("notificationId");


--
-- Name: admin_notifications_broadcastAt_sequence_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "admin_notifications_broadcastAt_sequence_idx" ON public.admin_notifications USING btree ("broadcastAt", sequence);


--
-- Name: admin_notifications_section_sequence_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX admin_notifications_section_sequence_idx ON public.admin_notifications USING btree (section, sequence);


--
-- Name: bank_account_action_requests_clientRequestId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "bank_account_action_requests_clientRequestId_key" ON public.bank_account_action_requests USING btree ("clientRequestId");


--
-- Name: bank_account_audits_versionId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "bank_account_audits_versionId_createdAt_idx" ON public.bank_account_audits USING btree ("versionId", "createdAt");


--
-- Name: bank_account_evidence_storageKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "bank_account_evidence_storageKey_key" ON public.bank_account_evidence USING btree ("storageKey");


--
-- Name: bank_account_evidence_versionId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "bank_account_evidence_versionId_key" ON public.bank_account_evidence USING btree ("versionId");


--
-- Name: bank_account_evidence_workerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "bank_account_evidence_workerId_createdAt_idx" ON public.bank_account_evidence USING btree ("workerId", "createdAt");


--
-- Name: bank_account_identities_bankAccountId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "bank_account_identities_bankAccountId_idx" ON public.bank_account_identities USING btree ("bankAccountId");


--
-- Name: bank_account_identities_workerId_fingerprint_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "bank_account_identities_workerId_fingerprint_key" ON public.bank_account_identities USING btree ("workerId", fingerprint);


--
-- Name: banks_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX banks_code_key ON public.banks USING btree (code);


--
-- Name: biometric_audits_workerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "biometric_audits_workerId_createdAt_idx" ON public.biometric_audits USING btree ("workerId", "createdAt");


--
-- Name: biometric_enrollment_evidence_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX biometric_enrollment_evidence_expiry_idx ON public.biometric_enrollment_evidence USING btree ("expiresAt", "deletedAt");


--
-- Name: biometric_enrollment_evidence_worker_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX biometric_enrollment_evidence_worker_idx ON public.biometric_enrollment_evidence USING btree ("workerId", "deletedAt");


--
-- Name: biometric_one_active_template; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_one_active_template ON public.biometric_templates USING btree ("workerId") WHERE (("revokedAt" IS NULL) AND ("deletedAt" IS NULL));


--
-- Name: biometric_proof_binding_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_proof_binding_key ON public.biometric_proofs USING btree ("sessionId", "workerId", "templateId", "templateVersion", epoch, purpose, "modelVersion");


--
-- Name: biometric_proofs_orderId_consumedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "biometric_proofs_orderId_consumedAt_idx" ON public.biometric_proofs USING btree ("orderId", "consumedAt");


--
-- Name: biometric_proofs_sessionId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "biometric_proofs_sessionId_key" ON public.biometric_proofs USING btree ("sessionId");


--
-- Name: biometric_proofs_workerId_purpose_expiresAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "biometric_proofs_workerId_purpose_expiresAt_idx" ON public.biometric_proofs USING btree ("workerId", purpose, "expiresAt");


--
-- Name: biometric_review_binding_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_review_binding_key ON public.biometric_reviews USING btree (id, "workerId", epoch);


--
-- Name: biometric_reviews_workerId_revokedAt_expiresAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "biometric_reviews_workerId_revokedAt_expiresAt_idx" ON public.biometric_reviews USING btree ("workerId", "revokedAt", "expiresAt");


--
-- Name: biometric_session_binding_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_session_binding_key ON public.biometric_sessions USING btree (id, "workerId", "templateId", "templateVersion", epoch, purpose, "modelVersion");


--
-- Name: biometric_session_order_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_session_order_key ON public.biometric_sessions USING btree (id, "orderId");


--
-- Name: biometric_sessions_workerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "biometric_sessions_workerId_createdAt_idx" ON public.biometric_sessions USING btree ("workerId", "createdAt");


--
-- Name: biometric_sessions_workerId_requestKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "biometric_sessions_workerId_requestKey_key" ON public.biometric_sessions USING btree ("workerId", "requestKey");


--
-- Name: biometric_template_binding_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_template_binding_key ON public.biometric_templates USING btree (id, "workerId", version, epoch, "modelVersion");


--
-- Name: biometric_templates_workerId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "biometric_templates_workerId_version_key" ON public.biometric_templates USING btree ("workerId", version);


--
-- Name: biometric_worker_identity_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX biometric_worker_identity_key ON public.worker_profiles USING btree (id, "userId");


--
-- Name: commission_records_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "commission_records_orderId_key" ON public.commission_records USING btree ("orderId");


--
-- Name: commission_records_paymentId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "commission_records_paymentId_key" ON public.commission_records USING btree ("paymentId");


--
-- Name: customer_profiles_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "customer_profiles_userId_key" ON public.customer_profiles USING btree ("userId");


--
-- Name: face_profiles_workerId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "face_profiles_workerId_key" ON public.face_profiles USING btree ("workerId");


--
-- Name: feedbacks_category_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "feedbacks_category_createdAt_idx" ON public.feedbacks USING btree (category, "createdAt");


--
-- Name: feedbacks_feedbackCode_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "feedbacks_feedbackCode_key" ON public.feedbacks USING btree ("feedbackCode");


--
-- Name: feedbacks_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "feedbacks_status_createdAt_idx" ON public.feedbacks USING btree (status, "createdAt");


--
-- Name: feedbacks_userId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "feedbacks_userId_createdAt_idx" ON public.feedbacks USING btree ("userId", "createdAt");


--
-- Name: order_images_orderId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "order_images_orderId_idx" ON public.order_images USING btree ("orderId");


--
-- Name: order_status_histories_orderId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "order_status_histories_orderId_idx" ON public.order_status_histories USING btree ("orderId");


--
-- Name: order_travel_locations_orderId_capturedAt_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "order_travel_locations_orderId_capturedAt_key" ON public.order_travel_locations USING btree ("orderId", "capturedAt");


--
-- Name: order_travel_locations_orderId_workerId_capturedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "order_travel_locations_orderId_workerId_capturedAt_idx" ON public.order_travel_locations USING btree ("orderId", "workerId", "capturedAt");


--
-- Name: orders_categoryId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "orders_categoryId_idx" ON public.orders USING btree ("categoryId");


--
-- Name: orders_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "orders_customerId_idx" ON public.orders USING btree ("customerId");


--
-- Name: orders_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_status_idx ON public.orders USING btree (status);


--
-- Name: orders_workerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "orders_workerId_idx" ON public.orders USING btree ("workerId");


--
-- Name: payments_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "payments_orderId_key" ON public.payments USING btree ("orderId");


--
-- Name: platform_bank_accounts_bankCode_accountNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "platform_bank_accounts_bankCode_accountNumber_key" ON public.platform_bank_accounts USING btree ("bankCode", "accountNumber");


--
-- Name: registration_proofs_expiresAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "registration_proofs_expiresAt_idx" ON public.registration_proofs USING btree ("expiresAt");


--
-- Name: reviews_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "reviews_orderId_key" ON public.reviews USING btree ("orderId");


--
-- Name: service_categories_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX service_categories_slug_key ON public.service_categories USING btree (slug);


--
-- Name: service_targets_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX service_targets_slug_key ON public.service_targets USING btree (slug);


--
-- Name: services_id_target_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX services_id_target_key ON public.services USING btree (id, "targetId");


--
-- Name: services_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX services_slug_key ON public.services USING btree (slug);


--
-- Name: support_attachments_storageKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "support_attachments_storageKey_key" ON public.support_attachments USING btree ("storageKey");


--
-- Name: support_attachments_ticketId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_attachments_ticketId_idx" ON public.support_attachments USING btree ("ticketId");


--
-- Name: support_messages_senderId_clientRequestId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "support_messages_senderId_clientRequestId_key" ON public.support_messages USING btree ("senderId", "clientRequestId");


--
-- Name: support_messages_ticketId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_messages_ticketId_createdAt_idx" ON public.support_messages USING btree ("ticketId", "createdAt");


--
-- Name: support_ticket_histories_ticketId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_ticket_histories_ticketId_createdAt_idx" ON public.support_ticket_histories USING btree ("ticketId", "createdAt");


--
-- Name: support_tickets_assignedAdminId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_tickets_assignedAdminId_idx" ON public.support_tickets USING btree ("assignedAdminId");


--
-- Name: support_tickets_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_tickets_createdAt_idx" ON public.support_tickets USING btree ("createdAt");


--
-- Name: support_tickets_orderId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_tickets_orderId_idx" ON public.support_tickets USING btree ("orderId");


--
-- Name: support_tickets_requesterId_clientRequestId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "support_tickets_requesterId_clientRequestId_key" ON public.support_tickets USING btree ("requesterId", "clientRequestId");


--
-- Name: support_tickets_requesterId_lastActivityAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_tickets_requesterId_lastActivityAt_idx" ON public.support_tickets USING btree ("requesterId", "lastActivityAt");


--
-- Name: support_tickets_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "support_tickets_status_createdAt_idx" ON public.support_tickets USING btree (status, "createdAt");


--
-- Name: support_tickets_ticketCode_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "support_tickets_ticketCode_key" ON public.support_tickets USING btree ("ticketCode");


--
-- Name: symptom_catalog_audits_entityId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "symptom_catalog_audits_entityId_createdAt_idx" ON public.symptom_catalog_audits USING btree ("entityId", "createdAt");


--
-- Name: symptom_services_targetId_isActive_priority_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "symptom_services_targetId_isActive_priority_idx" ON public.symptom_services USING btree ("targetId", "isActive", priority);


--
-- Name: symptoms_id_target_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX symptoms_id_target_key ON public.symptoms USING btree (id, "targetId");


--
-- Name: symptoms_targetId_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "symptoms_targetId_code_key" ON public.symptoms USING btree ("targetId", code);


--
-- Name: symptoms_targetId_isActive_sortOrder_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "symptoms_targetId_isActive_sortOrder_idx" ON public.symptoms USING btree ("targetId", "isActive", "sortOrder");


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_google_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_google_id_key ON public.users USING btree (google_id);


--
-- Name: users_phone_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_phone_key ON public.users USING btree (phone);


--
-- Name: voucher_redemptions_voucherId_customerId_releasedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "voucher_redemptions_voucherId_customerId_releasedAt_idx" ON public.voucher_redemptions USING btree ("voucherId", "customerId", "releasedAt");


--
-- Name: vouchers_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX vouchers_code_key ON public.vouchers USING btree (code);


--
-- Name: wallet_transactions_idempotencyKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "wallet_transactions_idempotencyKey_key" ON public.wallet_transactions USING btree ("idempotencyKey");


--
-- Name: wallet_transactions_orderId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "wallet_transactions_orderId_idx" ON public.wallet_transactions USING btree ("orderId");


--
-- Name: wallet_transactions_walletId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "wallet_transactions_walletId_idx" ON public.wallet_transactions USING btree ("walletId");


--
-- Name: wallets_customerId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "wallets_customerId_key" ON public.wallets USING btree ("customerId");


--
-- Name: wallets_workerId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "wallets_workerId_key" ON public.wallets USING btree ("workerId");


--
-- Name: worker_bank_account_versions_bankAccountId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_bank_account_versions_bankAccountId_version_key" ON public.worker_bank_account_versions USING btree ("bankAccountId", version);


--
-- Name: worker_bank_account_versions_clientRequestId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_bank_account_versions_clientRequestId_key" ON public.worker_bank_account_versions USING btree ("clientRequestId");


--
-- Name: worker_bank_account_versions_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_bank_account_versions_status_createdAt_idx" ON public.worker_bank_account_versions USING btree (status, "createdAt");


--
-- Name: worker_bank_accounts_currentVersionId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_bank_accounts_currentVersionId_key" ON public.worker_bank_accounts USING btree ("currentVersionId");


--
-- Name: worker_bank_accounts_latestVersionId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_bank_accounts_latestVersionId_key" ON public.worker_bank_accounts USING btree ("latestVersionId");


--
-- Name: worker_bank_accounts_one_active_default; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX worker_bank_accounts_one_active_default ON public.worker_bank_accounts USING btree ("workerId") WHERE ("isDefault" AND "isActive");


--
-- Name: worker_bank_accounts_workerId_isActive_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_bank_accounts_workerId_isActive_idx" ON public.worker_bank_accounts USING btree ("workerId", "isActive");


--
-- Name: worker_notifications_broadcastAt_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_notifications_broadcastAt_createdAt_idx" ON public.worker_notifications USING btree ("broadcastAt", "createdAt");


--
-- Name: worker_notifications_workerId_createdAt_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_notifications_workerId_createdAt_id_idx" ON public.worker_notifications USING btree ("workerId", "createdAt", id);


--
-- Name: worker_notifications_workerId_eventKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_notifications_workerId_eventKey_key" ON public.worker_notifications USING btree ("workerId", "eventKey");


--
-- Name: worker_notifications_workerId_readAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_notifications_workerId_readAt_idx" ON public.worker_notifications USING btree ("workerId", "readAt");


--
-- Name: worker_profiles_currentLat_currentLng_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_profiles_currentLat_currentLng_idx" ON public.worker_profiles USING btree ("currentLat", "currentLng");


--
-- Name: worker_profiles_currentLocation_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_profiles_currentLocation_idx" ON public.worker_profiles USING gist ("currentLocation");


--
-- Name: worker_profiles_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_profiles_userId_key" ON public.worker_profiles USING btree ("userId");


--
-- Name: worker_service_audits_workerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_service_audits_workerId_createdAt_idx" ON public.worker_service_audits USING btree ("workerId", "createdAt");


--
-- Name: worker_service_audits_workerServiceId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_service_audits_workerServiceId_idx" ON public.worker_service_audits USING btree ("workerServiceId");


--
-- Name: worker_services_approvalStatus_requestedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_services_approvalStatus_requestedAt_idx" ON public.worker_services USING btree ("approvalStatus", "requestedAt");


--
-- Name: worker_services_workerId_serviceId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_services_workerId_serviceId_key" ON public.worker_services USING btree ("workerId", "serviceId");


--
-- Name: worker_wallet_requests_bankTransferRef_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_wallet_requests_bankTransferRef_key" ON public.worker_wallet_requests USING btree ("bankTransferRef");


--
-- Name: worker_wallet_requests_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "worker_wallet_requests_status_createdAt_idx" ON public.worker_wallet_requests USING btree (status, "createdAt");


--
-- Name: worker_wallet_requests_transferCode_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_wallet_requests_transferCode_key" ON public.worker_wallet_requests USING btree ("transferCode");


--
-- Name: worker_wallet_requests_workerId_clientRequestId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_wallet_requests_workerId_clientRequestId_key" ON public.worker_wallet_requests USING btree ("workerId", "clientRequestId");


--
-- Name: worker_wallets_workerId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "worker_wallets_workerId_key" ON public.worker_wallets USING btree ("workerId");


--
-- Name: bank_account_action_requests admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.bank_account_action_requests FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('bank-accounts');


--
-- Name: banks admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.banks FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('bank-accounts');


--
-- Name: biometric_reviews admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.biometric_reviews FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('face-reviews');


--
-- Name: biometric_templates admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.biometric_templates FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('face-reviews');


--
-- Name: commission_records admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.commission_records FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('commissions');


--
-- Name: face_profiles admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.face_profiles FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('face-reviews');


--
-- Name: feedbacks admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.feedbacks FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('feedback');


--
-- Name: order_images admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.order_images FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('orders');


--
-- Name: order_status_histories admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.order_status_histories FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('orders');


--
-- Name: orders admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('orders');


--
-- Name: payments admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('payments');


--
-- Name: platform_bank_accounts admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.platform_bank_accounts FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('payments');


--
-- Name: reviews admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('orders');


--
-- Name: service_categories admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.service_categories FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('categories');


--
-- Name: service_targets admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.service_targets FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('services');


--
-- Name: services admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('services');


--
-- Name: support_attachments admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.support_attachments FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('support');


--
-- Name: support_messages admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.support_messages FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('support');


--
-- Name: support_ticket_histories admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.support_ticket_histories FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('support');


--
-- Name: support_tickets admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('support');


--
-- Name: system_settings admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.system_settings FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('settings');


--
-- Name: users admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('users');


--
-- Name: vouchers admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.vouchers FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('vouchers');


--
-- Name: wallet_transactions admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.wallet_transactions FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('payments');


--
-- Name: worker_bank_account_versions admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.worker_bank_account_versions FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('bank-accounts');


--
-- Name: worker_bank_accounts admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.worker_bank_accounts FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('bank-accounts');


--
-- Name: worker_profiles admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.worker_profiles FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('workers');


--
-- Name: worker_services admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.worker_services FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('worker-services');


--
-- Name: worker_wallet_requests admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.worker_wallet_requests FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('payments');


--
-- Name: worker_wallets admin_inbox_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER admin_inbox_change AFTER INSERT OR DELETE OR UPDATE ON public.worker_wallets FOR EACH ROW EXECUTE FUNCTION public.admin_inbox_capture('payments');


--
-- Name: biometric_enrollment_evidence biometric_enrollment_evidence_binding; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_enrollment_evidence_binding BEFORE INSERT OR UPDATE ON public.biometric_enrollment_evidence FOR EACH ROW EXECUTE FUNCTION public.biometric_enrollment_evidence_binding();


--
-- Name: biometric_proofs biometric_proof_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_proof_guard BEFORE INSERT OR UPDATE ON public.biometric_proofs FOR EACH ROW EXECUTE FUNCTION public.biometric_proof_guard();


--
-- Name: biometric_reviews biometric_review_authority; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_review_authority BEFORE INSERT ON public.biometric_reviews FOR EACH ROW EXECUTE FUNCTION public.biometric_validate_review();


--
-- Name: biometric_sessions biometric_session_authority; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_session_authority BEFORE INSERT ON public.biometric_sessions FOR EACH ROW EXECUTE FUNCTION public.biometric_validate_session_insert();


--
-- Name: biometric_sessions biometric_session_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_session_immutable BEFORE UPDATE ON public.biometric_sessions FOR EACH ROW EXECUTE FUNCTION public.biometric_session_immutable();


--
-- Name: biometric_states biometric_state_monotonic; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_state_monotonic BEFORE UPDATE ON public.biometric_states FOR EACH ROW EXECUTE FUNCTION public.biometric_state_monotonic();


--
-- Name: biometric_proofs biometric_supervised_proof; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_supervised_proof BEFORE INSERT ON public.biometric_proofs FOR EACH ROW EXECUTE FUNCTION public.biometric_supervised_proof();


--
-- Name: biometric_templates biometric_template_authority; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_template_authority BEFORE INSERT ON public.biometric_templates FOR EACH ROW EXECUTE FUNCTION public.biometric_validate_template_insert();


--
-- Name: biometric_templates biometric_template_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER biometric_template_immutable BEFORE UPDATE ON public.biometric_templates FOR EACH ROW EXECUTE FUNCTION public.biometric_template_immutable();


--
-- Name: bank_account_audits worker_inbox_bank; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_bank AFTER INSERT ON public.bank_account_audits FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_capture();


--
-- Name: biometric_enrollment_evidence worker_inbox_expired_face; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_expired_face AFTER UPDATE ON public.biometric_enrollment_evidence FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_expired_face();


--
-- Name: biometric_audits worker_inbox_face; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_face AFTER INSERT ON public.biometric_audits FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_capture();


--
-- Name: worker_notifications worker_inbox_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_immutable BEFORE UPDATE ON public.worker_notifications FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_immutable();


--
-- Name: order_status_histories worker_inbox_order; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_order AFTER INSERT ON public.order_status_histories FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_capture();


--
-- Name: payments worker_inbox_payment; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_payment AFTER INSERT OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_payment_capture();


--
-- Name: worker_profiles worker_inbox_profile; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_profile AFTER UPDATE OF "approvalStatus" ON public.worker_profiles FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_profile();


--
-- Name: worker_service_audits worker_inbox_service; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_service AFTER INSERT ON public.worker_service_audits FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_capture();


--
-- Name: support_ticket_histories worker_inbox_support_history; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_support_history AFTER INSERT ON public.support_ticket_histories FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_support_capture();


--
-- Name: support_messages worker_inbox_support_message; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_support_message AFTER INSERT ON public.support_messages FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_support_capture();


--
-- Name: wallet_transactions worker_inbox_wallet; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_wallet AFTER INSERT ON public.wallet_transactions FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_capture();


--
-- Name: worker_wallet_requests worker_inbox_wallet_request; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER worker_inbox_wallet_request AFTER UPDATE OF status ON public.worker_wallet_requests FOR EACH ROW EXECUTE FUNCTION public.worker_inbox_wallet_request_capture();


--
-- Name: addresses addresses_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addresses
    ADD CONSTRAINT "addresses_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customer_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: admin_notification_reads admin_notification_reads_adminId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notification_reads
    ADD CONSTRAINT "admin_notification_reads_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: admin_notification_reads admin_notification_reads_notificationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_notification_reads
    ADD CONSTRAINT "admin_notification_reads_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES public.admin_notifications(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ai_analyses ai_analyses_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_analyses
    ADD CONSTRAINT "ai_analyses_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ai_analyses ai_analyses_orderImageId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_analyses
    ADD CONSTRAINT "ai_analyses_orderImageId_fkey" FOREIGN KEY ("orderImageId") REFERENCES public.order_images(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: bank_account_action_requests bank_account_action_requests_bankAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_action_requests
    ADD CONSTRAINT "bank_account_action_requests_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES public.worker_bank_accounts(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bank_account_audits bank_account_audits_actorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_audits
    ADD CONSTRAINT "bank_account_audits_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bank_account_audits bank_account_audits_bankId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_audits
    ADD CONSTRAINT "bank_account_audits_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES public.banks(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bank_account_audits bank_account_audits_versionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_audits
    ADD CONSTRAINT "bank_account_audits_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES public.worker_bank_account_versions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bank_account_evidence bank_account_evidence_versionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_evidence
    ADD CONSTRAINT "bank_account_evidence_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES public.worker_bank_account_versions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bank_account_evidence bank_account_evidence_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_evidence
    ADD CONSTRAINT "bank_account_evidence_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: bank_account_identities bank_account_identities_bankAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_account_identities
    ADD CONSTRAINT "bank_account_identities_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES public.worker_bank_accounts(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: biometric_enrollment_evidence biometric_enrollment_evidence_sessionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_enrollment_evidence
    ADD CONSTRAINT "biometric_enrollment_evidence_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES public.biometric_sessions(id) ON UPDATE RESTRICT ON DELETE CASCADE;


--
-- Name: biometric_enrollment_evidence biometric_enrollment_evidence_templateId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_enrollment_evidence
    ADD CONSTRAINT "biometric_enrollment_evidence_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES public.biometric_templates(id) ON UPDATE RESTRICT ON DELETE CASCADE;


--
-- Name: biometric_proofs biometric_proofs_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_proofs
    ADD CONSTRAINT "biometric_proofs_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_proofs biometric_proofs_sessionId_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_proofs
    ADD CONSTRAINT "biometric_proofs_sessionId_orderId_fkey" FOREIGN KEY ("sessionId", "orderId") REFERENCES public.biometric_sessions(id, "orderId") ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_proofs biometric_proofs_sessionId_workerId_templateId_templateVer_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_proofs
    ADD CONSTRAINT "biometric_proofs_sessionId_workerId_templateId_templateVer_fkey" FOREIGN KEY ("sessionId", "workerId", "templateId", "templateVersion", epoch, purpose, "modelVersion") REFERENCES public.biometric_sessions(id, "workerId", "templateId", "templateVersion", epoch, purpose, "modelVersion") ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_proofs biometric_proofs_templateId_workerId_templateVersion_epoch_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_proofs
    ADD CONSTRAINT "biometric_proofs_templateId_workerId_templateVersion_epoch_fkey" FOREIGN KEY ("templateId", "workerId", "templateVersion", epoch, "modelVersion") REFERENCES public.biometric_templates(id, "workerId", version, epoch, "modelVersion") ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_proofs biometric_proofs_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_proofs
    ADD CONSTRAINT "biometric_proofs_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: biometric_reviews biometric_reviews_reviewerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_reviews
    ADD CONSTRAINT "biometric_reviews_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: biometric_reviews biometric_reviews_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_reviews
    ADD CONSTRAINT "biometric_reviews_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: biometric_sessions biometric_sessions_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_sessions
    ADD CONSTRAINT "biometric_sessions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_sessions biometric_sessions_reviewId_workerId_epoch_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_sessions
    ADD CONSTRAINT "biometric_sessions_reviewId_workerId_epoch_fkey" FOREIGN KEY ("reviewId", "workerId", epoch) REFERENCES public.biometric_reviews(id, "workerId", epoch) ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_sessions biometric_sessions_templateId_workerId_templateVersion_epo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_sessions
    ADD CONSTRAINT "biometric_sessions_templateId_workerId_templateVersion_epo_fkey" FOREIGN KEY ("templateId", "workerId", "templateVersion", epoch, "modelVersion") REFERENCES public.biometric_templates(id, "workerId", version, epoch, "modelVersion") ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_sessions biometric_sessions_workerId_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_sessions
    ADD CONSTRAINT "biometric_sessions_workerId_userId_fkey" FOREIGN KEY ("workerId", "userId") REFERENCES public.worker_profiles(id, "userId") ON UPDATE RESTRICT ON DELETE CASCADE;


--
-- Name: biometric_states biometric_states_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_states
    ADD CONSTRAINT "biometric_states_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: biometric_templates biometric_templates_reviewId_workerId_epoch_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_templates
    ADD CONSTRAINT "biometric_templates_reviewId_workerId_epoch_fkey" FOREIGN KEY ("reviewId", "workerId", epoch) REFERENCES public.biometric_reviews(id, "workerId", epoch) ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: biometric_templates biometric_templates_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.biometric_templates
    ADD CONSTRAINT "biometric_templates_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: commission_records commission_records_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.commission_records
    ADD CONSTRAINT "commission_records_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: commission_records commission_records_paymentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.commission_records
    ADD CONSTRAINT "commission_records_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES public.payments(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: customer_profiles customer_profiles_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_profiles
    ADD CONSTRAINT "customer_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: face_profiles face_profiles_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.face_profiles
    ADD CONSTRAINT "face_profiles_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: face_verifications face_verifications_faceProfileId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.face_verifications
    ADD CONSTRAINT "face_verifications_faceProfileId_fkey" FOREIGN KEY ("faceProfileId") REFERENCES public.face_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: face_verifications face_verifications_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.face_verifications
    ADD CONSTRAINT "face_verifications_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: feedbacks feedbacks_repliedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedbacks
    ADD CONSTRAINT "feedbacks_repliedById_fkey" FOREIGN KEY ("repliedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: feedbacks feedbacks_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedbacks
    ADD CONSTRAINT "feedbacks_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: order_images order_images_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_images
    ADD CONSTRAINT "order_images_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: order_status_histories order_status_histories_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_status_histories
    ADD CONSTRAINT "order_status_histories_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: order_travel_locations order_travel_locations_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_travel_locations
    ADD CONSTRAINT "order_travel_locations_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: orders orders_addressId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_addressId_fkey" FOREIGN KEY ("addressId") REFERENCES public.addresses(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: orders orders_aiSuggestedCategoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_aiSuggestedCategoryId_fkey" FOREIGN KEY ("aiSuggestedCategoryId") REFERENCES public.service_categories(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: orders orders_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public.service_categories(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_customerProfileId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES public.customer_profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: orders orders_serviceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES public.services(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: orders orders_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "orders_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: payments payments_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT "payments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reviews reviews_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT "reviews_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customer_profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: reviews reviews_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT "reviews_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reviews reviews_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT "reviews_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: service_targets service_targets_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_targets
    ADD CONSTRAINT "service_targets_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public.service_categories(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: services services_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT "services_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public.service_categories(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: services services_targetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT "services_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES public.service_targets(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: support_attachments support_attachments_messageId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_attachments
    ADD CONSTRAINT "support_attachments_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES public.support_messages(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: support_attachments support_attachments_ticketId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_attachments
    ADD CONSTRAINT "support_attachments_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES public.support_tickets(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: support_attachments support_attachments_uploadedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_attachments
    ADD CONSTRAINT "support_attachments_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: support_messages support_messages_senderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_messages
    ADD CONSTRAINT "support_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: support_messages support_messages_ticketId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_messages
    ADD CONSTRAINT "support_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES public.support_tickets(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: support_ticket_histories support_ticket_histories_actorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_histories
    ADD CONSTRAINT "support_ticket_histories_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: support_ticket_histories support_ticket_histories_ticketId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_histories
    ADD CONSTRAINT "support_ticket_histories_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES public.support_tickets(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: support_tickets support_tickets_assignedAdminId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT "support_tickets_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: support_tickets support_tickets_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT "support_tickets_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: support_tickets support_tickets_requesterId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT "support_tickets_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: symptom_services symptom_services_serviceId_targetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.symptom_services
    ADD CONSTRAINT "symptom_services_serviceId_targetId_fkey" FOREIGN KEY ("serviceId", "targetId") REFERENCES public.services(id, "targetId") ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: symptom_services symptom_services_symptomId_targetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.symptom_services
    ADD CONSTRAINT "symptom_services_symptomId_targetId_fkey" FOREIGN KEY ("symptomId", "targetId") REFERENCES public.symptoms(id, "targetId") ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: symptoms symptoms_targetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.symptoms
    ADD CONSTRAINT "symptoms_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES public.service_targets(id) ON UPDATE RESTRICT ON DELETE RESTRICT;


--
-- Name: voucher_redemptions voucher_redemptions_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_redemptions
    ADD CONSTRAINT "voucher_redemptions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id);


--
-- Name: voucher_redemptions voucher_redemptions_voucherId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_redemptions
    ADD CONSTRAINT "voucher_redemptions_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES public.vouchers(id);


--
-- Name: wallet_transactions wallet_transactions_legacyWalletId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT "wallet_transactions_legacyWalletId_fkey" FOREIGN KEY ("legacyWalletId") REFERENCES public.wallets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: wallet_transactions wallet_transactions_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT "wallet_transactions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: wallet_transactions wallet_transactions_walletId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT "wallet_transactions_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES public.worker_wallets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: wallets wallets_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT "wallets_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public.customer_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: wallets wallets_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT "wallets_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: worker_bank_account_versions worker_bank_account_versions_bankAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_account_versions
    ADD CONSTRAINT "worker_bank_account_versions_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES public.worker_bank_accounts(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_bank_account_versions worker_bank_account_versions_bankId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_account_versions
    ADD CONSTRAINT "worker_bank_account_versions_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES public.banks(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_bank_accounts worker_bank_accounts_currentVersionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_accounts
    ADD CONSTRAINT "worker_bank_accounts_currentVersionId_fkey" FOREIGN KEY ("currentVersionId") REFERENCES public.worker_bank_account_versions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_bank_accounts worker_bank_accounts_latestVersionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_accounts
    ADD CONSTRAINT "worker_bank_accounts_latestVersionId_fkey" FOREIGN KEY ("latestVersionId") REFERENCES public.worker_bank_account_versions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_bank_accounts worker_bank_accounts_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_bank_accounts
    ADD CONSTRAINT "worker_bank_accounts_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_notifications worker_notifications_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_notifications
    ADD CONSTRAINT "worker_notifications_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: worker_profiles worker_profiles_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_profiles
    ADD CONSTRAINT "worker_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: worker_service_audits worker_service_audits_actorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_service_audits
    ADD CONSTRAINT "worker_service_audits_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: worker_service_audits worker_service_audits_workerServiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_service_audits
    ADD CONSTRAINT "worker_service_audits_workerServiceId_fkey" FOREIGN KEY ("workerServiceId") REFERENCES public.worker_services(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: worker_services worker_services_reviewedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_services
    ADD CONSTRAINT "worker_services_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: worker_services worker_services_serviceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_services
    ADD CONSTRAINT "worker_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES public.services(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: worker_services worker_services_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_services
    ADD CONSTRAINT "worker_services_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: worker_wallet_requests worker_wallet_requests_bankAccountVersionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_wallet_requests
    ADD CONSTRAINT "worker_wallet_requests_bankAccountVersionId_fkey" FOREIGN KEY ("bankAccountVersionId") REFERENCES public.worker_bank_account_versions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_wallet_requests worker_wallet_requests_platformBankAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_wallet_requests
    ADD CONSTRAINT "worker_wallet_requests_platformBankAccountId_fkey" FOREIGN KEY ("platformBankAccountId") REFERENCES public.platform_bank_accounts(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_wallet_requests worker_wallet_requests_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_wallet_requests
    ADD CONSTRAINT "worker_wallet_requests_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: worker_wallets worker_wallets_workerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.worker_wallets
    ADD CONSTRAINT "worker_wallets_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES public.worker_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


SELECT pg_catalog.set_config('search_path', 'public', false);
