import { getWorkerOffers } from './worker-offers';
function setup() {
  const ctx = {
    orderWorkflowService: { actor: jest.fn(async () => ({ role: 'WORKER' })) },
    prisma: {
      workerProfile: { findUnique: jest.fn(async () => ({ id: 'worker-1', isOnline: true, approvalStatus: 'APPROVED' })) },
      order: {
        findFirst: jest.fn(async () => null),
        findMany: jest.fn(async () => [{ id: 'offer-1', service: { name: 'Sửa điện' }, estimatedPrice: 100000 }]),
        findUnique: jest.fn(async () => ({ status: 'SEARCHING_WORKER', workerId: null })),
      },
    },
    matchNearbyWorkers: jest.fn(async () => [{ workerId: 'worker-1' }]),
  };
  return ctx;
}
it('recovers an open eligible offer with its price', async () => {
  const ctx = setup();
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([expect.objectContaining({ orderId: 'offer-1', totalPrice: 100000 })]);
  expect(ctx.matchNearbyWorkers).toHaveBeenCalledWith('offer-1', 5);
});
it('does not expose offers to a customer', async () => {
  const ctx = setup(); ctx.orderWorkflowService.actor.mockResolvedValue({ role: 'CUSTOMER' });
  await expect(getWorkerOffers(ctx, 'user-1')).rejects.toThrow('WORKER_REQUIRED');
  expect(ctx.prisma.order.findMany).not.toHaveBeenCalled();
});
it('does not offer new work to a busy worker', async () => {
  const ctx = setup(); ctx.prisma.order.findFirst.mockResolvedValue({ id: 'active-order' });
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([]);
  expect(ctx.matchNearbyWorkers).not.toHaveBeenCalled();
});
it('does not offer orders rejected by service, balance or distance matching', async () => {
  const ctx = setup(); ctx.matchNearbyWorkers.mockResolvedValue([]);
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([]);
});
it('excludes an order assigned while recovery was in flight', async () => {
  const ctx = setup(); ctx.prisma.order.findUnique.mockResolvedValue({ status: 'MATCHED', workerId: 'other' });
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([]);
});
