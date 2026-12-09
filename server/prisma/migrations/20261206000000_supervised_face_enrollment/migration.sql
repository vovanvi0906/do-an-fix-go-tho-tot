-- No table/column rewrite. Existing unreviewed templates become pending in the
-- service; never grandfather them into trusted identity. Apply to isolated DB first.
BEGIN;
CREATE OR REPLACE FUNCTION biometric_template_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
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
       AND r."evidenceReference" LIKE 'supervised:%' AND r."evidenceDigest"=s."captureDigest"
       AND r.kind=CASE WHEN NEW.version=1 THEN 'ENROLLMENT' ELSE 'REENROLLMENT' END
       AND r."approvedAt">=NEW."createdAt" AND r."approvedAt"<=clock_timestamp()
       AND NEW."createdAt">clock_timestamp()-interval '15 minutes'
       AND s.state='SUCCEEDED' AND s."consumedAt" IS NOT NULL
       AND st.epoch=NEW.epoch AND st."lastVersion"=NEW.version
       AND st."consentVersion"=NEW."consentVersion" AND st."consentedAt" IS NOT NULL AND st."withdrawnAt" IS NULL
       AND w."approvalStatus"='APPROVED' AND u.role='WORKER' AND u.status='ACTIVE'
       AND a.role='ADMIN' AND a.status='ACTIVE'
   ) THEN RAISE EXCEPTION 'SUPERVISED_TEMPLATE_ATTACHMENT_INVALID'; END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE FUNCTION biometric_supervised_proof() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM biometric_templates t JOIN biometric_reviews r ON r.id=t."reviewId"
   WHERE t.id=NEW."templateId" AND t."workerId"=NEW."workerId" AND t.version=NEW."templateVersion"
     AND t.epoch=NEW.epoch AND t."modelVersion"=NEW."modelVersion"
     AND t."revokedAt" IS NULL AND t."deletedAt" IS NULL
     AND r."workerId"=t."workerId" AND r.epoch=t.epoch AND r."revokedAt" IS NULL
     AND r."evidenceReference" LIKE 'supervised:%'
 ) THEN RAISE EXCEPTION 'SUPERVISED_TEMPLATE_REQUIRED'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER biometric_supervised_proof BEFORE INSERT ON biometric_proofs
 FOR EACH ROW EXECUTE FUNCTION biometric_supervised_proof();
COMMIT;
