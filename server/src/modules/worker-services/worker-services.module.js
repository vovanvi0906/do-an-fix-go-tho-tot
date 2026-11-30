import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { OrdersModule } from '../orders/orders.module';
import { WorkerServicesController } from './controllers/worker-services.controller';
import { AdminWorkerServicesController } from './controllers/admin-worker-services.controller';
import { WorkerServiceRegistryService } from './services/worker-service-registry.service';
import { WorkerServiceRequestService } from './services/worker-service-request.service';
import { WorkerServiceAvailabilityService } from './services/worker-service-availability.service';
import { AdminWorkerServiceQueryService } from './services/admin-worker-service-query.service';
import { AdminWorkerServiceReviewService } from './services/admin-worker-service-review.service';
import { WorkerServiceNotifierService } from './services/worker-service-notifier.service';
import { WorkerServiceEventsService } from './services/worker-service-events.service';

// Per-service registration & review for partners, independent from the profile approval.
@Module({
  imports: [PrismaModule, OrdersModule],
  controllers: [WorkerServicesController, AdminWorkerServicesController],
  providers: [
    WorkerServiceRegistryService,
    WorkerServiceRequestService,
    WorkerServiceAvailabilityService,
    AdminWorkerServiceQueryService,
    AdminWorkerServiceReviewService,
    WorkerServiceNotifierService,
    WorkerServiceEventsService,
  ],
})
export class WorkerServicesModule {}
