import {
  Dependencies,
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
const publicFields = {
  id: true,
  category: true,
  type: true,
  title: true,
  body: true,
  target: true,
  targetId: true,
  createdAt: true,
  readAt: true,
};
@Injectable()
@Dependencies(PrismaService, RedisService)
export class WorkerNotificationsService {
  constructor(prisma, redis = null) {
    this.prisma = prisma;
    this.redis = redis;
  }
  announce(workerId) {
    try {
      void this.redis
        ?.getClient()
        .publish('worker:notifications:changed', JSON.stringify({ workerId }))
        .catch(() => {});
    } catch {
      /* Reconcile on next connection/focus. */
    }
  }
  async worker(tx, userId) {
    const user = await tx.user.findUnique({
      where: { id: userId },
      include: { workerProfile: true },
    });
    if (
      user?.role !== 'WORKER' ||
      user.status !== 'ACTIVE' ||
      !user.workerProfile
    )
      throw new ForbiddenException('ACTIVE_WORKER_REQUIRED');
    return user.workerProfile;
  }
  async list(
    userId,
    { category = 'ALL', unreadOnly = 'false', page = 1, limit = 20 } = {},
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const worker = await this.worker(tx, userId);
        const where = {
          workerId: worker.id,
          ...(category !== 'ALL' ? { category } : {}),
          ...(unreadOnly === 'true' ? { readAt: null } : {}),
        };
        const [total, unreadCount] = await Promise.all([
          tx.workerNotification.count({ where }),
          tx.workerNotification.count({
            where: { workerId: worker.id, readAt: null },
          }),
        ]);
        const totalPages = Math.max(1, Math.ceil(total / limit)),
          currentPage = Math.min(page, totalPages);
        const items = await tx.workerNotification.findMany({
          where,
          select: publicFields,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (currentPage - 1) * limit,
          take: limit,
        });
        return {
          items,
          unreadCount,
          pagination: { page: currentPage, limit, total, totalPages },
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async unread(userId) {
    const worker = await this.worker(this.prisma, userId);
    return {
      unreadCount: await this.prisma.workerNotification.count({
        where: { workerId: worker.id, readAt: null },
      }),
    };
  }
  async read(userId, id) {
    const result = await this.prisma.$transaction(async (tx) => {
      const worker = await this.worker(tx, userId);
      const notification = await tx.workerNotification.findFirst({
        where: { id, workerId: worker.id },
        select: publicFields,
      });
      if (!notification) throw new NotFoundException('NOTIFICATION_NOT_FOUND');
      if (!notification.readAt)
        await tx.workerNotification.updateMany({
          where: { id, workerId: worker.id, readAt: null },
          data: { readAt: new Date() },
        });
      return {
        notification: await tx.workerNotification.findUnique({
          where: { id },
          select: publicFields,
        }),
        workerId: worker.id,
      };
    });
    this.announce(result.workerId);
    return result.notification;
  }
  async readAll(userId) {
    const result = await this.prisma.$transaction(async (tx) => {
      const worker = await this.worker(tx, userId),
        cutoff = new Date();
      const result = await tx.workerNotification.updateMany({
        where: {
          workerId: worker.id,
          readAt: null,
          createdAt: { lte: cutoff },
        },
        data: { readAt: cutoff },
      });
      return {
        updated: result.count,
        unreadCount: await tx.workerNotification.count({
          where: { workerId: worker.id, readAt: null },
        }),
        workerId: worker.id,
      };
    });
    this.announce(result.workerId);
    const { workerId, ...data } = result;
    return data;
  }
}
