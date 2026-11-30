import {
  ConflictException,
  Dependencies,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { validateInput } from '../../support/domain/validate-input';
import { AvailabilityDto } from '../dto/worker-service.dto';
import {
  eligibleWorkerServiceWhere,
  isServiceOffered,
} from '../domain/eligibility';
import { lockWorkerByUser } from '../domain/worker-identity';
import {
  SERVICE_INCLUDE,
  workerServiceView,
} from '../domain/worker-service-presenter';
import { WORKER_SERVICE_EVENTS } from '../domain/worker-service.constants';
import { WorkerServiceNotifierService } from './worker-service-notifier.service';

const NOT_FOUND = {
  code: 'WORKER_SERVICE_NOT_FOUND',
  message: 'Không tìm thấy dịch vụ đã đăng ký',
};

// Pause/resume receiving NEW jobs of one approved service. Accepted jobs, history and payments
// are untouched; the review result is preserved. Online/offline state is never changed here.
@Injectable()
@Dependencies(PrismaService, WorkerServiceNotifierService)
export class WorkerServiceAvailabilityService {
  constructor(prisma, notifier) {
    this.prisma = prisma;
    this.notifier = notifier;
  }

  async set(user, id, body) {
    const { isAvailable } = validateInput(AvailabilityDto, body);
    const result = await this.prisma.$transaction(async (tx) => {
      const worker = await lockWorkerByUser(tx, user.id);
      const row = await tx.workerService.findFirst({
        where: { id, workerId: worker.id },
        include: SERVICE_INCLUDE,
      });
      if (!row) throw new NotFoundException(NOT_FOUND);
      if (row.approvalStatus !== 'APPROVED') {
        throw new ConflictException({
          code: 'WORKER_SERVICE_NOT_APPROVED',
          message:
            'Chỉ dịch vụ đã được duyệt mới có thể ngừng hoặc kích hoạt lại',
        });
      }
      if (row.isAvailable === isAvailable)
        return { worker, row, changed: false };
      if (
        isAvailable &&
        (worker.approvalStatus !== 'APPROVED' || !isServiceOffered(row.service))
      ) {
        throw new ConflictException({
          code: 'WORKER_SERVICE_NOT_REACTIVATABLE',
          message:
            'Dịch vụ không còn được cung cấp hoặc hồ sơ chưa đủ điều kiện để kích hoạt lại',
        });
      }
      await tx.workerService.update({
        where: { id },
        data: { isAvailable, version: { increment: 1 } },
      });
      await tx.workerServiceAudit.create({
        data: {
          workerServiceId: id,
          workerId: worker.id,
          serviceId: row.serviceId,
          action: isAvailable ? 'REACTIVATED' : 'DEACTIVATED',
          actorId: user.id,
        },
      });
      const fresh = await tx.workerService.findUnique({
        where: { id },
        include: SERVICE_INCLUDE,
      });
      return { worker, row: fresh, changed: true };
    });
    const activeCount = await this.prisma.workerService.count({
      where: eligibleWorkerServiceWhere(result.worker.id),
    });
    if (result.changed) {
      this.notifier.toWorker(user.id, {
        type: WORKER_SERVICE_EVENTS.AVAILABILITY_CHANGED,
        eventId: `avail:${id}:${result.row.version}`,
        workerServiceId: id,
      });
    }
    return {
      changed: result.changed,
      item: workerServiceView(
        result.row,
        result.worker.approvalStatus === 'APPROVED',
      ),
      activeCount,
      warning:
        activeCount === 0 && result.worker.isOnline
          ? 'Bạn đang bật nhận việc nhưng không còn dịch vụ nào đang hoạt động nên sẽ không nhận được đơn mới.'
          : null,
    };
  }
}
