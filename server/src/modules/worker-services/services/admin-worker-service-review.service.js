import {
  ConflictException,
  Dependencies,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { validateInput } from '../../support/domain/validate-input';
import {
  ApproveServiceDto,
  BulkApproveDto,
  RejectServiceDto,
} from '../dto/worker-service.dto';
import {
  SERVICE_INCLUDE,
  workerServiceView,
} from '../domain/worker-service-presenter';
import {
  STALE,
  applyReview,
  assertReviewable,
  reviewError,
} from '../domain/review-rules';
import { WORKER_SERVICE_EVENTS } from '../domain/worker-service.constants';
import { WorkerServiceNotifierService } from './worker-service-notifier.service';

// PENDING → APPROVED | REJECTED only. Never changes the partner's profile approval status.
@Injectable()
@Dependencies(PrismaService, WorkerServiceNotifierService)
export class AdminWorkerServiceReviewService {
  constructor(prisma, notifier) {
    this.prisma = prisma;
    this.notifier = notifier;
  }

  approve(admin, id, body) {
    const dto = validateInput(ApproveServiceDto, body);
    return this.decide(admin, id, 'APPROVED', null, dto.expectedVersion);
  }

  reject(admin, id, body) {
    const dto = validateInput(RejectServiceDto, body);
    return this.decide(admin, id, 'REJECTED', dto.reason, dto.expectedVersion);
  }

  // Each id is decided independently; one failure does not roll back the others.
  async bulkApprove(admin, body) {
    const { ids } = validateInput(BulkApproveDto, body);
    const results = [];
    for (const id of ids) {
      try {
        const res = await this.decide(admin, id, 'APPROVED', null);
        results.push({ id, ok: true, changed: res.changed });
      } catch (error) {
        results.push({
          id,
          ok: false,
          message: error.response?.message || error.message,
        });
      }
    }
    return {
      approved: results.filter((r) => r.ok && r.changed).length,
      results,
    };
  }

  async decide(admin, id, target, reason, expectedVersion) {
    const row = await this.prisma.workerService.findUnique({
      where: { id },
      include: {
        ...SERVICE_INCLUDE,
        worker: { select: { userId: true, approvalStatus: true } },
      },
    });
    if (!row)
      throw new NotFoundException(
        reviewError(
          'WORKER_SERVICE_NOT_FOUND',
          'Không tìm thấy yêu cầu đăng ký dịch vụ',
        ),
      );
    if (assertReviewable(row, target, expectedVersion))
      return { changed: false, item: workerServiceView(row) };
    const changed = await applyReview(this.prisma, row, target, admin, reason);
    const fresh = await this.prisma.workerService.findUnique({
      where: { id },
      include: SERVICE_INCLUDE,
    });
    if (!changed) {
      // Lost a race: same decision by another admin is a no-op, a different one is a conflict.
      if (fresh.approvalStatus === target)
        return { changed: false, item: workerServiceView(fresh) };
      throw new ConflictException(STALE);
    }
    this.notifier.toWorker(row.worker.userId, {
      type:
        target === 'APPROVED'
          ? WORKER_SERVICE_EVENTS.APPROVED
          : WORKER_SERVICE_EVENTS.REJECTED,
      eventId: `review:${id}:${fresh.version}`,
      workerServiceId: id,
      serviceName: fresh.service?.name || null,
      reason,
    });
    return { changed: true, item: workerServiceView(fresh) };
  }
}
