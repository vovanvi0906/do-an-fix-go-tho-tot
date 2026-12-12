import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { AdminSidebarController } from './admin-sidebar.controller';
import { AdminSidebarService } from './admin-sidebar.service';
import { AdminFinanceController } from './admin-finance.controller';
import { AdminCommissionsService } from './admin-commissions.service';
import { AdminFinanceService } from './admin-finance.service';
import { AdminFinanceReconcileService } from './admin-finance-reconcile.service';
import { AdminDisputesController } from './admin-disputes.controller';
import { AdminDisputesService } from './admin-disputes.service';
import { AdminDisputesWorkflowService } from './admin-disputes-workflow.service';
import { AdminDirectoryController } from './admin-directory.controller';
import { AdminDirectoryService } from './admin-directory.service';
import { AdminAnalyticsService } from './admin-analytics.service';
import { AdminDashboardService } from './admin-dashboard.service';

@Module({
  imports: [PrismaModule],
  controllers: [
    AdminSidebarController,
    AdminFinanceController,
    AdminDisputesController,
    AdminDirectoryController,
  ],
  providers: [
    AdminSidebarService,
    AdminCommissionsService,
    AdminFinanceService,
    AdminFinanceReconcileService,
    AdminDisputesService,
    AdminDisputesWorkflowService,
    AdminDirectoryService,
    AdminAnalyticsService,
    AdminDashboardService,
  ],
  exports: [AdminAnalyticsService, AdminDashboardService, AdminSidebarService],
})
export class AdminOperationsModule {}
