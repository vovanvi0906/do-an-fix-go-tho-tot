import { getWorkerOffers } from './worker-offers';
function setup() {
  const ctx = {
    orderWorkflowService: { actor: jest.fn(async () => ({ role: 'WORKER' })) },
    prisma: {
      workerProfile: { findUnique: jest.fn(async () => ({ id: 'worker-1', isOnline: true, approvalStatus: 'APPROVED' })) },
      order: {
        findFirst: jest.fn(async () => null),
        findMany: jest.fn(async () => [{ id: 'offer-1', createdAt: new Date(), service: { name: 'Sửa điện' }, estimatedPrice: 100000 }]),
        findUnique: jest.fn(async () => ({ status: 'SEARCHING_WORKER', workerId: null, createdAt: new Date() })),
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

it('never recovers days-old searching orders as new offers', async () => {
  const ctx = setup();
  ctx.prisma.order.findMany.mockResolvedValue([{ id: 'old', createdAt: new Date(Date.now() - 14 * 86400000) }]);
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([]);
  expect(ctx.matchNearbyWorkers).not.toHaveBeenCalled();
  expect(ctx.prisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ OR: expect.arrayContaining([
      { scheduledAt: null, createdAt: { gte: expect.any(Date), lte: expect.any(Date) } },
    ]) }),
  }));
});

it('does not recover an offer that expires or is rescheduled during matching', async () => {
  const ctx = setup();
  ctx.prisma.order.findUnique.mockResolvedValue({ status: 'SEARCHING_WORKER', workerId: null, createdAt: new Date(Date.now() - 25 * 3600000) });
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([]);
  ctx.prisma.order.findUnique.mockResolvedValue({ status: 'SEARCHING_WORKER', workerId: null, createdAt: new Date(), scheduledAt: new Date(Date.now() - 60000) });
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([]);
});

it('recovers a scheduled order only during its scheduled search window', async () => {
  const ctx = setup();
  const order = { id: 'scheduled', createdAt: new Date(Date.now() - 86400000), scheduledAt: new Date(Date.now() + 3600000), status: 'SEARCHING_WORKER', workerId: null };
  ctx.prisma.order.findMany.mockResolvedValue([order]);
  ctx.prisma.order.findUnique.mockResolvedValue(order);
  expect(await getWorkerOffers(ctx, 'user-1')).toEqual([expect.objectContaining({ orderId: 'scheduled', countdownSeconds: 30, expiresAt: expect.any(String) })]);
});
