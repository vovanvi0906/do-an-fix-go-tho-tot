import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { AdminNotificationsController } from './admin-notifications.controller';
import { AdminNotificationsService } from './admin-notifications.service';
import { AdminNotificationsGateway } from './admin-notifications.gateway';
import { AdminNotificationsDispatcher } from './admin-notifications.dispatcher';
@Module({ imports: [PrismaModule, JwtModule.register({ secret: process.env.JWT_SECRET || 'super-secret' })],
  controllers: [AdminNotificationsController], providers: [AdminNotificationsService, AdminNotificationsGateway, AdminNotificationsDispatcher] })
export class AdminNotificationsModule {}
