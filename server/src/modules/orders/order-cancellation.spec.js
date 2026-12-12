import { cancellationPolicy } from './cancellation-policy';
import { OrderWorkflowService } from './order-workflow.service';
import { OrdersService } from './orders.service';

function setup(role = 'CUSTOMER', status = 'MATCHED', actorId) {
  let row = { id: 'order-1', customerId: 'customer-1', workerId: 'worker-1', status, estimatedPrice: 100000, updatedAt: new Date(), images: [], payment: null };
  const actor = { id: actorId || (role === 'WORKER' ? 'worker-user' : 'customer-1'), role, status: 'ACTIVE', workerProfile: role === 'WORKER' ? { id: 'worker-1' } : null };
  const tx = {
    $queryRaw: jest.fn(async () => []),
    user: { findUnique: jest.fn(async () => actor) },
    order: {
      findUnique: jest.fn(async () => row),
      updateMany: jest.fn(async ({ data }) => { row = { ...row, ...data }; return { count: 1 }; }),
    },
    orderStatusHistory: { create: jest.fn(async () => ({})) },
    voucherRedemption: { findUnique: jest.fn(async () => ({ id: 'redemption-1', voucherId: 'voucher-1', releasedAt: null })), updateMany: jest.fn(async () => ({ count: 1 })) },
    voucher: { update: jest.fn(async () => ({})) },
  };
  const gateway = { emitStatusChanged: jest.fn() };
  const workflow = new OrderWorkflowService({ $transaction: async fn => fn(tx) }, gateway);
  return { tx, gateway, workflow };
}
it.each(['PENDING_AI', 'AWAITING_CONFIRM', 'CREATED', 'SEARCHING', 'SEARCHING_WORKER'])('offers free cancellation before assignment (%s)', status => {
  expect(cancellationPolicy({ status, estimatedPrice: 100000 })).toEqual({ allowed: true, fee: 0 });
});
it.each(['MATCHED', 'ASSIGNED', 'WORKER_EN_ROUTE', 'WORKER_ARRIVING', 'ARRIVED', 'IN_PROGRESS'])('offers the existing 20 percent fee (%s)', status => {
  expect(cancellationPolicy({ status, estimatedPrice: 100000 })).toEqual({ allowed: true, fee: 20000 });
});
it.each(['AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION', 'AWAITING_PAYMENT', 'DISPUTED', 'COMPLETED', 'PAID', 'CANCELLED', 'UNKNOWN'])('does not offer cancellation for %s', status => {
  expect(cancellationPolicy({ status })).toEqual({ allowed: false, fee: null });
});
it.each(['CUSTOMER', 'WORKER'])('allows the assigned %s to cancel and broadcasts after confirmation', async role => {
  const { workflow, tx, gateway } = setup(role);
  const result = await workflow.transition('order-1', role === 'WORKER' ? 'worker-user' : 'customer-1', 'CANCELLED', { reason: 'Thay đổi kế hoạch', chargeCancellationFee: true, expectedCancellationFee: 20000 });
  expect(result).toMatchObject({ success: true, changed: true, cancellationFee: 20000, order: { status: 'CANCELLED', cancelledBy: role === 'WORKER' ? 'worker-user' : 'customer-1' } });
  expect(tx.orderStatusHistory.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'CANCELLED', note: 'Thay đổi kế hoạch' }) }));
  expect(tx.voucher.update).toHaveBeenCalledWith({ where: { id: 'voucher-1' }, data: { usedCount: { decrement: 1 } } });
  expect(gateway.emitStatusChanged).toHaveBeenCalledTimes(1);
  const again = await workflow.transition('order-1', role === 'WORKER' ? 'worker-user' : 'customer-1', 'CANCELLED', { reason: 'Thử lại', chargeCancellationFee: true });
  expect(again.changed).toBe(false);
  expect(again.cancellationFee).toBe(20000);
  expect(tx.order.updateMany).toHaveBeenCalledTimes(1);
  expect(tx.voucher.update).toHaveBeenCalledTimes(1);
  expect(gateway.emitStatusChanged).toHaveBeenCalledTimes(1);
});
it('rejects cancellation if the fee changed since confirmation was shown', async () => {
  const { workflow, tx, gateway } = setup();
  await expect(workflow.transition('order-1', 'customer-1', 'CANCELLED', { reason: 'Hủy', chargeCancellationFee: true, expectedCancellationFee: 0 })).rejects.toThrow('CANCELLATION_FEE_CHANGED');
  expect(tx.order.updateMany).not.toHaveBeenCalled(); expect(gateway.emitStatusChanged).not.toHaveBeenCalled();
});
it('rejects another customer without changing the order', async () => {
  const { workflow, tx } = setup('CUSTOMER', 'MATCHED', 'other-customer');
  await expect(workflow.transition('order-1', 'other-customer', 'CANCELLED', { reason: 'Hủy' })).rejects.toThrow('ORDER_ACCESS_DENIED');
  expect(tx.order.updateMany).not.toHaveBeenCalled();
});
it('rejects an unassigned worker', async () => {
  const { workflow, tx } = setup('WORKER');
  tx.user.findUnique.mockResolvedValue({ id: 'other-worker-user', role: 'WORKER', status: 'ACTIVE', workerProfile: { id: 'other-worker' } });
  await expect(workflow.transition('order-1', 'other-worker-user', 'CANCELLED', { reason: 'Hủy' })).rejects.toThrow('ORDER_ACCESS_DENIED');
  expect(tx.order.updateMany).not.toHaveBeenCalled();
});
it.each(['AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT', 'COMPLETED', 'DISPUTED'])('rejects direct cancellation at %s', async status => {
  const { workflow, tx } = setup('CUSTOMER', status);
  await expect(workflow.transition('order-1', 'customer-1', 'CANCELLED', { reason: 'Hủy' })).rejects.toThrow('INVALID_TRANSITION');
  expect(tx.order.updateMany).not.toHaveBeenCalled();
});
it('requires a nonblank cancellation reason', async () => {
  const { workflow } = setup();
  await expect(workflow.transition('order-1', 'customer-1', 'CANCELLED', { reason: '   ' })).rejects.toThrow('CANCELLATION_REASON_REQUIRED');
});
it('exposes cancellation policy in the authorized order detail snapshot', async () => {
  const order = { id: 'order-1', customerId: 'customer-1', status: 'MATCHED', estimatedPrice: 100000 };
  const workflow = { access: jest.fn(async () => ({ actor: { role: 'CUSTOMER' } })) };
  const service = new OrdersService({}, workflow, {}, { order: { findUnique: async () => order } }, {}, {}, {}, {}, {});
  await expect(service.getOrderById('order-1', 'customer-1')).resolves.toMatchObject({ cancellation: { allowed: true, fee: 20000 } });
});
