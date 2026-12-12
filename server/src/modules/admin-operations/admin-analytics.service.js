import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { calcGrowthPercent, parseDateRange, previousPeriodBounds } from './admin-finance.helpers';
import { buildAnalyticsCsv, buildAnalyticsSeries, formatTopWorkers } from './admin-analytics.helpers';

@Injectable()
@Dependencies(PrismaService)
export class AdminAnalyticsService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async overview(query = {}) {
    const timeRange = query.timeRange || 'month';
    const { startDate, endDate } = parseDateRange({ timeRange, dateFrom: query.dateFrom, dateTo: query.dateTo }, 30);
    const { prevStart, prevEnd } = previousPeriodBounds(startDate, endDate);
    const periodWhere = startDate ? { createdAt: { gte: startDate, lte: endDate } } : {};
    const prevWhere = prevStart ? { createdAt: { gte: prevStart, lte: prevEnd } } : {};

    const [
      totalOrders, completedOrders, cancelledOrders, disputedOrders, paidPayments,
      commAgg, prevPaidPayments, prevCommAgg, prevOrders,
      totalCustomers, totalWorkers, activeWorkers,
      supportCount, disputeTicketCount, feedbackCount, completedTimingRows,
    ] = await Promise.all([
      this.prisma.order.count({ where: periodWhere }),
      this.prisma.order.count({ where: { status: 'COMPLETED', ...periodWhere } }),
      this.prisma.order.count({ where: { status: 'CANCELLED', ...periodWhere } }),
      this.prisma.order.count({ where: { status: 'DISPUTED', ...periodWhere } }),
      this.prisma.payment.aggregate({ where: { status: 'PAID', ...periodWhere }, _sum: { amount: true }, _count: { id: true } }),
      this.prisma.commissionRecord.aggregate({ where: periodWhere, _sum: { commissionAmount: true, workerEarnings: true } }),
      prevStart ? this.prisma.payment.aggregate({ where: { status: 'PAID', ...prevWhere }, _sum: { amount: true } }) : { _sum: { amount: 0 } },
      prevStart ? this.prisma.commissionRecord.aggregate({ where: prevWhere, _sum: { commissionAmount: true } }) : { _sum: { commissionAmount: 0 } },
      prevStart ? this.prisma.order.count({ where: prevWhere }) : 0,
      this.prisma.customerProfile.count(),
      this.prisma.workerProfile.count({ where: { approvalStatus: 'APPROVED' } }),
      this.prisma.workerProfile.count({ where: { isOnline: true } }),
      this.prisma.supportTicket.count({ where: { category: { not: 'DISPUTE' }, ...periodWhere } }),
      this.prisma.supportTicket.count({ where: { category: 'DISPUTE', ...periodWhere } }),
      this.prisma.feedback.count({ where: periodWhere }),
      this.prisma.order.findMany({ where: { status: 'COMPLETED', completedAt: { not: null }, ...periodWhere }, select: { createdAt: true, completedAt: true } }),
    ]);

    const totalGmv = Number(paidPayments._sum?.amount || 0);
    const totalCommission = Number(commAgg._sum?.commissionAmount || 0);
    const paidCount = paidPayments._count?.id || 0;
    const avgMinutes = completedTimingRows.length
      ? Math.round(completedTimingRows.reduce((s, o) => s + (new Date(o.completedAt) - new Date(o.createdAt)) / 60000, 0) / completedTimingRows.length)
      : 0;

    return {
      totalGmv,
      totalRevenue: totalCommission,
      totalCommission,
      totalWorkerNet: Number(commAgg._sum?.workerEarnings || 0),
      avgOrderValue: paidCount > 0 ? Math.round(totalGmv / paidCount) : 0,
      paymentSuccessRate: totalOrders > 0 ? Number(((paidCount / totalOrders) * 100).toFixed(1)) : 0,
      revenueGrowth: calcGrowthPercent(totalCommission, prevCommAgg._sum?.commissionAmount || 0),
      gmvGrowth: calcGrowthPercent(totalGmv, prevPaidPayments._sum?.amount || 0),
      ordersGrowth: calcGrowthPercent(totalOrders, prevOrders),
      totalOrders, completedOrders, cancelledOrders, disputedOrders,
      avgProcessingMinutes: avgMinutes,
      totalCustomers, totalWorkers, activeWorkers,
      completionRate: totalOrders > 0 ? Number(((completedOrders / totalOrders) * 100).toFixed(1)) : 0,
      supportSummary: { tickets: supportCount, disputes: disputeTicketCount, feedbacks: feedbackCount },
      timeRange,
    };
  }

  async revenueSeries(query = {}) {
    const timeRange = query.timeRange || 'month';
    const { startDate, endDate } = parseDateRange({ timeRange, dateFrom: query.dateFrom, dateTo: query.dateTo }, 30);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: startDate, lte: endDate } },
      select: {
        id: true, status: true, estimatedPrice: true, finalPrice: true, createdAt: true,
        payment: { select: { status: true, amount: true } },
        commissionRecord: { select: { commissionAmount: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return buildAnalyticsSeries(orders, timeRange);
  }

  async servicesDistribution() {
    const categories = await this.prisma.serviceCategory.findMany({
      include: { services: { include: { _count: { select: { orders: true } } } } },
    });
    const colors = ['#3b82f6', '#06b6d4', '#6366f1', '#f59e0b', '#10b981', '#ec4899'];
    const items = categories.map((cat, idx) => ({
      id: cat.id, name: cat.name, color: colors[idx % colors.length],
      orders: cat.services.reduce((acc, s) => acc + (s._count?.orders || 0), 0),
    }));
    const total = items.reduce((sum, i) => sum + i.orders, 0);
    return items.map((i) => ({ ...i, percentage: total > 0 ? Math.round((i.orders / total) * 100) : 0 }));
  }

  async topWorkers() {
    const workers = await this.prisma.workerProfile.findMany({
      where: { approvalStatus: 'APPROVED' },
      take: 8,
      include: {
        workerServices: { include: { service: true } },
        orders: { where: { status: 'COMPLETED' }, select: { payment: { select: { amount: true, commissionAmount: true, workerPayoutAmount: true, status: true } } } },
      },
      orderBy: { ratingAvg: 'desc' },
    });
    return formatTopWorkers(workers);
  }

  async exportCsv(query = {}) {
    const [ov, rev, dist] = await Promise.all([this.overview(query), this.revenueSeries(query), this.servicesDistribution()]);
    return buildAnalyticsCsv(ov, rev, dist);
  }
}
