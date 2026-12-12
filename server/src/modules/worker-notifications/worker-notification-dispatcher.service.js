import { Dependencies, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
export const WORKER_NOTIFICATION_CHANNEL = 'worker:notifications:changed';
@Injectable()
@Dependencies(PrismaService, RedisService)
export class WorkerNotificationDispatcher {
  constructor(prisma, redis) {
    this.prisma = prisma;
    this.redis = redis;
    this.logger = new Logger(WorkerNotificationDispatcher.name);
  }
  onModuleInit() {
    void this.dispatch();
    this.timer = setInterval(() => {
      void this.dispatch();
    }, 1500);
    this.timer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async dispatch() {
    if (this.busy) return;
    this.busy = true;
    try {
      const redis = this.redis.getClient();
      if (redis.status && redis.status !== 'ready') return; // Keep the durable outbox until Redis is available.
      await this.prisma.$transaction(
        async (tx) => {
          const rows =
            await tx.$queryRaw`SELECT id,"workerId",type FROM worker_notifications WHERE "broadcastAt" IS NULL ORDER BY "createdAt",id LIMIT 200 FOR UPDATE SKIP LOCKED`;
          // Source notifications already committed. A dispatcher retry can repeat invalidation;
          // inbox rows are stable IDs, never duplicated in the UI.
          for (const workerId of new Set(rows.map((row) => row.workerId)))
            await redis.publish(
              WORKER_NOTIFICATION_CHANNEL,
              JSON.stringify({
                workerId,
                profileChanged: rows.some(
                  (row) =>
                    row.workerId === workerId &&
                    row.type.startsWith('PROFILE_'),
                ),
              }),
            );
          if (rows.length)
            await tx.workerNotification.updateMany({
              where: {
                id: { in: rows.map((row) => row.id) },
                broadcastAt: null,
              },
              data: { broadcastAt: new Date() },
            });
        },
        { timeout: 5000 },
      );
    } catch {
      this.logger.warn(
        'Worker inbox realtime dispatch unavailable; retrying. Inbox records are retained.',
      );
    } finally {
      this.busy = false;
    }
  }
}
