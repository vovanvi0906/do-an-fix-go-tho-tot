import { BadRequestException, ConflictException } from '@nestjs/common';
import { AdminCommissionsService } from './admin-commissions.service';
import { AdminDisputesWorkflowService } from './admin-disputes-workflow.service';
import { AdminFinanceReconcileService } from './admin-finance-reconcile.service';
import { AdminService } from '../admin/admin.service';

describe('AdminOperations & Financial Protection', () => {
  it('computes Commission summary distinctly from GMV and Policy', async () => {
    const prisma = {
      commissionRecord: {
        aggregate: jest.fn().mockResolvedValue({
          _sum: { grossAmount: 600000, commissionAmount: 90000, workerEarnings: 510000 },
          _count: { id: 1 },
        }),
      },
      order: { findMany: jest.fn().mockResolvedValue([{ estimatedPrice: 200000, finalPrice: null, commissionPercent: 15 }]) },
      walletTransaction: { aggregate: jest.fn().mockResolvedValue({ _sum: { amount: -90000 } }) },
      systemSetting: { findFirst: jest.fn().mockResolvedValue({ defaultCommissionRate: 15, workerMinimumBalance: 500000 }) },
    };
    const svc = new AdminCommissionsService(prisma);
    const res = await svc.summary();

    expect(res.totalGmv).toBe(600000);
    expect(res.recordedCommission).toBe(90000);
    expect(res.collectedCommission).toBe(90000);
    expect(res.expectedCommission).toBe(30000);
    expect(res.policy.snapshotImmutable).toBe(true);
  });

  it('guards dispute optimistic concurrency and resolutionNote requirement', async () => {
    const prisma = {
      supportTicket: {
        findUnique: jest.fn().mockResolvedValue({ id: 't1', status: 'OPEN', version: 2, resolutionNote: null }),
      },
    };
    const wf = new AdminDisputesWorkflowService(prisma, { detail: jest.fn() });

    await expect(wf.updateWorkflow({ id: 'a1' }, 't1', { expectedVersion: 1 })).rejects.toThrow(ConflictException);
    await expect(wf.updateWorkflow({ id: 'a1' }, 't1', { expectedVersion: 2, stage: 'RESOLVED' })).rejects.toThrow(BadRequestException);
  });

  it('detects ledger drift read-only without mutating WorkerWallet balance', async () => {
    const prisma = {
      workerWallet: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'w1', workerId: 'wk1', balance: 500000, worker: { fullName: 'Thợ Seed', isOnline: false } },
        ]),
      },
      walletTransaction: { groupBy: jest.fn().mockResolvedValue([]) },
      workerWalletRequest: { count: jest.fn().mockResolvedValue(1) },
      order: { count: jest.fn().mockResolvedValue(0) },
      $transaction: jest.fn(),
    };
    const recon = new AdminFinanceReconcileService(prisma);
    const res = await recon.reconciliation();

    expect(res.readOnly).toBe(true);
    expect(res.summary.mismatchedWallets).toBe(1);
    expect(res.summary.totalDriftAmount).toBe(500000);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('prevents AdminService.deleteUser from deleting users with orders or wallet records', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: 'u2', role: 'CUSTOMER', workerProfile: null }),
        delete: jest.fn(),
      },
      order: { count: jest.fn().mockResolvedValue(2) },
      supportTicket: { count: jest.fn().mockResolvedValue(0) },
      walletTransaction: { count: jest.fn().mockResolvedValue(0) },
      walletTopupRequest: { count: jest.fn().mockResolvedValue(0) },
      workerBankAccount: { count: jest.fn().mockResolvedValue(0) },
    };
    const adminSvc = new AdminService(prisma, {}, { transition: jest.fn() });

    await expect(adminSvc.deleteUser('u2', 'admin-1')).rejects.toThrow(BadRequestException);
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });
});
