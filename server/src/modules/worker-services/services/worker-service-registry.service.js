import { Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { OFFERED_SERVICE_WHERE } from '../domain/eligibility';
import {
  SERVICE_INCLUDE,
  displayStatus,
  summarize,
  workerServiceView,
} from '../domain/worker-service-presenter';

// Read side for the worker: "my services" and the registrable catalog with my status per service.
@Injectable()
@Dependencies(PrismaService)
export class WorkerServiceRegistryService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async worker(userId) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { userId },
      select: { id: true, approvalStatus: true, isOnline: true },
    });
    if (!worker)
      throw new NotFoundException({
        code: 'WORKER_PROFILE_NOT_FOUND',
        message: 'Không tìm thấy hồ sơ thợ',
      });
    return worker;
  }

  async listMine(userId) {
    const worker = await this.worker(userId);
    const rows = await this.prisma.workerService.findMany({
      where: { workerId: worker.id },
      include: SERVICE_INCLUDE,
      orderBy: [{ requestedAt: 'desc' }, { id: 'asc' }],
    });
    const approved = worker.approvalStatus === 'APPROVED';
    const data = rows.map((row) => workerServiceView(row, approved));
    return {
      profileApprovalStatus: worker.approvalStatus,
      canRequest: approved,
      isOnline: worker.isOnline,
      summary: summarize(data),
      data,
    };
  }

  // Only services the platform currently offers; each carries my registration status (or null).
  async catalog(userId) {
    const worker = await this.worker(userId);
    const [services, mine] = await Promise.all([
      this.prisma.service.findMany({
        where: OFFERED_SERVICE_WHERE,
        include: { category: true, target: true },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.workerService.findMany({
        where: { workerId: worker.id },
        include: SERVICE_INCLUDE,
      }),
    ]);
    const byService = new Map(mine.map((row) => [row.serviceId, row]));
    return {
      canRequest: worker.approvalStatus === 'APPROVED',
      data: services.map((s) => {
        const row = byService.get(s.id);
        return {
          id: s.id,
          name: s.name,
          basePrice: s.basePrice == null ? null : Number(s.basePrice),
          maxPrice: s.maxPrice == null ? null : Number(s.maxPrice),
          unit: s.unit || null,
          category: { id: s.category.id, name: s.category.name },
          target: s.target ? { id: s.target.id, name: s.target.name } : null,
          registration: row
            ? {
                id: row.id,
                status: displayStatus(row),
                rejectionReason: row.rejectionReason,
              }
            : null,
          // Only never-registered or REJECTED services can be (re)requested.
          selectable: !row || row.approvalStatus === 'REJECTED',
        };
      }),
    };
  }
}
