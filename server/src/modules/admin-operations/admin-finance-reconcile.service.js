import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
@Dependencies(PrismaService)
export class AdminFinanceReconcileService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async reconciliation() {
    const [wallets, txSums, missingRefCount, completedMissingPay, completedMissingComm] = await Promise.all([
      this.prisma.workerWallet.findMany({
        include: { worker: { select: { id: true, fullName: true, isOnline: true } } },
      }),
      this.prisma.walletTransaction.groupBy({ by: ['walletId'], _sum: { amount: true }, _count: { id: true } }),
      this.prisma.workerWalletRequest.count({ where: { status: 'APPROVED', bankTransferRef: null } }),
      this.prisma.order.count({
        where: { status: 'COMPLETED', OR: [{ payment: null }, { payment: { isNot: { status: 'PAID' } } }] },
      }),
      this.prisma.order.count({ where: { status: 'COMPLETED', commissionRecord: null } }),
    ]);

    const sumMap = new Map(txSums.map((s) => [s.walletId, { sum: Number(s._sum?.amount || 0), count: s._count?.id || 0 }]));
    const walletChecks = wallets.map((w) => {
      const ledger = sumMap.get(w.id) || { sum: 0, count: 0 };
      const balance = Number(w.balance);
      const drift = Number((balance - ledger.sum).toFixed(2));
      return {
        walletId: w.id,
        workerId: w.workerId,
        workerName: w.worker?.fullName || 'Thợ',
        isOnline: Boolean(w.worker?.isOnline),
        balance,
        ledgerSum: ledger.sum,
        drift,
        txCount: ledger.count,
        matched: drift === 0,
      };
    });

    const mismatched = walletChecks.filter((item) => !item.matched);
    return {
      checkedAt: new Date().toISOString(),
      readOnly: true,
      summary: {
        totalWallets: walletChecks.length,
        mismatchedWallets: mismatched.length,
        totalDriftAmount: mismatched.reduce((acc, item) => acc + item.drift, 0),
        approvedMissingBankRef: missingRefCount,
        completedMissingPaidPayment: completedMissingPay,
        completedMissingCommission: completedMissingComm,
      },
      wallets: walletChecks,
    };
  }
}
