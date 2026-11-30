import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { OrdersModule } from '../orders/orders.module';
import { SupportTicketsController } from './controllers/support-tickets.controller';
import { AdminSupportTicketsController } from './controllers/admin-support-tickets.controller';
import { SupportTicketsRepository } from './services/support-tickets.repository';
import { SupportTicketCreateService } from './services/support-ticket-create.service';
import { SupportTicketsService } from './services/support-tickets.service';
import { SupportMessagesService } from './services/support-messages.service';
import { SupportTicketCloseService } from './services/support-ticket-close.service';
import { AdminSupportService } from './services/admin-support.service';
import { AdminSupportWorkflowService } from './services/admin-support-workflow.service';
import { SupportAttachmentsService } from './services/support-attachments.service';
import { SupportNotifierService } from './services/support-notifier.service';
import {
  CloudinarySupportStorage,
  SUPPORT_ATTACHMENT_STORAGE,
} from './services/support-attachment.storage';

// Help Center / Support Ticket module. Requester-agnostic (WORKER now, CUSTOMER-ready).
@Module({
  imports: [PrismaModule, OrdersModule],
  controllers: [SupportTicketsController, AdminSupportTicketsController],
  providers: [
    SupportTicketsRepository,
    SupportTicketCreateService,
    SupportTicketsService,
    SupportMessagesService,
    SupportTicketCloseService,
    AdminSupportService,
    AdminSupportWorkflowService,
    SupportAttachmentsService,
    SupportNotifierService,
    { provide: SUPPORT_ATTACHMENT_STORAGE, useClass: CloudinarySupportStorage },
  ],
})
export class SupportModule {}
