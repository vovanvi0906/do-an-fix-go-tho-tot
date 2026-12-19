import { orderMatchingDeadline, WORKER_OFFER_WINDOW_MS } from './worker-offer-window';
import { releaseVoucher } from '../vouchers/voucher.domain';

export const MATCHING_EXPIRED_REASON = 'Hết thời hạn tìm thợ nhưng chưa có thợ nhận đơn. Vui lòng tạo yêu cầu mới hoặc chọn lịch khác.';
const SEARCHING = ['SEARCHING_WORKER', 'SEARCHING'];

export async function expireOrderMatching(ctx, orderId, now = Date.now()) {
  const expired = await ctx.prisma.$transaction(async tx => {
    // Same order lock used by acceptance. A matched order must never expire.
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`;
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order || order.workerId || !SEARCHING.includes(order.status)) return false;
    const deadline = orderMatchingDeadline(order);
    if (deadline === null || deadline > now) return false;
    await tx.order.update({ where: { id: orderId }, data: {
      status: 'CANCELLED', cancelledBy: 'SYSTEM', cancellationReason: MATCHING_EXPIRED_REASON,
    } });
    await releaseVoucher(tx, orderId);
    await tx.orderStatusHistory.create({ data: { orderId, status: 'CANCELLED', note: MATCHING_EXPIRED_REASON } });
    return true;
  });
  if (expired) {
    ctx.ordersGateway?.emitNoWorkerFound(orderId, { expired: true, message: MATCHING_EXPIRED_REASON });
    ctx.ordersGateway?.emitStatusChanged(orderId, 'CANCELLED');
  }
  return expired;
}

// Durable DB state is authoritative if Redis or the server was unavailable.
export async function reconcileExpiredMatching(ctx) {
  if (ctx.expirySweepRunning) return;
  ctx.expirySweepRunning = true;
  try {
    const now = new Date();
    const orders = await ctx.prisma.order.findMany({
      where: { workerId: null, status: { in: SEARCHING }, OR: [
        { scheduledAt: null, createdAt: { lte: new Date(now.getTime() - WORKER_OFFER_WINDOW_MS) } },
        { scheduledAt: { lte: now } },
      ] }, select: { id: true }, take: 100, orderBy: { createdAt: 'asc' },
    });
    for (const order of orders) await expireOrderMatching(ctx, order.id, now.getTime());
  } finally { ctx.expirySweepRunning = false; }
}
