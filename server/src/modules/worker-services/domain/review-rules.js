import { ConflictException } from '@nestjs/common';
import { isServiceOffered } from './eligibility';

export const reviewError = (code, message) => ({ code, message });
export const STALE = reviewError(
  'WORKER_SERVICE_STALE',
  'Yêu cầu vừa được xử lý bởi người khác. Vui lòng tải lại.',
);

// Returns true when the row is already in `target` (idempotent replay), throws when not reviewable.
export function assertReviewable(row, target, expectedVersion) {
  if (row.approvalStatus === target) return true;
  if (row.approvalStatus !== 'PENDING') {
    throw new ConflictException(
      reviewError(
        'WORKER_SERVICE_ALREADY_REVIEWED',
        'Yêu cầu đã được xét duyệt trước đó',
      ),
    );
  }
  if (expectedVersion != null && expectedVersion !== row.version)
    throw new ConflictException(STALE);
  if (row.worker.approvalStatus !== 'APPROVED') {
    throw new ConflictException(
      reviewError(
        'PROFILE_NOT_APPROVED',
        'Dịch vụ thuộc hồ sơ đối tác chưa duyệt; hãy xét duyệt hồ sơ',
      ),
    );
  }
  if (target === 'APPROVED' && !isServiceOffered(row.service)) {
    throw new ConflictException(
      reviewError(
        'SERVICE_NOT_OFFERED',
        'Dịch vụ đã ngừng cung cấp; chỉ có thể từ chối',
      ),
    );
  }
  return false;
}

// PENDING → target with compare-and-set on version, plus one audit row, in one transaction.
export function applyReview(prisma, row, target, admin, reason) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.workerService.updateMany({
      where: { id: row.id, approvalStatus: 'PENDING', version: row.version },
      data: {
        approvalStatus: target,
        reviewedAt: new Date(),
        reviewedById: admin.id,
        rejectionReason: reason,
        ...(target === 'APPROVED' ? { isAvailable: true } : {}),
        version: { increment: 1 },
      },
    });
    if (!count) return false;
    await tx.workerServiceAudit.create({
      data: {
        workerServiceId: row.id,
        workerId: row.workerId,
        serviceId: row.serviceId,
        action: target,
        actorId: admin.id,
        note: reason,
      },
    });
    return true;
  });
}
