import { OrdersService } from './orders.service';

function setup() {
  const prisma = {
    workerProfile: { findUnique: jest.fn(async () => ({ id: 'worker-1' })) },
    order: { count: jest.fn(async () => 21), findMany: jest.fn(async () => []) },
  };
  const workflow = { actor: jest.fn(async () => ({ role: 'WORKER' })) };
  return { prisma, service: new OrdersService({}, workflow, {}, prisma, {}, {}, {}, {}, {}) };
}
it('filters dates and worker before counting and paginating newest orders', async () => {
  const { prisma, service } = setup();
  await service.getMyOrders('user-1', 'WORKER', { page: 2, limit: 20, fromDate: '2026-12-03T17:00:00Z', toDate: '2026-12-04T17:00:00Z' });
  const where = { workerId: 'worker-1', createdAt: { gte: new Date('2026-12-03T17:00:00Z'), lt: new Date('2026-12-04T17:00:00Z') } };
  expect(prisma.order.count).toHaveBeenCalledWith({ where });
  expect(prisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 20, take: 20, orderBy: { createdAt: 'desc' } }));
});
it.each([{ fromDate: 'invalid' }, { fromDate: '2026-12-05', toDate: '2026-12-04' }])('rejects invalid ranges %j', async query => {
  const { prisma, service } = setup();
  await expect(service.getMyOrders('user-1', 'WORKER', query)).rejects.toThrow('Khoảng ngày không hợp lệ');
  expect(prisma.order.findMany).not.toHaveBeenCalled();
});
