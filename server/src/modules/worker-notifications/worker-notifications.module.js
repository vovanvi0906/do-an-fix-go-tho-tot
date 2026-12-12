import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { WorkerNotificationsController } from './worker-notifications.controller';
import { WorkerNotificationsService } from './worker-notifications.service';
import { WorkerNotificationDispatcher } from './worker-notification-dispatcher.service';
@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [WorkerNotificationsController],
  providers: [WorkerNotificationsService, WorkerNotificationDispatcher],
})
export class WorkerNotificationsModule {}
