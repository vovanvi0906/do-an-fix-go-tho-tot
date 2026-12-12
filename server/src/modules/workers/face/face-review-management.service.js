import {
  Dependencies,
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { FaceCoreService } from './face-core.service';

export const FACE_MANAGEMENT_STATUSES = [
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'WITHDRAWN',
  'NEEDS_ACTION',
  'NOT_ENROLLED',
];
const reviewSelect = {
  id: true,
  kind: true,
  epoch: true,
  workerId: true,
  approvedAt: true,
  revokedAt: true,
  evidenceReference: true,
  reason: true,
  reviewer: { select: { id: true, name: true, email: true } },
};
const templateSelect = {
  id: true,
  version: true,
  epoch: true,
  createdAt: true,
  revokedAt: true,
  deletedAt: true,
  review: { select: reviewSelect },
  enrollmentEvidence: { select: { expiresAt: true, deletedAt: true } },
};
// Explicit metadata projection: never fetch ciphertext, vectors, ID numbers or images for management.
const workerSelect = {
  id: true,
  fullName: true,
  createdAt: true,
  approvalStatus: true,
  user: { select: { name: true, phone: true, email: true, status: true } },
  faceState: true,
  biometricTemplates: {
    orderBy: { version: 'desc' },
    take: 1,
    select: templateSelect,
  },
};

export function summarizeFaceRecord(worker, rejection, now, consentValid) {
  const template = worker.biometricTemplates[0],
    state = worker.faceState;
  const active =
    template &&
    !template.revokedAt &&
    !template.deletedAt &&
    template.epoch === state?.epoch &&
    template.version === state?.lastVersion;
  const review = template?.review;
  const trusted =
    active &&
    review &&
    !review.revokedAt &&
    review.workerId === worker.id &&
    review.epoch === template.epoch &&
    review.kind === (template.version === 1 ? 'ENROLLMENT' : 'REENROLLMENT') &&
    /^(remote|supervised):/.test(review.evidenceReference || '');
  const evidence = template?.enrollmentEvidence;
  let status = 'NOT_ENROLLED';
  if (active) {
    if (!consentValid(state)) status = 'NEEDS_ACTION';
    else if (trusted) status = 'VERIFIED';
    else
      status =
        evidence && !evidence.deletedAt && evidence.expiresAt > now
          ? 'PENDING'
          : 'NEEDS_ACTION';
  } else if (state?.withdrawnAt) status = 'WITHDRAWN';
  else if (template && rejection?.targetId === template.id) status = 'REJECTED';
  else if (template) status = 'WITHDRAWN';
  const reviewedBy = review?.reviewer
    ? {
        name: review.reviewer.name || review.reviewer.email || 'Quản trị viên',
        id: review.reviewer.id,
      }
    : null;
  return {
    id: worker.id,
    fullName: worker.fullName || worker.user.name || 'Thợ chưa đặt tên',
    user: worker.user,
    approvalStatus: worker.approvalStatus,
    status,
    templateVersion: template?.version || null,
    submittedAt: template?.createdAt || null,
    expiresAt:
      status === 'PENDING' || status === 'NEEDS_ACTION'
        ? evidence?.expiresAt || null
        : null,
    reviewedAt: review?.approvedAt || null,
    reviewedBy,
    reason:
      status === 'REJECTED'
        ? rejection.reason === 'CANDIDATE_DELETED'
          ? null
          : rejection.reason
        : review?.reason || null,
    updatedAt:
      status === 'WITHDRAWN'
        ? state?.withdrawnAt || template?.deletedAt
        : status === 'REJECTED'
          ? rejection.createdAt
          : review?.approvedAt || template?.createdAt || worker.createdAt,
    accountEligible:
      worker.approvalStatus === 'APPROVED' && worker.user.status === 'ACTIVE',
  };
}

@Injectable()
@Dependencies(PrismaService, FaceCoreService)
export class FaceReviewManagementService {
  constructor(prisma, core) {
    this.prisma = prisma;
    this.core = core;
  }
  async authorize(tx, adminId) {
    const admin = await tx.user.findUnique({
      where: { id: adminId },
      select: { role: true, status: true },
    });
    if (admin?.role !== 'ADMIN' || admin.status !== 'ACTIVE')
      throw new ForbiddenException('ACTIVE_ADMIN_REQUIRED');
  }
  async list(
    adminId,
    { status = 'ALL', search = '', page = 1, limit = 10 } = {},
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        await this.authorize(tx, adminId);
        const now = await this.core.now(tx);
        const workers = await tx.workerProfile.findMany({
          where: { user: { role: 'WORKER' } },
          select: workerSelect,
        });
        const latestTemplates = workers.flatMap((worker) =>
          worker.biometricTemplates.map((template) => template.id),
        );
        const rejections = await tx.biometricAudit.findMany({
          where: {
            action: 'INITIAL_IDENTITY_REJECTED',
            targetId: { in: latestTemplates },
          },
          orderBy: { createdAt: 'desc' },
          select: { targetId: true, createdAt: true, reason: true },
        });
        const rejected = new Map(rejections.map((row) => [row.targetId, row]));
        const rows = workers.map((worker) =>
          summarizeFaceRecord(
            worker,
            rejected.get(worker.biometricTemplates[0]?.id),
            now,
            (state) => this.core.consentValid(state),
          ),
        );
        const stats = Object.fromEntries(
          FACE_MANAGEMENT_STATUSES.map((key) => [key, 0]),
        );
        rows.forEach((row) => stats[row.status]++);
        stats.ALL = rows.length;
        const needle = search.trim().toLocaleLowerCase('vi-VN');
        const filtered = rows.filter(
          (row) =>
            (status === 'ALL' || row.status === status) &&
            (!needle ||
              [row.fullName, row.user.phone, row.user.email].some((value) =>
                value?.toLocaleLowerCase('vi-VN').includes(needle),
              )),
        );
        filtered.sort((a, b) => {
          if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
          if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;
          if (a.status === 'PENDING')
            return +new Date(a.expiresAt) - +new Date(b.expiresAt);
          return (
            +new Date(b.updatedAt) - +new Date(a.updatedAt) ||
            a.id.localeCompare(b.id)
          );
        });
        const totalPages = Math.max(1, Math.ceil(filtered.length / limit)),
          currentPage = Math.min(page, totalPages);
        return {
          data: filtered.slice((currentPage - 1) * limit, currentPage * limit),
          stats,
          pagination: {
            page: currentPage,
            limit,
            total: filtered.length,
            totalPages,
          },
          serverTime: now.toISOString(),
        };
      },
      { isolationLevel: 'RepeatableRead', timeout: 15000 },
    );
  }
  async detail(adminId, workerId) {
    return this.prisma.$transaction(
      async (tx) => {
        await this.authorize(tx, adminId);
        const worker = await tx.workerProfile.findUnique({
          where: { id: workerId },
          select: {
            ...workerSelect,
            biometricTemplates: {
              orderBy: { version: 'desc' },
              take: 50,
              select: templateSelect,
            },
          },
        });
        if (!worker) throw new NotFoundException('WORKER_NOT_FOUND');
        const audits = await tx.biometricAudit.findMany({
          where: {
            workerId,
            action: {
              in: [
                'ENROLLED',
                'INITIAL_IDENTITY_APPROVED',
                'INITIAL_IDENTITY_REJECTED',
                'WITHDRAW_AND_DELETE',
              ],
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 100,
          select: {
            id: true,
            actorId: true,
            action: true,
            createdAt: true,
            reason: true,
            targetId: true,
          },
        });
        const actors = await tx.user.findMany({
          where: {
            id: { in: [...new Set(audits.map((audit) => audit.actorId))] },
          },
          select: { id: true, name: true, email: true },
        });
        const now = await this.core.now(tx),
          names = new Map(
            actors.map((actor) => [
              actor.id,
              actor.name || actor.email || 'Người dùng',
            ]),
          );
        const reviews = new Map(
          worker.biometricTemplates.map((template) => [
            template.id,
            template.review,
          ]),
        );
        return {
          worker: summarizeFaceRecord(
            worker,
            audits.find(
              (audit) => audit.action === 'INITIAL_IDENTITY_REJECTED',
            ),
            now,
            (state) => this.core.consentValid(state),
          ),
          history: audits.map((audit) => ({
            id: audit.id,
            action: audit.action,
            at: audit.createdAt,
            actor: names.get(audit.actorId) || 'Tài khoản không còn tồn tại',
            reason:
              audit.action === 'INITIAL_IDENTITY_APPROVED'
                ? reviews.get(audit.targetId)?.reason || null
                : audit.action === 'INITIAL_IDENTITY_REJECTED' &&
                    audit.reason !== 'CANDIDATE_DELETED'
                  ? audit.reason
                  : null,
          })),
          versions: worker.biometricTemplates.map((template) => ({
            version: template.version,
            createdAt: template.createdAt,
            reviewedAt: template.review?.approvedAt || null,
            deletedAt: template.deletedAt,
            revokedAt: template.revokedAt,
          })),
          serverTime: now.toISOString(),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
