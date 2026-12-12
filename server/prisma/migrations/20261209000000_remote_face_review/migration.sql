-- Additive: encrypted source images, bound to the successful enrollment session.
BEGIN;
CREATE TABLE biometric_enrollment_evidence (
 "sessionId" TEXT PRIMARY KEY REFERENCES biometric_sessions(id) ON DELETE CASCADE ON UPDATE RESTRICT,
 "templateId" TEXT NOT NULL UNIQUE REFERENCES biometric_templates(id) ON DELETE CASCADE ON UPDATE RESTRICT,
 "workerId" TEXT NOT NULL, epoch INTEGER NOT NULL, "templateVersion" INTEGER NOT NULL,
 "captureDigest" TEXT NOT NULL, "documentDigest" TEXT NOT NULL, "keyId" TEXT NOT NULL,
 encrypted JSONB, "consentVersion" TEXT NOT NULL, "consentedAt" TIMESTAMP(3) NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
 CHECK ("expiresAt">"createdAt" AND "expiresAt"<="createdAt"+interval '24 hours'),
 CHECK ("captureDigest" ~ '^[a-f0-9]{64}$' AND "documentDigest" ~ '^[a-f0-9]{64}$'),
 CHECK ((encrypted IS NOT NULL AND "deletedAt" IS NULL) OR (encrypted IS NULL AND "deletedAt" IS NOT NULL))
);
CREATE INDEX biometric_enrollment_evidence_expiry_idx ON biometric_enrollment_evidence("expiresAt","deletedAt");
CREATE INDEX biometric_enrollment_evidence_worker_idx ON biometric_enrollment_evidence("workerId","deletedAt");
CREATE FUNCTION biometric_enrollment_evidence_binding() RETURNS trigger LANGUAGE plpgsql AS $$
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
CREATE TRIGGER biometric_enrollment_evidence_binding BEFORE INSERT OR UPDATE ON biometric_enrollment_evidence
 FOR EACH ROW EXECUTE FUNCTION biometric_enrollment_evidence_binding();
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

CREATE OR REPLACE FUNCTION biometric_supervised_proof() RETURNS trigger LANGUAGE plpgsql AS $$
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
COMMIT;
