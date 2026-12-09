import { Injectable, Dependencies, BadRequestException, ForbiddenException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { FaceEvidenceGateway } from './face-evidence.gateway';
import { FaceCoreService } from './face-core.service';

export const SUPERVISION_WINDOW_MS = 15 * 60 * 1000;
const fail = code => { throw new BadRequestException(code); };
const kindOf = template => template.version === 1 ? 'ENROLLMENT' : 'REENROLLMENT';

// Reuses Face Core inference, encryption, epoch, session and one-use proof logic.
// The runtime DI token is FaceCoreService, bound to this supervised policy layer.
@Injectable()
@Dependencies(PrismaService, FaceEvidenceGateway)
export class SupervisedFaceCoreService extends FaceCoreService {
  async current(tx, workerId) {
    const template = await super.current(tx, workerId);
    if (!template?.reviewId) return null;
    const review = await tx.biometricReview.findUnique({ where: { id: template.reviewId } });
    return review && !review.revokedAt && review.workerId === workerId && review.epoch === template.epoch &&
      review.kind === kindOf(template) && review.evidenceReference?.startsWith('supervised:')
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
      if (!raw || trusted) return { ...status, enrollmentMethod: 'SUPERVISED_INITIAL_ENROLLMENT', trusted: !!trusted };
      return { ...status, enrollmentMethod: 'SUPERVISED_INITIAL_ENROLLMENT',
        enrollmentStatus: 'PENDING_IDENTITY_REVIEW', trusted: false,
        template: { id: raw.id, version: raw.version, modelVersion: raw.modelVersion },
        templateVersion: raw.version, canEnroll: false, canVerifyDaily: false,
        canVerifyOrder: false, canUseOrderProof: false, dailyProof: null, orderProof: null,
        reviewWindowExpiresAt: new Date(+raw.createdAt + SUPERVISION_WINDOW_MS),
        reviewWindowExpired: +raw.createdAt + SUPERVISION_WINDOW_MS <= +now,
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
      const expiresAt = new Date(+t.createdAt + SUPERVISION_WINDOW_MS);
      const state = await tx.biometricState.findUnique({ where: { workerId } });
      return { request: { id: s.id, kind: kindOf(t), templateId: t.id, templateVersion: t.version,
        createdAt: t.createdAt, expiresAt, evidenceDigest: s.captureDigest,
        canApprove: !t.reviewId && expiresAt > now && this.consentValid(state) &&
          worker.approvalStatus === 'APPROVED' && worker.user.role === 'WORKER' && worker.user.status === 'ACTIVE',
        supervisionRequired: true }, serverTime: now.toISOString() };
    });
  }

  async review(adminId, workerId, dto) {
    if (dto?.reviewedIdentity !== true || !dto.requestId || !/^[a-f0-9]{64}$/.test(dto.evidenceDigest || '') ||
        !/^[a-zA-Z0-9:_-]{1,110}$/.test(dto.evidenceReference || '') || !dto.reason?.trim()) fail('SUPERVISED_REVIEW_REQUIRED');
    return this.adminTx(adminId, workerId, async (tx, worker, now) => {
      if (worker.user.role !== 'WORKER' || worker.user.status !== 'ACTIVE' || worker.approvalStatus !== 'APPROVED')
        fail('APPROVED_ACTIVE_WORKER_REQUIRED');
      const candidate = await this.candidate(tx, worker.id);
      if (!candidate) fail('PENDING_ENROLLMENT_REQUIRED');
      const { template: t, session: s } = candidate;
      const state = await tx.biometricState.findUnique({ where: { workerId } });
      if (!this.consentValid(state) || state.epoch !== t.epoch || t.reviewId ||
          +t.createdAt + SUPERVISION_WINDOW_MS <= +now) fail('SUPERVISION_WINDOW_EXPIRED_OR_REVOKED');
      if (s.id !== dto.requestId || dto.kind !== kindOf(t) || s.captureDigest !== dto.evidenceDigest)
        fail('SUPERVISED_CAPTURE_BINDING_MISMATCH');
      const review = await tx.biometricReview.create({ data: { workerId, reviewerId: adminId, kind: kindOf(t),
        evidenceReference: `supervised:${dto.evidenceReference}`, evidenceDigest: s.captureDigest,
        reason: dto.reason.trim(), approvedAt: now, expiresAt: new Date(+now + SUPERVISION_WINDOW_MS), epoch: state.epoch } });
      // The DB permits precisely one null -> supervised review attachment. No
      // ciphertext/model/version edit or later review rebinding is permitted.
      const changed = await tx.biometricTemplate.updateMany({ where: { id: t.id, workerId, reviewId: null,
        epoch: state.epoch, revokedAt: null, deletedAt: null }, data: { reviewId: review.id } });
      if (changed.count !== 1) throw new ConflictException('ENROLLMENT_REVIEW_CONFLICT');
      await this.audit(tx, adminId, workerId, 'INITIAL_IDENTITY_APPROVED', 'SUPERVISED_CAPTURE_BOUND', t.id);
      return { id: review.id, templateId: t.id, trusted: true };
    });
  }

  async rejectReviewRequest(adminId, workerId, dto) {
    if (!dto?.requestId || !dto.reason?.trim()) fail('REJECTION_REASON_REQUIRED');
    return this.adminTx(adminId, workerId, async (tx, worker, now) => {
      const candidate = await this.candidate(tx, worker.id);
      if (!candidate || candidate.session.id !== dto.requestId) fail('PENDING_ENROLLMENT_REQUIRED');
      await this.revoke(tx, workerId, adminId, now, false);
      await this.audit(tx, adminId, workerId, 'INITIAL_IDENTITY_REJECTED', 'CANDIDATE_DELETED', candidate.template.id);
      return { rejected: true, candidateDeleted: true };
    });
  }
}
