import { OrdersService } from './orders.service';
import { OrderQueueService } from './order-queue.service';

// SVC-FIX-01: the queue must receive a working expansion handler from OrdersService
// (previously it called a non-existent gateway method and silently skipped).
describe('radius expansion wiring', () => {
  it('OrdersService injects a handler that dispatches the ring via the matcher', async () => {
    const queue = Object.create(OrderQueueService.prototype);
    queue.setGateway = jest.fn();
    const gateway = { broadcastNewOrderToWorkers: jest.fn() };
    const order = { createdAt: new Date(), id: 'o1', status: 'SEARCHING_WORKER', workerId: null };
    const prisma = { order: { findUnique: jest.fn(async () => order) } };
    const service = new OrdersService(
      null,
      null,
      null,
      prisma,
      gateway,
      null,
      null,
      queue,
      null,
    );
    expect(typeof queue.expansionHandler).toBe('function');
    service.matchNearbyWorkers = jest.fn(async () => [{ workerId: 'w-ring' }]);
    await expect(queue.expansionHandler('o1', 5, 7)).resolves.toEqual({
      notified: ['w-ring'],
    });
    expect(service.matchNearbyWorkers).toHaveBeenCalledWith('o1', 7, 5);
    expect(gateway.broadcastNewOrderToWorkers).toHaveBeenCalledWith(
      [{ workerId: 'w-ring' }],
      order,
      { notifyAdmins: false },
    );
  });

  it('processJob does not dispatch or reschedule for an order that is no longer searching', async () => {
    const queue = Object.assign(Object.create(OrderQueueService.prototype), {
      queue: null,
      prisma: {
        order: {
          findUnique: jest.fn(async () => ({
            id: 'o1',
            status: 'MATCHED',
            workerId: 'w',
          })),
        },
        orderStatusHistory: { create: jest.fn() },
      },
    });
    queue.setExpansionHandler(jest.fn());
    await queue.processJob({
      data: { orderId: 'o1', attempt: 1, currentRadius: 5 },
    });
    expect(queue.expansionHandler).not.toHaveBeenCalled();
    expect(queue.prisma.orderStatusHistory.create).not.toHaveBeenCalled();
  });
});
