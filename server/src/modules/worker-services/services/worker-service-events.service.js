import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { pageInfo } from '../../support/domain/paginate';
import { WorkerServiceRegistryService } from './worker-service-registry.service';

// Review outcomes for the Notifications tab, derived from the durable audit trail (same pattern as
// bank-account events). No separate notification store: read/unread needs a shared Notification module.
const EVENT_ACTIONS = ['APPROVED', 'REJECTED', 'PROFILE_APPROVED'];
const PAGE_SIZE = 10;

@Injectable()
@Dependencies(PrismaService, WorkerServiceRegistryService)
export class WorkerServiceEventsService {
  constructor(prisma, registry) {
    this.prisma = prisma;
    this.registry = registry;
  }

  async list(userId, rawPage) {
    const worker = await this.registry.worker(userId);
    const page = Math.max(1, Number.parseInt(rawPage, 10) || 1);
    const where = { workerId: worker.id, action: { in: EVENT_ACTIONS } };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.workerServiceAudit.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.workerServiceAudit.count({ where }),
    ]);
    const services = await this.prisma.service.findMany({
      where: { id: { in: [...new Set(rows.map((r) => r.serviceId))] } },
      select: { id: true, name: true },
    });
    const names = new Map(services.map((s) => [s.id, s.name]));
    return {
      items: rows.map((r) => ({
        eventId: r.id,
        type: r.action === 'REJECTED' ? 'REJECTED' : 'APPROVED',
        viaProfile: r.action === 'PROFILE_APPROVED',
        workerServiceId: r.workerServiceId,
        serviceName: names.get(r.serviceId) || null,
        reason: r.action === 'REJECTED' ? r.note : null,
        at: r.createdAt,
      })),
      ...pageInfo(page, PAGE_SIZE, total),
    };
  }
}
