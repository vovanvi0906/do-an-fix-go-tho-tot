import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { parseDateRange, parsePage } from './admin-finance.helpers';

@Injectable()
@Dependencies(PrismaService)
export class AdminFinanceService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async payments(query = {}) {
    const { page, limit, skip } = parsePage(query);
    const { startDate, endDate } = parseDateRange(query);
    const where = {};
    if (query.status && query.status !== 'ALL') where.status = query.status;
    if (query.method && query.method !== 'ALL') where.method = query.method;
    if (startDate) where.createdAt = { gte: startDate, lte: endDate };
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { orderId: { contains: q, mode: 'insensitive' } },
        { transactionCode: { contains: q, mode: 'insensitive' } },
        { order: { worker: { fullName: { contains: q, mode: 'insensitive' } } } },
        { order: { customer: { name: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    const [total, rows] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where, skip, take: limit, orderBy: { createdAt: 'desc' },
        include: {
          order: { select: { id: true, status: true, customer: { select: { id: true, name: true, phone: true } }, worker: { select: { id: true, fullName: true } }, service: { select: { name: true } } } },
        },
      }),
    ]);

    return {
      data: rows.map((p) => ({
        id: p.id, orderId: p.orderId, orderStatus: p.order?.status || null,
        serviceName: p.order?.service?.name || 'Dịch vụ sửa chữa',
        customer: p.order?.customer || null, worker: p.order?.worker || null,
        amount: Number(p.amount), commissionAmount: Number(p.commissionAmount),
        workerPayoutAmount: Number(p.workerPayoutAmount), method: p.method, status: p.status,
        transactionCode: p.transactionCode || null, paidAt: p.paidAt, createdAt: p.createdAt,
        settlementModel: 'DIRECT_TO_WORKER_OFFLINE',
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async ledger(query = {}) {
    const { page, limit, skip } = parsePage(query);
    const { startDate, endDate } = parseDateRange(query);
    const where = {};
    if (query.type && query.type !== 'ALL') where.type = query.type;
    if (query.workerId && query.workerId !== 'ALL') where.workerWallet = { is: { workerId: query.workerId } };
    if (startDate) where.createdAt = { gte: startDate, lte: endDate };
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { orderId: { contains: q, mode: 'insensitive' } },
        { idempotencyKey: { contains: q, mode: 'insensitive' } },
        { note: { contains: q, mode: 'insensitive' } },
        { workerWallet: { worker: { fullName: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    const [total, rows] = await Promise.all([
      this.prisma.walletTransaction.count({ where }),
      this.prisma.walletTransaction.findMany({
        where, skip, take: limit, orderBy: { createdAt: 'desc' },
        include: { workerWallet: { include: { worker: { select: { id: true, fullName: true } } } } },
      }),
    ]);

    return {
      data: rows.map((tx) => ({
        id: tx.id, walletId: tx.walletId, worker: tx.workerWallet?.worker || null, orderId: tx.orderId,
        type: tx.type, amount: Number(tx.amount),
        balanceBefore: tx.balanceBefore != null ? Number(tx.balanceBefore) : null,
        balanceAfter: tx.balanceAfter != null ? Number(tx.balanceAfter) : null,
        idempotencyKey: tx.idempotencyKey, note: tx.note || tx.description || '', createdAt: tx.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }
}
