import { WorkerWalletService } from './worker-wallet.service';

describe('WorkerWalletService realtime policy & deposit/withdraw flow', () => {
  const buildService = (txOverrides = {}) => {
    const tx = {
      $queryRaw: jest.fn(async () => []),
      systemSetting: {
        findFirst: jest.fn(async () => ({ id: 'set-1', workerMinimumBalance: 500000 })),
        update: jest.fn(async ({ data }) => ({ ...data, id: 'set-1' })),
      },
      workerProfile: {
        findUnique: jest.fn(async () => ({
          id: 'w1', userId: 'u1', user: { status: 'ACTIVE', role: 'WORKER' }, approvalStatus: 'APPROVED',
        })),
        findMany: jest.fn(async () => []),
        updateMany: jest.fn(async () => ({ count: 0 })),
        update: jest.fn(async () => ({})),
      },
      workerWallet: {
        upsert: jest.fn(async () => ({ id: 'wal-1', workerId: 'w1', balance: 500000 })),
        update: jest.fn(async () => ({})),
      },
      walletTransaction: {
        findUnique: jest.fn(async () => null),
        create: jest.fn(async ({ data }) => ({ id: 'tx-1', ...data })),
      },
      workerWalletRequest: {
        findUnique: jest.fn(async () => null),
        update: jest.fn(async ({ data }) => ({ id: 'req-1', workerId: 'w1', ...data })),
      },
      ...txOverrides,
    };
    const db = {
      ...tx,
      $transaction: jest.fn(async (fn) => fn(tx)),
    };
    const ordersGateway = {
      emitWalletPolicyUpdated: jest.fn(),
      emitWalletUpdated: jest.fn(),
      emitWalletAccountsUpdated: jest.fn(),
      emitNearbyWorkersChanged: jest.fn(),
    };
    const adminGateway = {
      emitWorkerStatusChanged: jest.fn(),
      emitDashboardRefresh: jest.fn(),
      server: { emit: jest.fn(), to: jest.fn(() => ({ emit: jest.fn() })) },
    };
    return {
      tx,
      ordersGateway,
      adminGateway,
      service: new WorkerWalletService(db, { decrypt: jest.fn() }, ordersGateway, adminGateway),
    };
  };

  it('broadcasts wallet:policy_updated and turns off online workers below new minimumBalance', async () => {
    const { tx, service, ordersGateway, adminGateway } = buildService({
      workerProfile: {
        findUnique: jest.fn(async () => ({ id: 'u-admin', user: { status: 'ACTIVE', role: 'ADMIN' } })),
        findMany: jest.fn(async () => [
          { id: 'w1', userId: 'u1', approvalStatus: 'APPROVED', currentLat: 10.8, currentLng: 106.7 },
        ]),
        updateMany: jest.fn(async () => ({ count: 1 })),
      },
    });
    tx.user = { findUnique: jest.fn(async () => ({ id: 'u-admin', role: 'ADMIN', status: 'ACTIVE' })) };
    service.db.user = tx.user;

    const saved = await service.updatePolicy('u-admin', { minimumBalance: 1000000 });

    expect(saved.minimumBalance).toBe(1000000);
    expect(tx.workerProfile.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['w1'] } },
      data: { isOnline: false },
    });
    expect(ordersGateway.emitWalletPolicyUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ minimumBalance: 1000000 }),
    );
    expect(ordersGateway.emitWalletUpdated).toHaveBeenCalledWith(
      'w1',
      expect.objectContaining({ reason: 'policy_forced_offline', minimumBalance: 1000000 }),
    );
    expect(adminGateway.emitWorkerStatusChanged).toHaveBeenCalledWith(
      expect.objectContaining({ workerId: 'w1', isOnline: false }),
    );
  });

  it('cancels a pending WITHDRAW request, refunds wallet hold, and emits realtime wallet update', async () => {
    const pendingWithdraw = {
      id: 'req-w1',
      workerId: 'w1',
      kind: 'WITHDRAW',
      amount: 150000,
      status: 'PENDING',
    };
    const { tx, service, ordersGateway, adminGateway } = buildService();
    tx.workerWalletRequest.findUnique.mockResolvedValue(pendingWithdraw);
    tx.workerWalletRequest.update.mockResolvedValue({ ...pendingWithdraw, status: 'CANCELLED' });

    const cancelled = await service.cancelRequest('u1', 'req-w1');

    expect(cancelled.status).toBe('CANCELLED');
    expect(tx.walletTransaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'WITHDRAW_REFUND',
          amount: 150000,
          idempotencyKey: 'withdraw-cancel:req-w1',
        }),
      }),
    );
    expect(ordersGateway.emitWalletUpdated).toHaveBeenCalledWith(
      'w1',
      expect.objectContaining({ reason: 'wallet_request_cancelled', requestId: 'req-w1' }),
    );
    expect(adminGateway.server.emit).toHaveBeenCalledWith(
      'wallet:request_updated',
      expect.objectContaining({ id: 'req-w1', status: 'CANCELLED' }),
    );
  });

  it('approves DEPOSIT request without requiring bankTransferRef', async () => {
    const pendingDeposit = {
      id: 'req-d1',
      workerId: 'w1',
      kind: 'DEPOSIT',
      amount: 100000,
      status: 'PENDING',
    };
    const { tx, service, ordersGateway } = buildService();
    tx.user = { findUnique: jest.fn(async () => ({ id: 'u-admin', role: 'ADMIN', status: 'ACTIVE' })) };
    service.db.user = tx.user;
    tx.workerWalletRequest.findUnique.mockResolvedValue(pendingDeposit);
    tx.workerWalletRequest.update.mockResolvedValue({
      ...pendingDeposit, status: 'APPROVED', bankTransferRef: null, reviewNote: 'Đã đối soát nhận tiền',
    });

    const approved = await service.review('u-admin', 'req-d1', {
      status: 'APPROVED',
      note: 'Đã đối soát nhận tiền',
    });

    expect(approved.status).toBe('APPROVED');
    expect(approved.bankTransferRef).toBeNull();
    expect(ordersGateway.emitWalletUpdated).toHaveBeenCalledWith(
      'w1',
      expect.objectContaining({ reason: 'wallet_request_reviewed', requestId: 'req-d1' }),
    );
  });
});
