import { expireOrderMatching, MATCHING_EXPIRED_REASON, reconcileExpiredMatching } from './order-matching-expiry';
import { orderMatchingDeadline, workerOfferExpiresAt } from './worker-offer-window';
import { OrderWorkflowService } from './order-workflow.service';
import { OrderQueueService } from './order-queue.service';
import { OrderGateway } from './orders.gateway';

const now = Date.parse('2026-12-16T13:00:00Z');
const instant = { id: 'o1', status: 'SEARCHING_WORKER', workerId: null, createdAt: new Date(now - 86400000), scheduledAt: null };
function setup(order = instant) {
  const tx = {
    $queryRaw: jest.fn(),
    order: { findUnique: jest.fn(async () => order), update: jest.fn(async ({ data }) => { Object.assign(order, data); return order; }), findMany: jest.fn(async () => [{ id: 'o1' }]) },
    orderStatusHistory: { create: jest.fn() },
    voucherRedemption: { findUnique: jest.fn(async () => null) },
  };
  const ctx = { prisma: { ...tx, $transaction: fn => fn(tx) }, ordersGateway: { emitNoWorkerFound: jest.fn(), emitStatusChanged: jest.fn() } };
  return { ctx, tx };
}
it('keeps instant orders valid for exactly 24 hours and scheduled orders until the appointment', () => {
  expect(orderMatchingDeadline(instant)).toBe(now);
  expect(workerOfferExpiresAt(instant, now - 1)).not.toBeNull();
  expect(workerOfferExpiresAt(instant, now)).toBeNull();
  const scheduled = { ...instant, createdAt: new Date(now - 3 * 86400000), scheduledAt: new Date(now + 3600000) };
  expect(orderMatchingDeadline(scheduled)).toBe(now + 3600000);
  expect(workerOfferExpiresAt(scheduled, now)).not.toBeNull();
  expect(workerOfferExpiresAt(scheduled, now + 3600000)).toBeNull();
});
it('expires once under an order lock, persists a customer-visible reason and notifies after commit', async () => {
  const { ctx, tx } = setup({ ...instant });
  expect(await expireOrderMatching(ctx, 'o1', now)).toBe(true);
  expect(await expireOrderMatching(ctx, 'o1', now)).toBe(false);
  expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
  expect(tx.order.update).toHaveBeenCalledTimes(1);
  expect(tx.order.update).toHaveBeenCalledWith({ where: { id: 'o1' }, data: { status: 'CANCELLED', cancelledBy: 'SYSTEM', cancellationReason: MATCHING_EXPIRED_REASON } });
  expect(tx.orderStatusHistory.create).toHaveBeenCalledTimes(1);
  expect(ctx.ordersGateway.emitNoWorkerFound).toHaveBeenCalledTimes(1);
  expect(ctx.ordersGateway.emitNoWorkerFound).toHaveBeenCalledWith('o1', { expired: true, message: MATCHING_EXPIRED_REASON });
});
it.each([
  { ...instant, workerId: 'w1', status: 'MATCHED' },
  { ...instant, status: 'CANCELLED' },
  { ...instant, scheduledAt: new Date(now + 3600000) },
  { ...instant, createdAt: new Date(now - 3600000) },
])('does not expire a matched, cancelled, rescheduled or still valid order', async order => {
  const { ctx, tx } = setup(order);
  expect(await expireOrderMatching(ctx, 'o1', now)).toBe(false);
  expect(tx.order.update).not.toHaveBeenCalled();
  expect(ctx.ordersGateway.emitNoWorkerFound).not.toHaveBeenCalled();
});
it('releases a reserved voucher when search expires', async () => {
  const { ctx, tx } = setup({ ...instant });
  tx.voucherRedemption.findUnique.mockResolvedValue({ id: 'r1', voucherId: 'v1' });
  tx.voucherRedemption.updateMany = jest.fn(async () => ({ count: 1 }));
  tx.voucher = { update: jest.fn() };
  await expireOrderMatching(ctx, 'o1', now);
  expect(tx.voucher.update).toHaveBeenCalledWith({ where: { id: 'v1' }, data: { usedCount: { decrement: 1 } } });
});
it('recovers expired orders from the database after a server or Redis outage', async () => {
  const { ctx, tx } = setup({ ...instant, createdAt: new Date(Date.now() - 2 * 86400000) });
  await reconcileExpiredMatching(ctx);
  expect(tx.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ workerId: null, OR: expect.any(Array) }) }));
  expect(tx.order.update).toHaveBeenCalledTimes(1);
  expect(ctx.expirySweepRunning).toBe(false);
});

it('rejects acceptance of an expired order even before the expiry worker runs', async () => {
  const tx = { $queryRaw: jest.fn(), order: { findUnique: jest.fn(async () => ({ ...instant, createdAt: new Date(Date.now() - 2 * 86400000) })), updateMany: jest.fn() } };
  const workflow = new OrderWorkflowService({ $transaction: fn => fn(tx) }, {});
  workflow.actor = jest.fn(async () => ({ role: 'WORKER', workerProfile: { id: 'w1' } }));
  await expect(workflow.transition('o1', 'u1', 'MATCHED')).rejects.toThrow('ORDER_MATCHING_EXPIRED');
  expect(tx.order.updateMany).not.toHaveBeenCalled();
});

it('schedules expiry at the appointment, and tolerates Redis failure after order commit', async () => {
  const queue = Object.create(OrderQueueService.prototype);
  queue.queue = { add: jest.fn(async () => {}) };
  const scheduledAt = new Date(Date.now() + 3600000);
  await queue.scheduleMatchingExpiry({ ...instant, scheduledAt });
  expect(queue.queue.add).toHaveBeenCalledWith('expire-order-matching', { orderId: 'o1' }, expect.objectContaining({ jobId: `expiry-o1-${scheduledAt.getTime()}`, delay: expect.any(Number) }));
  queue.queue.add.mockRejectedValueOnce(new Error('Redis unavailable'));
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
  await expect(queue.scheduleMatchingExpiry({ ...instant, scheduledAt })).resolves.toBeUndefined();
  warning.mockRestore();
});

it('emits expiry and cancelled status events without requiring location data', () => {
  const emit = jest.fn();
  const gateway = Object.assign(Object.create(OrderGateway.prototype), { server: { to: jest.fn(() => ({ emit })) }, logger: { log: jest.fn() } });
  gateway.emitNoWorkerFound('o1', { expired: true, message: MATCHING_EXPIRED_REASON });
  gateway.emitStatusChanged('o1', 'CANCELLED');
  expect(emit).toHaveBeenCalledWith('order:no_worker_found', expect.objectContaining({ expired: true, message: MATCHING_EXPIRED_REASON }));
  expect(emit).toHaveBeenCalledWith('order:status_changed', expect.objectContaining({ orderId: 'o1', status: 'CANCELLED' }));
});
