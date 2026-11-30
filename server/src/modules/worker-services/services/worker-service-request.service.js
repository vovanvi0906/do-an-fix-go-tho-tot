import {
  BadRequestException,
  ConflictException,
  Dependencies,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import {
  validateInput,
  isUniqueViolation,
} from '../../support/domain/validate-input';
import { RequestServicesDto } from '../dto/worker-service.dto';
import { OFFERED_SERVICE_WHERE } from '../domain/eligibility';
import { lockWorkerByUser } from '../domain/worker-identity';
import { workerServiceView } from '../domain/worker-service-presenter';
import {
  createPending,
  duplicateError,
  resubmitRejected,
} from '../domain/request-writes';
import { WORKER_SERVICE_EVENTS } from '../domain/worker-service.constants';
import { WorkerServiceNotifierService } from './worker-service-notifier.service';

// Additive registration for APPROVED partners. Never deletes or replaces existing rows and
// never touches the profile approval status. New rows are PENDING until an admin reviews them.
@Injectable()
@Dependencies(PrismaService, WorkerServiceNotifierService)
export class WorkerServiceRequestService {
  constructor(prisma, notifier) {
    this.prisma = prisma;
    this.notifier = notifier;
  }

  async request(user, body) {
    const { serviceIds } = validateInput(RequestServicesDto, body);
    let rows;
    try {
      rows = await this.prisma.$transaction((tx) =>
        this.write(tx, user.id, serviceIds),
      );
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(duplicateError(['(yêu cầu trùng lặp)']));
      throw error;
    }
    this.notifier.toAdmins({
      type: WORKER_SERVICE_EVENTS.REQUESTED,
      eventId: `req:${rows.map((r) => `${r.id}:${r.version}`).join(',')}`,
    });
    return {
      requestedCount: rows.length,
      status: 'PENDING',
      items: rows.map((r) => workerServiceView(r)),
    };
  }

  async write(tx, userId, serviceIds) {
    const worker = await lockWorkerByUser(tx, userId);
    if (worker.approvalStatus !== 'APPROVED') {
      throw new ConflictException({
        code: 'PROFILE_NOT_APPROVED',
        message:
          'Hồ sơ đối tác chưa được duyệt. Vui lòng chọn dịch vụ trong form hoàn thiện hồ sơ.',
      });
    }
    const offered = await tx.service.findMany({
      where: { id: { in: serviceIds }, ...OFFERED_SERVICE_WHERE },
      select: { id: true },
    });
    if (offered.length !== serviceIds.length) {
      throw new BadRequestException({
        code: 'SERVICE_NOT_OFFERED',
        message: 'Một hoặc nhiều dịch vụ không tồn tại hoặc đã ngừng cung cấp',
      });
    }
    const existing = await tx.workerService.findMany({
      where: { workerId: worker.id, serviceId: { in: serviceIds } },
      include: { service: { select: { name: true } } },
    });
    const blocked = existing.filter((row) => row.approvalStatus !== 'REJECTED');
    if (blocked.length)
      throw new ConflictException(
        duplicateError(blocked.map((row) => row.service.name)),
      );
    const now = new Date();
    const results = [];
    for (const row of existing)
      results.push(await resubmitRejected(tx, row, userId, now));
    const known = new Set(existing.map((row) => row.serviceId));
    for (const serviceId of serviceIds.filter((id) => !known.has(id))) {
      results.push(await createPending(tx, worker.id, serviceId, userId, now));
    }
    return results;
  }
}
