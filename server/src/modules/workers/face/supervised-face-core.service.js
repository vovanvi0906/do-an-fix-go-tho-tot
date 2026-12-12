import { Injectable, Dependencies, BadRequestException, ForbiddenException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { FaceEvidenceGateway } from './face-evidence.gateway';
import { FaceCoreService } from './face-core.service';
import { Prisma } from '@prisma/client';
import { FaceReviewGateway } from './face-review.gateway';
import { faceCoreConfig } from './face-core.config';
import { REMOTE_REVIEW_MS, EVIDENCE_CONSENT_VERSION, imageDigest, validateReviewImage, sealEnrollmentImages, openEnrollmentImages } from './enrollment-evidence-crypto';

export const SUPERVISION_WINDOW_MS = 15 * 60 * 1000;
const fail = code => { throw new BadRequestException(code); };
const kindOf = template => template.version === 1 ? 'ENROLLMENT' : 'REENROLLMENT';

// Reuses Face Core inference, encryption, epoch, session and one-use proof logic.
// The runtime DI token is FaceCoreService, bound to this supervised policy layer.
@Injectable()
@Dependencies(PrismaService, FaceEvidenceGateway, FaceReviewGateway)
export class SupervisedFaceCoreService extends FaceCoreService {
  constructor(prisma, gateway, events = null, options = faceCoreConfig()) {
    super(prisma, gateway, options); this.events = events;
  }
  notifyReview(workerId, action) {
    try { this.events?.changed(workerId, action); }
    catch { console.error('Face review update notification failed; clients will resync.'); }
  }
  async announceForUser(userId, action) {
    if (!this.events) return;
    try {
      const worker = await this.prisma.workerProfile.findUnique({ where: { userId }, select: { id: true } });
      if (worker) this.notifyReview(worker.id, action);
    } catch { console.error('Face review update notification failed; clients will resync.'); }
  }
  async withdraw(userId) {
    const result = await super.withdraw(userId);
    await this.announceForUser(userId, 'WITHDRAWN');
    return result;
  }
  onModuleInit() {
    const purge = () => this.purgeExpiredEvidence().catch(() => console.error('Face review evidence cleanup failed; retrying in one minute.'));
    void purge(); this.evidenceCleanup = setInterval(purge, 60000); this.evidenceCleanup.unref();
  }
  onModuleDestroy() { clearInterval(this.evidenceCleanup); }
  async purgeExpiredEvidence() {
    const now = await this.now(this.prisma);
    const expired = await this.prisma.biometricEnrollmentEvidence.findMany({
      where: { deletedAt: null, expiresAt: { lte: now } }, select: { workerId: true }, distinct: ['workerId'],
    });
    const result = await this.prisma.biometricEnrollmentEvidence.updateMany({
      where: { deletedAt: null, expiresAt: { lte: now } }, data: { encrypted: Prisma.DbNull, deletedAt: now },
    });
    if (result.count) expired.forEach(({ workerId }) => this.notifyReview(workerId, 'EXPIRED'));
    return result;
  }
  async validateEnrollmentCapture(tx, session, capture) {
    if (session.purpose !== 'ENROLLMENT') {
      if (capture.identityDocument || capture.evidenceConsent) fail('ENROLLMENT_EVIDENCE_NOT_ALLOWED');
      return;
    }
    if (capture.evidenceConsent !== true) fail('REMOTE_EVIDENCE_CONSENT_REQUIRED');
    try { validateReviewImage(capture.photo); validateReviewImage(capture.identityDocument); }
    catch (_) { fail('IDENTITY_DOCUMENT_AND_SELFIE_REQUIRED'); }
    if (session.state === 'SUCCEEDED') {
      const stored = await tx.biometricEnrollmentEvidence.findUnique({ where: { sessionId: session.id } });
      if (!stored || stored.documentDigest !== imageDigest(capture.identityDocument)) throw new ConflictException('REPLAY_PAYLOAD_CHANGED');
    }
  }
  async persistEnrollmentEvidence(tx, worker, session, template, capture, now) {
    const record = { workerId: worker.id, sessionId: session.id, templateId: template.id,
      epoch: session.epoch, templateVersion: template.version, captureDigest: session.captureDigest,
      documentDigest: imageDigest(capture.identityDocument), keyId: this.options.currentKeyId,
      consentVersion: EVIDENCE_CONSENT_VERSION, consentedAt: now, createdAt: now, expiresAt: new Date(+now + REMOTE_REVIEW_MS) };
    if (record.captureDigest !== imageDigest(capture.photo)) fail('REVIEW_CAPTURE_BINDING_MISMATCH');
    await tx.biometricEnrollmentEvidence.create({ data: { ...record,
      encrypted: sealEnrollmentImages({ selfie: capture.photo, identityDocument: capture.identityDocument }, record, this.options.keys[record.keyId]) } });
  }
  async revoke(tx, workerId, actorId, now, withdraw) {
    await super.revoke(tx, workerId, actorId, now, withdraw);
    await tx.biometricEnrollmentEvidence.updateMany({ where: { workerId, deletedAt: null }, data: { encrypted: Prisma.DbNull, deletedAt: now } });
  }
  async current(tx, workerId) {
    const template = await super.current(tx, workerId);
    if (!template?.reviewId) return null;
    const review = await tx.biometricReview.findUnique({ where: { id: template.reviewId } });
    return review && !review.revokedAt && review.workerId === workerId && review.epoch === template.epoch &&
      review.kind === kindOf(template) && /^(supervised|remote):/.test(review.evidenceReference || '')
      ? template : null;
  }

  async status(userId, orderId) {
    const status = await super.status(userId, orderId);
    return this.workerTx(userId, async (tx, worker, now) => {
      const raw = await super.current(tx, worker.id);
      const trusted = raw && await this.current(tx, worker.id);
      if (!this.options.experimentalPad) {
        for (const field of ['dailyProof', 'orderProof']) {
          if (!status[field]?.id) continue;
          const proof = await tx.biometricProof.findUnique({ where: { id: status[field].id } });
          if (proof?.policyVersion?.startsWith('pad-threshold-experimental:')) {
            status[field] = null;
            if (field === 'orderProof') status.canUseOrderProof = false;
          }
        }
      }
      if (!raw || trusted) return { ...status, enrollmentMethod: 'REMOTE_IDENTITY_REVIEW', evidenceConsentVersion: EVIDENCE_CONSENT_VERSION, trusted: !!trusted };
      const media = await tx.biometricEnrollmentEvidence.findUnique({ where: { templateId: raw.id } });
      const deadline = media?.expiresAt || new Date(+raw.createdAt + SUPERVISION_WINDOW_MS);
      return { ...status, enrollmentMethod: 'REMOTE_IDENTITY_REVIEW', evidenceConsentVersion: EVIDENCE_CONSENT_VERSION,
        enrollmentStatus: 'PENDING_IDENTITY_REVIEW', trusted: false,
        template: { id: raw.id, version: raw.version, modelVersion: raw.modelVersion },
        templateVersion: raw.version, canEnroll: false, canVerifyDaily: false,
        canVerifyOrder: false, canUseOrderProof: false, dailyProof: null, orderProof: null,
        reviewWindowExpiresAt: deadline,
        reviewWindowExpired: deadline <= now, reviewEvidenceMissing: !media || !!media.deletedAt,
        blockers: [...new Set([...status.blockers, 'INITIAL_IDENTITY_REVIEW_REQUIRED'])] };
    });
  }

  async createSession(userId, input) {
    if (input?.purpose === 'ENROLLMENT') {
      await this.workerTx(userId, async (tx, worker) => {
        if (await super.current(tx, worker.id)) throw new ConflictException('TEMPLATE_ALREADY_ENROLLED');
      });
    }
    return super.createSession(userId, input);
  }

  async finish(...args) {
    const result = await super.finish(...args);
    if (result.enrolled) await this.announceForUser(args[0], 'SUBMITTED');
    return result.enrolled ? { ...result, trusted: false, pendingIdentityReview: true } : result;
  }

  async completed(tx, session) {
    if (session.purpose !== 'ENROLLMENT') return super.completed(tx, session);
    const raw = await super.current(tx, session.workerId);
    if (!raw || raw.version !== session.templateVersion || raw.modelVersion !== session.modelVersion || raw.epoch !== session.epoch)
      fail('TRUSTED_TEMPLATE_REQUIRED');
    const trusted = !!await this.current(tx, session.workerId);
    return { enrolled: true, verified: false, trusted, pendingIdentityReview: !trusted,
      template: { id: raw.id, version: raw.version, modelVersion: raw.modelVersion } };
  }

  async requireOrderProof(tx, workerId, orderId) {
    const result = await super.requireOrderProof(tx, workerId, orderId);
    if (!this.options.experimentalPad && result.proof.policyVersion?.startsWith('pad-threshold-experimental:'))
      fail('PROOF_POLICY_NOT_APPROVED');
    return result;
  }

  async adminTx(adminId, workerId, fn) {
    this.policy();
    return this.prisma.$transaction(async tx => {
      const admin = await tx.user.findUnique({ where: { id: adminId } });
      if (admin?.role !== 'ADMIN' || admin.status !== 'ACTIVE') throw new ForbiddenException('ACTIVE_ADMIN_REQUIRED');
      await tx.$queryRaw`SELECT id FROM worker_profiles WHERE id = ${workerId} FOR UPDATE`;
      const worker = await tx.workerProfile.findUnique({ where: { id: workerId }, include: { user: true } });
      if (!worker) throw new NotFoundException('WORKER_NOT_FOUND');
      return fn(tx, worker, await this.now(tx));
    }, { maxWait: 10000, timeout: 10000 });
  }

  async candidate(tx, workerId) {
    const template = await super.current(tx, workerId);
    if (!template || await this.current(tx, workerId)) return null;
    const session = await tx.biometricSession.findFirst({ where: { workerId, purpose: 'ENROLLMENT',
      state: 'SUCCEEDED', epoch: template.epoch, templateVersion: template.version, modelVersion: template.modelVersion },
      orderBy: { createdAt: 'desc' } });
    return session && /^[a-f0-9]{64}$/.test(session.captureDigest || '') ? { template, session } : null;
  }

  async adminReviewRequest(adminId, workerId) {
    return this.adminTx(adminId, workerId, async (tx, worker, now) => {
      const candidate = await this.candidate(tx, worker.id);
      if (!candidate) return { request: null };
      const { template: t, session: s } = candidate;
      const media = await tx.biometricEnrollmentEvidence.findUnique({ where: { sessionId: s.id } });
      const expiresAt = media?.expiresAt || new Date(+t.createdAt + SUPERVISION_WINDOW_MS);
      const state = await tx.biometricState.findUnique({ where: { workerId } });
      return { request: { id: s.id, kind: kindOf(t), templateId: t.id, templateVersion: t.version,
        createdAt: t.createdAt, expiresAt, evidenceDigest: s.captureDigest,
        canApprove: !!media?.encrypted && !media.deletedAt && !t.reviewId && expiresAt > now && this.consentValid(state) &&
          worker.approvalStatus === 'APPROVED' && worker.user.role === 'WORKER' && worker.user.status === 'ACTIVE',
        reviewMethod: 'REMOTE_IMAGES', evidenceAvailable: !!media?.encrypted && !media.deletedAt && expiresAt > now,
        supervisionRequired: false }, serverTime: now.toISOString() };
    });
  }

  async review(adminId, workerId, dto) {
    if (dto?.reviewedIdentity !== true || dto.reviewedImages !== true || !dto.requestId || !/^[a-f0-9]{64}$/.test(dto.evidenceDigest || '') ||
        !dto.reason?.trim()) fail('REMOTE_REVIEW_REQUIRED');
    const result = await this.adminTx(adminId, workerId, async (tx, worker, now) => {
      if (worker.user.role !== 'WORKER' || worker.user.status !== 'ACTIVE' || worker.approvalStatus !== 'APPROVED')
        fail('APPROVED_ACTIVE_WORKER_REQUIRED');
      const candidate = await this.candidate(tx, worker.id);
      if (!candidate) fail('PENDING_ENROLLMENT_REQUIRED');
      const { template: t, session: s } = candidate;
      const media = await tx.biometricEnrollmentEvidence.findUnique({ where: { sessionId: s.id } });
      if (!media?.encrypted || media.deletedAt || media.expiresAt <= now || media.templateId !== t.id ||
          media.workerId !== workerId || media.epoch !== t.epoch || media.captureDigest !== s.captureDigest) fail('REMOTE_REVIEW_EVIDENCE_REQUIRED');
      if (!await tx.biometricAudit.findFirst({ where: { actorId: adminId, workerId, action: 'IDENTITY_EVIDENCE_VIEWED', targetId: s.id } })) fail('REVIEW_IMAGES_NOT_VIEWED');
      const state = await tx.biometricState.findUnique({ where: { workerId } });
      if (!this.consentValid(state) || state.epoch !== t.epoch || t.reviewId ||
          media.expiresAt <= now) fail('REVIEW_WINDOW_EXPIRED_OR_REVOKED');
      if (s.id !== dto.requestId || dto.kind !== kindOf(t) || s.captureDigest !== dto.evidenceDigest)
        fail('SUPERVISED_CAPTURE_BINDING_MISMATCH');
      const review = await tx.biometricReview.create({ data: { workerId, reviewerId: adminId, kind: kindOf(t),
        evidenceReference: `remote:${s.id}`, evidenceDigest: s.captureDigest,
        reason: dto.reason.trim(), approvedAt: now, expiresAt: media.expiresAt, epoch: state.epoch } });
      // The DB permits precisely one null -> supervised review attachment. No
      // ciphertext/model/version edit or later review rebinding is permitted.
      const changed = await tx.biometricTemplate.updateMany({ where: { id: t.id, workerId, reviewId: null,
        epoch: state.epoch, revokedAt: null, deletedAt: null }, data: { reviewId: review.id } });
      if (changed.count !== 1) throw new ConflictException('ENROLLMENT_REVIEW_CONFLICT');
      await this.audit(tx, adminId, workerId, 'INITIAL_IDENTITY_APPROVED', 'REMOTE_IMAGES_CAPTURE_BOUND', t.id);
      await tx.biometricEnrollmentEvidence.update({ where: { sessionId: s.id }, data: { encrypted: Prisma.DbNull, deletedAt: now } });
      return { id: review.id, templateId: t.id, trusted: true };
    });
    this.notifyReview(workerId, 'APPROVED');
    return result;
  }

  async adminReviewImages(adminId, workerId, requestId) {
    return this.adminTx(adminId, workerId, async (tx, worker, now) => {
      if (worker.approvalStatus !== 'APPROVED' || worker.user.role !== 'WORKER' || worker.user.status !== 'ACTIVE') fail('APPROVED_ACTIVE_WORKER_REQUIRED');
      const candidate = await this.candidate(tx, workerId);
      if (!candidate || candidate.session.id !== requestId) fail('PENDING_ENROLLMENT_REQUIRED');
      const record = await tx.biometricEnrollmentEvidence.findUnique({ where: { sessionId: requestId } });
      const state = await tx.biometricState.findUnique({ where: { workerId } });
      if (!this.consentValid(state) || !record?.encrypted || record.deletedAt || record.expiresAt <= now ||
          record.workerId !== workerId || record.templateId !== candidate.template.id || record.epoch !== state.epoch ||
          record.captureDigest !== candidate.session.captureDigest) fail('REMOTE_REVIEW_EVIDENCE_UNAVAILABLE');
      let images;
      try { images = openEnrollmentImages(record, this.options.keys[record.keyId]); }
      catch (_) { fail('REMOTE_REVIEW_EVIDENCE_UNAVAILABLE'); }
      await this.audit(tx, adminId, workerId, 'IDENTITY_EVIDENCE_VIEWED', 'REMOTE_REVIEW', requestId);
      return { requestId, ...images, expiresAt: record.expiresAt };
    });
  }

  async rejectReviewRequest(adminId, workerId, dto) {
    if (!dto?.requestId || !dto.reason?.trim()) fail('REJECTION_REASON_REQUIRED');
    const result = await this.adminTx(adminId, workerId, async (tx, worker, now) => {
      const candidate = await this.candidate(tx, worker.id);
      if (!candidate || candidate.session.id !== dto.requestId) fail('PENDING_ENROLLMENT_REQUIRED');
      await this.revoke(tx, workerId, adminId, now, false);
      await this.audit(tx, adminId, workerId, 'INITIAL_IDENTITY_REJECTED', dto.reason.trim(), candidate.template.id);
      return { rejected: true, candidateDeleted: true };
    });
    this.notifyReview(workerId, 'REJECTED');
    return result;
  }
}
