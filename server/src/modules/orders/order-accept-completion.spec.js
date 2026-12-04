import { ConflictException } from '@nestjs/common';
import { OrderWorkflowService } from './order-workflow.service';
import { OrdersService } from './orders.service';

describe('Orders completion skips payment confirmation wait step', () => {
  it('OrdersService.acceptCompletion transitions directly to COMPLETED with CASH settlement', async () => {
    const orderWorkflowService = { transition: jest.fn(async () => ({ success: true, order: { id: 'ord-1', status: 'COMPLETED' } })) };
    const ordersService = new OrdersService({}, orderWorkflowService, {}, {}, {}, {}, {}, {}, {});

    const res = await ordersService.acceptCompletion('ord-1', 'cust-1');

    expect(orderWorkflowService.transition).toHaveBeenCalledWith(
      'ord-1',
      'cust-1',
      'COMPLETED',
      expect.objectContaining({ directPayment: 'CASH' }),
    );
    expect(res.order.status).toBe('COMPLETED');
  });

  it('OrderWorkflowService settles commission and marks COMPLETED directly from AWAITING_ACCEPTANCE', async () => {
    let orderRow = {
      id: 'ord-1',
      customerId: 'cust-1',
      workerId: 'w-1',
      status: 'AWAITING_ACCEPTANCE',
      estimatedPrice: 100000,
      commissionPercent: 15,
      updatedAt: new Date('2026-12-02T10:00:00Z'),
      images: [],
      payment: null,
    };
    const tx = {
      $queryRaw: jest.fn(async () => []),
      user: { findUnique: jest.fn(async () => ({ id: 'cust-1', role: 'CUSTOMER', status: 'ACTIVE' })) },
      order: {
        findUnique: jest.fn(async () => orderRow),
        updateMany: jest.fn(async ({ data }) => { orderRow = { ...orderRow, ...data }; return { count: 1 }; }),
      },
      orderStatusHistory: { create: jest.fn(async () => ({})) },
      workerWallet: {
        upsert: jest.fn(async () => ({ id: 'wal-1', workerId: 'w-1', balance: 600000 })),
        update: jest.fn(async () => ({})),
      },
      walletTransaction: {
        findUnique: jest.fn(async () => null),
        create: jest.fn(async () => ({ id: 'tx-1', type: 'COMMISSION', amount: -15000 })),
        findFirst: jest.fn(async () => ({ id: 'tx-1', type: 'COMMISSION', amount: -15000 })),
      },
      payment: {
        upsert: jest.fn(async ({ create }) => ({ id: 'pay-1', ...create })),
      },
      commissionRecord: { upsert: jest.fn(async () => ({ id: 'comm-1' })) },
      systemSetting: { findFirst: jest.fn(async () => ({ workerMinimumBalance: 500000 })) },
      workerProfile: { update: jest.fn(async () => ({})) },
    };
    const prisma = { $transaction: jest.fn(async (fn) => fn(tx)) };
    const gateway = { emitStatusChanged: jest.fn(), emitWalletUpdated: jest.fn() };
    const workflow = new OrderWorkflowService(prisma, gateway);

    const res = await workflow.transition('ord-1', 'cust-1', 'COMPLETED', { directPayment: 'CASH' });

    expect(res.order.status).toBe('COMPLETED');
    expect(tx.payment.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ method: 'CASH', status: 'PAID', amount: 100000, commissionAmount: 15000 }),
    }));
    expect(gateway.emitStatusChanged).toHaveBeenCalledWith('ord-1', 'COMPLETED', expect.anything());
    expect(gateway.emitWalletUpdated).toHaveBeenCalledWith('w-1', { reason: 'order_commission', orderId: 'ord-1' });
  });

  it('still rejects direct settlement before work completion (IN_PROGRESS)', async () => {
    const tx = {
      $queryRaw: jest.fn(async () => []),
      user: { findUnique: jest.fn(async () => ({ id: 'cust-1', role: 'CUSTOMER', status: 'ACTIVE' })) },
      order: { findUnique: jest.fn(async () => ({ id: 'ord-2', customerId: 'cust-1', workerId: 'w-1', status: 'IN_PROGRESS', images: [], payment: null })) },
    };
    const prisma = { $transaction: jest.fn(async (fn) => fn(tx)) };
    const workflow = new OrderWorkflowService(prisma, { emitStatusChanged: jest.fn() });

    await expect(workflow.transition('ord-2', 'cust-1', 'COMPLETED', { directPayment: 'CASH' })).rejects.toThrow(ConflictException);
  });
});
