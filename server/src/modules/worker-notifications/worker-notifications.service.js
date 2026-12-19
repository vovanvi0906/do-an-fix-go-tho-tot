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
        // Resolve only targets from this worker's inbox, in one query for the page.
        // Enrich at read time so existing notifications gain the same useful context.
        const jobItems = items.filter(
          (item) =>
            item.category === 'JOB' &&
            ['ORDER', 'AVAILABLE_JOBS'].includes(item.target) &&
            item.targetId,
        );
        const orderIds = [...new Set(jobItems.map((item) => item.targetId))];
        const orders = orderIds.length
          ? await tx.order.findMany({
              where: { id: { in: orderIds } },
              select: {
                id: true,
                addressText: true,
                service: { select: { name: true } },
                category: { select: { name: true } },
                customerProfile: { select: { fullName: true } },
                customer: {
                  select: {
                    name: true,
                    customerProfile: { select: { fullName: true } },
                  },
                },
              },
            })
          : [];
        const byId = new Map(orders.map((order) => [order.id, order]));
        const enrichedItems = items.map((item) => {
          if (!jobItems.includes(item)) return item;
          const order = byId.get(item.targetId);
          const detail =
            item.target === 'ORDER'
              ? item.body
                  .replace(/^Công việc #[A-Za-z0-9-]+\.?\s*/, '')
                  .replace('Mở chi tiết để xem cập nhật.', '')
                  .trim()
              : '';
          return {
            ...item,
            body: order
              ? [
                  order.service?.name ||
                    order.category?.name ||
                    'Dịch vụ tại nhà',
                  `Khách hàng: ${order.customerProfile?.fullName || order.customer?.customerProfile?.fullName || order.customer?.name || 'Chưa có tên'}`,
                  `Địa chỉ: ${order.addressText || 'Chưa có địa chỉ'}`,
                  detail,
                ]
                  .filter(Boolean)
                  .join('\n')
              : 'Thông tin công việc không còn khả dụng. Mở chi tiết để kiểm tra.',
          };
        });
        return {
          items: enrichedItems,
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
