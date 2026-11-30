import { ConflictException } from '@nestjs/common';
import { SERVICE_INCLUDE } from './worker-service-presenter';

export const duplicateError = (names) => ({
  code: 'WORKER_SERVICE_DUPLICATE',
  message: `Dịch vụ đã được đăng ký hoặc đang chờ duyệt: ${names.join(', ')}`,
});

export async function createPending(tx, workerId, serviceId, actorId, now) {
  const created = await tx.workerService.create({
    data: {
      workerId,
      serviceId,
      approvalStatus: 'PENDING',
      isAvailable: true,
      requestedAt: now,
    },
    include: SERVICE_INCLUDE,
  });
  await tx.workerServiceAudit.create({
    data: {
      workerServiceId: created.id,
      workerId,
      serviceId,
      action: 'REQUESTED',
      actorId,
    },
  });
  return created;
}

// REJECTED → PENDING again (compare-and-set); the previous reason stays in the audit trail.
export async function resubmitRejected(tx, row, actorId, now) {
  const { count } = await tx.workerService.updateMany({
    where: { id: row.id, approvalStatus: 'REJECTED', version: row.version },
    data: {
      approvalStatus: 'PENDING',
      rejectionReason: null,
      reviewedAt: null,
      reviewedById: null,
      requestedAt: now,
      isAvailable: true,
      version: { increment: 1 },
    },
  });
  if (!count) throw new ConflictException(duplicateError([row.service.name]));
  await tx.workerServiceAudit.create({
    data: {
      workerServiceId: row.id,
      workerId: row.workerId,
      serviceId: row.serviceId,
      action: 'RESUBMITTED',
      actorId,
    },
  });
  return tx.workerService.findUnique({
    where: { id: row.id },
    include: SERVICE_INCLUDE,
  });
}
