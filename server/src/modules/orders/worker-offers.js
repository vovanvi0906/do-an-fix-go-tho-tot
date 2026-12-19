import { ForbiddenException } from '@nestjs/common';
import { WALLET_ACTIVE_ORDERS } from '../worker-wallet/wallet.domain';
import { workerOfferWindowWhere, workerOfferExpiresAt } from './worker-offer-window';

// Recover offers missed while a worker was disconnected or restoring their screen.
// Reuse the dispatch matcher so approval, service, balance and distance stay authoritative.
export async function getWorkerOffers(ctx, userId) {
  const actor = await ctx.orderWorkflowService.actor(ctx.prisma, userId);
  if (actor.role !== 'WORKER') throw new ForbiddenException('WORKER_REQUIRED');
  const worker = await ctx.prisma.workerProfile.findUnique({ where: { userId } });
  if (!worker?.isOnline || worker.approvalStatus !== 'APPROVED') return [];
  const busy = await ctx.prisma.order.findFirst({
    where: { workerId: worker.id, status: { in: WALLET_ACTIVE_ORDERS } },
    select: { id: true },
  });
  if (busy) return [];
  const orders = await ctx.prisma.order.findMany({
    where: { workerId: null, status: { in: ['SEARCHING_WORKER', 'SEARCHING'] }, ...workerOfferWindowWhere() },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { service: true },
  });
  for (const order of orders) {
    if (!workerOfferExpiresAt(order)) continue;
    const workers = await ctx.matchNearbyWorkers(order.id, 5);
    if (!workers.some(candidate => candidate.workerId === worker.id)) continue;
    const fresh = await ctx.prisma.order.findUnique({ where: { id: order.id }, select: { status: true, workerId: true, createdAt: true, scheduledAt: true } });
    if (!fresh || fresh.workerId || !['SEARCHING_WORKER', 'SEARCHING'].includes(fresh.status)) continue;
    const expiresAt = workerOfferExpiresAt(fresh);
    if (!expiresAt) continue;
    return [{ orderId: order.id, service: order.service, addressText: order.addressText,
      totalPrice: order.finalPrice ?? order.estimatedPrice, createdAt: fresh.createdAt, scheduledAt: fresh.scheduledAt,
      expiresAt, countdownSeconds: Math.min(30, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000)) }];
  }
  return [];
}
