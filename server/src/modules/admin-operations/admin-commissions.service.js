import { ConflictException, Dependencies, Injectable } from '@nestjs/common';
import { configuredCommissionRate, SYSTEM_SETTING_ORDER } from '../worker-wallet/commission-policy';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { parsePage } from './admin-finance.helpers';
import {
  buildCommissionCsv,
  buildCommissionWhere,
  formatCommissionRow,
  groupCommissionAnalytics,
  sumExpectedActiveCommission,
} from './admin-commissions.helpers';

const ACTIVE_STATUSES = ['MATCHED', 'WORKER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT'];

@Injectable()
@Dependencies(PrismaService)
export class AdminCommissionsService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async updatePolicy(input) {
    return this.prisma.$transaction(async tx => {
      const current = await tx.systemSetting.findFirst({ orderBy: SYSTEM_SETTING_ORDER });
      const data = { defaultCommissionRate: configuredCommissionRate(input) };
      if (!current) {
        const created = await tx.systemSetting.upsert({ where: { id: 'fixgo-default-settings' }, create: { id: 'fixgo-default-settings', ...data }, update: data });
        return { configuredRate: Number(created.defaultCommissionRate), updatedAt: created.updatedAt };
      }
      const updatedAt = input.expectedUpdatedAt ? new Date(input.expectedUpdatedAt) : current.updatedAt;
      const updated = await tx.systemSetting.updateMany({ where: { id: current.id, updatedAt }, data });
      if (updated.count !== 1) throw new ConflictException('Cấu hình đã được thay đổi. Vui lòng tải lại và thử lại.');
      const saved = await tx.systemSetting.findUnique({ where: { id: current.id } });
      return { configuredRate: Number(saved.defaultCommissionRate), updatedAt: saved.updatedAt };
    });
  }

  async summary(query = {}) {
    const where = buildCommissionWhere(query);
    const [agg, activeOrders, collectedTx, setting] = await Promise.all([
      this.prisma.commissionRecord.aggregate({
        where,
        _sum: { grossAmount: true, commissionAmount: true, workerEarnings: true },
        _count: { id: true },
      }),
      this.prisma.order.findMany({
        where: { status: { in: ACTIVE_STATUSES } },
        select: { estimatedPrice: true, finalPrice: true, commissionPercent: true },
      }),
      this.prisma.walletTransaction.aggregate({
        where: { type: 'COMMISSION', ...(where.createdAt ? { createdAt: where.createdAt } : {}) },
        _sum: { amount: true },
      }),
      this.prisma.systemSetting.findFirst({ orderBy: SYSTEM_SETTING_ORDER }),
    ]);
    const recordedCommission = Number(agg._sum?.commissionAmount || 0);
    const collectedCommission = Math.abs(Number(collectedTx._sum?.amount || 0));
    return {
      totalGmv: Number(agg._sum?.grossAmount || 0),
      expectedCommission: sumExpectedActiveCommission(activeOrders),
      recordedCommission,
      collectedCommission,
      uncollectedOrOffset: Math.max(0, recordedCommission - collectedCommission),
      totalWorkerEarnings: Number(agg._sum?.workerEarnings || 0),
      totalTransactions: agg._count?.id || 0,
      policy: {
        configuredRate: configuredCommissionRate(setting),
        effectiveOrderRate: configuredCommissionRate(setting),
        minimumBalance: Number(setting?.workerMinimumBalance ?? 500000),
        updatedAt: setting?.updatedAt || null,
        snapshotImmutable: true,
        enforcementNote: 'Tỷ lệ được áp dụng cho đơn mới và giữ cố định theo từng đơn. Đổi cấu hình không thay đổi phí của đơn đã tạo; voucher do FixGo tài trợ không làm giảm thu nhập thợ.',
      },
    };
  }

  async list(query = {}) {
    const { page, limit, skip } = parsePage(query);
    const where = buildCommissionWhere(query);
    const [total, rows] = await Promise.all([
      this.prisma.commissionRecord.count({ where }),
      this.prisma.commissionRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          payment: { select: { id: true, method: true, status: true, paidAt: true, transactionCode: true } },
          order: {
            select: {
              id: true, status: true, commissionPercent: true,
              category: { select: { id: true, name: true } },
              service: { select: { id: true, name: true } },
              worker: { select: { id: true, fullName: true } },
            },
          },
        },
      }),
    ]);
    return {
      data: rows.map(formatCommissionRow),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async analytics(query = {}) {
    const rows = await this.prisma.commissionRecord.findMany({
      where: buildCommissionWhere(query),
      orderBy: { createdAt: 'asc' },
      include: { order: { select: { category: { select: { id: true, name: true } }, worker: { select: { id: true, fullName: true } } } } },
    });
    return groupCommissionAnalytics(rows);
  }

  async exportCsv(query = {}) {
    const res = await this.list({ ...query, page: 1, limit: 100 });
    return buildCommissionCsv(res.data);
  }
}
