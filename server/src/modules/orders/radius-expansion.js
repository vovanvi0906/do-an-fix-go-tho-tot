// Radius expansion dispatch. Reuses the existing matcher (OrdersService.matchNearbyWorkers, which
// already applies online/approval/GPS/service-eligibility rules) and the existing socket broadcast.
const SEARCHING = ['SEARCHING_WORKER', 'SEARCHING'];
import { workerOfferExpiresAt } from './worker-offer-window';
const isOpen = (order) =>
  Boolean(order && SEARCHING.includes(order.status) && !order.workerId && workerOfferExpiresAt(order));

export async function expandOrderSearch(ctx, orderId, fromKm, toKm) {
  const order = await ctx.prisma.order.findUnique({
    where: { id: orderId },
    include: { service: true },
  });
  if (!isOpen(order)) return { notified: [], skipped: 'ORDER_NOT_SEARCHING' };
  // Only the ring (fromKm, toKm]: workers inside fromKm already received this order.
  const workers = await ctx.matchNearbyWorkers(orderId, toKm, fromKm);
  // Re-check right before emitting so an order accepted/cancelled meanwhile is not re-broadcast.
  // A popup that still races an accept is safe: acceptance is serialized with FOR UPDATE.
  const fresh = await ctx.prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, workerId: true, createdAt: true, scheduledAt: true },
  });
  if (!isOpen(fresh)) return { notified: [], skipped: 'ORDER_NOT_SEARCHING' };
  if (workers.length) {
    // Expansion is not a new order for admins: worker popups only, no duplicate "order.created".
    ctx.ordersGateway.broadcastNewOrderToWorkers(workers, order, {
      notifyAdmins: false,
    });
  }
  return { notified: workers.map((w) => w.workerId) };
}
