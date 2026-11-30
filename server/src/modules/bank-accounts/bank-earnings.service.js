import { Injectable, Dependencies, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { requireBankWorker } from './bank-account.access';
@Injectable()
@Dependencies(PrismaService)
export class BankEarningsService {
  constructor(db) {
    this.db = db;
  }
  async summary(userId, query) {
    const worker = await requireBankWorker(this.db, userId);
    const from = new Date(query.from),
      to = new Date(query.to);
    if (
      !Number.isFinite(from.getTime()) ||
      !Number.isFinite(to.getTime()) ||
      from >= to ||
      to - from > 5 * 366 * 86400000
    )
      throw new BadRequestException('Khoảng thời gian thu nhập không hợp lệ.');
    const page = Math.max(
      1,
      Math.min(100000, Number.parseInt(query.page, 10) || 1),
    );
    const where = {
      status: 'PAID',
      paidAt: { gte: from, lt: to },
      order: { workerId: worker.id, status: 'COMPLETED' },
    };
    const [sum, payments, total] = await this.db.$transaction([
      this.db.payment.aggregate({
        where,
        _sum: {
          amount: true,
          commissionAmount: true,
          workerPayoutAmount: true,
        },
      }),
      this.db.payment.findMany({
        where,
        include: { order: { include: { service: true, category: true } } },
        orderBy: [{ paidAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * 20,
        take: 20,
      }),
      this.db.payment.count({ where }),
    ]);
    return {
      summary: {
        gross: String(sum._sum.amount || 0),
        commission: String(sum._sum.commissionAmount || 0),
        net: String(sum._sum.workerPayoutAmount || 0),
        count: total,
      },
      data: payments.map(({ order, ...payment }) => ({ ...order, payment })),
      pagination: { page, total, totalPages: Math.ceil(total / 20) },
      basis: 'RECORDED_PAID_PAYMENTS',
      payoutSupported: false,
    };
  }
}
