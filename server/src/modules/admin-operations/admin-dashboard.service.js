import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { calcGrowthPercent, parseDateRange, previousPeriodBounds } from './admin-finance.helpers';
import { AdminSidebarService } from './admin-sidebar.service';
import { formatCategoryDistribution, formatDashboardActivities } from './admin-dashboard.helpers';

const ACTIVE_STATUSES = [
  'SEARCHING_WORKER', 'MATCHED', 'WORKER_EN_ROUTE', 'ARRIVED',
  'IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT',
  'SEARCHING', 'ASSIGNED', 'WORKER_ARRIVING', 'AWAITING_CONFIRMATION',
];
const BUSY_STATUSES = ['MATCHED', 'WORKER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'ASSIGNED', 'WORKER_ARRIVING'];

@Injectable()
@Dependencies(PrismaService, AdminSidebarService)
export class AdminDashboardService {
  constructor(prisma, sidebar) {
    this.prisma = prisma;
    this.sidebar = sidebar;
  }

  async overview(timeframe = 'month') {
    const tf = timeframe === 'week' ? '7days' : timeframe;
    const { startDate, endDate } = parseDateRange({ timeRange: tf }, 30);
    const { prevStart, prevEnd } = previousPeriodBounds(startDate, endDate);
    const periodWhere = startDate ? { createdAt: { gte: startDate, lte: endDate } } : {};
    const prevWhere = prevStart ? { createdAt: { gte: prevStart, lte: prevEnd } } : {};
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

    const [
      totalUsers, totalCustomers, totalWorkers, onlineWorkers, busyWorkerRows,
      todayOrders, totalOrders, periodOrders, completedOrders, cancelledOrders, activeOrders,
      awaitingPaymentOrders, gmvAgg, commAgg, prevOrders, prevCustomers, prevWorkers, badges, distRes, activities,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.customerProfile.count(),
      this.prisma.workerProfile.count({ where: { approvalStatus: 'APPROVED' } }),
      this.prisma.workerProfile.count({ where: { isOnline: true } }),
      this.prisma.order.findMany({ where: { status: { in: BUSY_STATUSES }, workerId: { not: null } }, select: { workerId: true }, distinct: ['workerId'] }),
      this.prisma.order.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.order.count(),
      this.prisma.order.count({ where: periodWhere }),
      this.prisma.order.count({ where: { status: 'COMPLETED', ...periodWhere } }),
      this.prisma.order.count({ where: { status: 'CANCELLED', ...periodWhere } }),
      this.prisma.order.count({ where: { status: { in: ACTIVE_STATUSES } } }),
      this.prisma.order.count({ where: { status: 'AWAITING_PAYMENT' } }),
      this.prisma.payment.aggregate({ where: { status: 'PAID', ...periodWhere }, _sum: { amount: true } }),
      this.prisma.commissionRecord.aggregate({ where: periodWhere, _sum: { commissionAmount: true } }),
      prevStart ? this.prisma.order.count({ where: prevWhere }) : 0,
      prevStart ? this.prisma.customerProfile.count({ where: prevWhere }) : 0,
      prevStart ? this.prisma.workerProfile.count({ where: { approvalStatus: 'APPROVED', ...prevWhere } }) : 0,
      this.sidebar.getBadges(),
      this.serviceDistribution(tf),
      this.activities(8),
    ]);

    const totalCommission = Number(commAgg._sum?.commissionAmount || 0);
    return {
      totalUsers, totalCustomers, totalWorkers, pendingWorkers: badges.workers, onlineWorkers,
      busyWorkers: busyWorkerRows.length, todayOrders, totalOrders, totalOrdersInPeriod: periodOrders,
      completedOrders, cancelledOrders, activeOrders, awaitingPaymentOrders,
      totalGmv: Number(gmvAgg._sum?.amount || 0), totalCommission, totalRevenue: totalCommission,
      pendingQueues: badges,
      growth: {
        customers: calcGrowthPercent(totalCustomers, prevCustomers),
        workers: calcGrowthPercent(totalWorkers, prevWorkers),
        orders: calcGrowthPercent(periodOrders, prevOrders),
      },
      serviceDistribution: distRes.distribution,
      recentActivities: activities,
      timeframe,
    };
  }

  async activities(limit = 10) {
    const [orders, workers] = await Promise.all([
      this.prisma.order.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { customer: { select: { name: true } }, worker: { select: { fullName: true } }, service: { select: { name: true } } },
      }),
      this.prisma.workerProfile.findMany({
        take: Math.ceil(limit / 2),
        orderBy: { createdAt: 'desc' },
        select: { id: true, fullName: true, approvalStatus: true, createdAt: true },
      }),
    ]);
    return formatDashboardActivities(orders, workers, limit);
  }

  async serviceDistribution(timeframe = 'month') {
    const categories = await this.prisma.serviceCategory.findMany({
      include: { services: { include: { _count: { select: { orders: true } } } } },
    });
    return formatCategoryDistribution(categories, timeframe);
  }
}
