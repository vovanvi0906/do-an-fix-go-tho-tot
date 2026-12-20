import { OrderGateway } from './orders.gateway';
import { OrdersService } from './orders.service';

describe('Order matched notifications without a GPS sample', () => {
  const now = new Date('2026-12-20T10:00:00Z');
  const worker = {
    id: 'worker-1',
    fullName: 'Synthetic Worker',
    phone: '0000000000',
    avatarUrl: 'https://example.invalid/worker.png',
    ratingAvg: 4.8,
  };
  let gateway;
  let deliveries;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
    gateway = new OrderGateway({}, {}, {});
    deliveries = [];
    gateway.server = {
      to: (room) => ({
        emit: (event, payload) => deliveries.push({ room, event, payload }),
      }),
    };
    jest.spyOn(gateway.logger, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('delivers the existing payload and aliases to order and admin rooms', () => {
    gateway.emitOrderMatched('order-1', worker);

    expect(deliveries.map(({ room, event }) => [room, event])).toEqual([
      ['order:order-1', 'order:matched'],
      ['order:order-1', 'order.accepted'],
      ['order:order-1', 'order.matched'],
      ['admin_orders_room', 'order:matched'],
      ['admin_orders_room', 'order.matched'],
    ]);
    for (const { payload } of deliveries) {
      expect(payload).toEqual({
        orderId: 'order-1',
        worker: {
          id: worker.id,
          fullName: worker.fullName,
          phone: worker.phone,
          avatarUrl: worker.avatarUrl,
          rating: worker.ratingAvg,
        },
        timestamp: now.toISOString(),
      });
    }
  });

  it.each([undefined, null, {}])(
    'retains existing display fallbacks for missing worker data: %p',
    (missingWorker) => {
      expect(() =>
        gateway.emitOrderMatched('order-1', missingWorker),
      ).not.toThrow();
      expect(deliveries).toHaveLength(5);
      expect(deliveries[0].payload.worker).toEqual({
        id: undefined,
        fullName: 'Kỹ thuật viên đối tác',
        phone: undefined,
        avatarUrl: undefined,
        rating: 5.0,
      });
    },
  );

  it('does not interpret unrelated, invalid GPS metadata as a capture', () => {
    gateway.emitOrderMatched('order-1', {
      ...worker,
      capturedAt: 'invalid-date',
      receivedAt: 'invalid-date',
      accuracy: -1,
    });
    expect(deliveries).toHaveLength(5);
    for (const { payload } of deliveries) {
      expect(payload.timestamp).toBe(now.toISOString());
      expect(payload).not.toHaveProperty('capturedAt');
      expect(payload).not.toHaveProperty('accuracy');
    }
  });

  it.each([undefined, null, '', 0])(
    'keeps the existing no-broadcast guard for an absent order ID: %p',
    (orderId) => {
      gateway.emitOrderMatched(orderId, worker);
      expect(deliveries).toHaveLength(0);
    },
  );

  it('keeps the nested phone and rating compatibility fallbacks', () => {
    gateway.emitOrderMatched('order-1', {
      id: worker.id,
      user: { phone: worker.phone },
      rating: 4.5,
    });
    expect(deliveries[0].payload.worker).toMatchObject({
      phone: worker.phone,
      rating: 4.5,
    });
  });

  it('does not fail when the Socket.IO server is unavailable', () => {
    gateway.server = undefined;
    expect(() => gateway.emitOrderMatched('order-1', worker)).not.toThrow();
    expect(deliveries).toHaveLength(0);
  });

  it('preserves the legacy emitOrderAccepted entry point', () => {
    gateway.emitOrderAccepted({ id: 'order-1' }, worker);
    expect(deliveries).toHaveLength(5);
    expect(deliveries[0].payload.orderId).toBe('order-1');
  });

  it.each([true, false])(
    'acceptOrder broadcasts exactly when the workflow changed: %p',
    async (changed) => {
      const result = { changed, order: { id: 'order-1', status: 'MATCHED' } };
      const workflow = { transition: jest.fn().mockResolvedValue(result) };
      const prisma = {
        workerProfile: { findUnique: jest.fn().mockResolvedValue(worker) },
      };
      const service = new OrdersService({}, workflow, {}, prisma, gateway);
      const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});

      await expect(service.acceptOrder('order-1', 'worker-user')).resolves.toBe(
        result,
      );
      expect(workflow.transition).toHaveBeenCalledWith(
        'order-1',
        'worker-user',
        'MATCHED',
      );
      expect(deliveries).toHaveLength(changed ? 5 : 0);
      expect(prisma.workerProfile.findUnique).toHaveBeenCalledTimes(
        changed ? 1 : 0,
      );
      expect(warning).not.toHaveBeenCalled();
    },
  );
});
