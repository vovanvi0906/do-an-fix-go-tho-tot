BEGIN;
CREATE FUNCTION worker_inbox_payment(p payments) RETURNS void LANGUAGE plpgsql AS $$
DECLARE w TEXT;
BEGIN
 IF p.status<>'PAID' THEN RETURN; END IF;
 SELECT "workerId" INTO w FROM orders WHERE id=p."orderId";
 PERFORM worker_inbox_add(w,'payment:'||p.id,'EARNING','PAYMENT_CONFIRMED','Thanh toán công việc đã được xác nhận',
 'Công việc #'||upper(right(p."orderId",6))||'. Số tiền thanh toán: '||p.amount::text||' đ. Mở công việc để xem chi tiết thanh toán.',
 'ORDER',p."orderId",coalesce(p."paidAt",clock_timestamp()::timestamp));
END $$;
CREATE FUNCTION worker_inbox_payment_capture() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN PERFORM worker_inbox_payment(NEW);
 ELSIF NEW.status IS DISTINCT FROM OLD.status THEN PERFORM worker_inbox_payment(NEW);
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER worker_inbox_payment AFTER INSERT OR UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION worker_inbox_payment_capture();
SELECT worker_inbox_payment(p) FROM payments p WHERE p.status='PAID';
COMMIT;
