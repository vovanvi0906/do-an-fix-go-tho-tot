import { Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { validateInput } from '../../support/domain/validate-input';
import { pageInfo, paginate } from '../../support/domain/paginate';
import { AdminListServiceRequestsDto } from '../dto/worker-service.dto';
import { APPROVAL_STATUSES } from '../domain/worker-service.constants';
import {
  SERVICE_INCLUDE,
  summarize,
  workerServiceView,
} from '../domain/worker-service-presenter';
import {
  WORKER_SELECT,
  baseWhere,
  requestView,
} from '../domain/admin-request-filter';

@Injectable()
@Dependencies(PrismaService)
export class AdminWorkerServiceQueryService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async list(query) {
    const dto = validateInput(AdminListServiceRequestsDto, query);
    const { page, limit, skip } = paginate(dto);
    const base = baseWhere(dto);
    const status = dto.status || 'PENDING';
    const where = status === 'ALL' ? base : { ...base, approvalStatus: status };
    const [rows, total, grouped] = await this.prisma.$transaction([
      this.prisma.workerService.findMany({
        where,
        include: { ...SERVICE_INCLUDE, worker: WORKER_SELECT },
        orderBy: [
          { requestedAt: status === 'PENDING' ? 'asc' : 'desc' },
          { id: 'asc' },
        ],
        skip,
        take: limit,
      }),
      this.prisma.workerService.count({ where }),
      this.prisma.workerService.groupBy({
        by: ['approvalStatus'],
        where: base,
        _count: { _all: true },
        orderBy: { approvalStatus: 'asc' },
      }),
    ]);
    const stats = Object.fromEntries(APPROVAL_STATUSES.map((s) => [s, 0]));
    grouped.forEach((g) => {
      stats[g.approvalStatus] = g._count._all;
    });
    return {
      data: rows.map(requestView),
      pagination: pageInfo(page, limit, total),
      stats,
    };
  }

  // Partner context for a decision: profile, every registered service and the review trail.
  async workerDetail(workerId) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      select: {
        ...WORKER_SELECT.select,
        experienceYears: true,
        ratingAvg: true,
        totalReviews: true,
        isOnline: true,
      },
    });
    if (!worker)
      throw new NotFoundException({
        code: 'WORKER_PROFILE_NOT_FOUND',
        message: 'Không tìm thấy hồ sơ thợ',
      });
    const [rows, audits] = await Promise.all([
      this.prisma.workerService.findMany({
        where: { workerId },
        include: SERVICE_INCLUDE,
        orderBy: { requestedAt: 'desc' },
      }),
      this.prisma.workerServiceAudit.findMany({
        where: { workerId },
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: { actor: { select: { id: true, name: true, role: true } } },
      }),
    ]);
    const services = rows.map((r) =>
      workerServiceView(r, worker.approvalStatus === 'APPROVED'),
    );
    const names = new Map(rows.map((r) => [r.serviceId, r.service?.name]));
    return {
      worker,
      summary: summarize(services),
      services,
      history: audits.map((a) => ({
        id: a.id,
        action: a.action,
        note: a.note,
        createdAt: a.createdAt,
        serviceName: names.get(a.serviceId) || null,
        actor: a.actor,
      })),
    };
  }
}
