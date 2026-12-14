import { OrderGateway } from './orders.gateway';
it('broadcasts stored capture time and forwards to other instances without replacing it with reception time', async () => {
  const redis = { publish: jest.fn(async () => {}) };
  const gateway = new OrderGateway({ getClient: () => redis }, {}, {});
  const emit = jest.fn();
  gateway.server = { to: () => ({ emit }) };
  const point = {
    capturedAt: new Date('2026-12-12T00:00:00Z'),
    receivedAt: new Date('2026-12-12T00:00:02Z'),
    accuracy: 12,
  };
  gateway.emitWorkerLocationUpdate('o', 10.8, 106.7, point);
  expect(emit).toHaveBeenCalledWith(
    'worker:location_update',
    expect.objectContaining({
      capturedAt: point.capturedAt.toISOString(),
      timestamp: point.receivedAt.toISOString(),
      accuracy: 12,
    }),
  );
  expect(redis.publish).toHaveBeenCalledTimes(1);
  gateway.emitWorkerLocationUpdate('o', 10.8, 106.7, point, true);
  expect(redis.publish).toHaveBeenCalledTimes(1);
});
