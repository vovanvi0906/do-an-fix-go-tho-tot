import { HealthController } from './health.controller';

test('readiness fails when database or Redis fails', async () => {
  const db = { $queryRaw: jest.fn().mockResolvedValue([{ value: 1 }]) };
  const redis = { getClient: () => ({ ping: () => Promise.reject(new Error('offline')) }) };
  await expect(new HealthController(db, redis).ready()).rejects.toThrow('Dependencies unavailable');
});

test('liveness and dependency readiness are distinct', async () => {
  const db = { $queryRaw: jest.fn().mockResolvedValue([{ value: 1 }]) };
  const redis = { getClient: () => ({ ping: () => Promise.resolve('PONG') }) };
  const health = new HealthController(db, redis);
  expect(health.check()).toEqual({ status: 'ok' });
  await expect(health.ready()).resolves.toEqual({ status: 'ready' });
});
