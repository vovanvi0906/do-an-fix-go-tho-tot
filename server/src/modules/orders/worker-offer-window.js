export const WORKER_OFFER_WINDOW_MS = 24 * 60 * 60 * 1000;

export function orderMatchingDeadline(order) {
  const created = new Date(order.createdAt).getTime();
  const deadline = order.scheduledAt ? new Date(order.scheduledAt).getTime() : created + WORKER_OFFER_WINDOW_MS;
  return Number.isFinite(created) && Number.isFinite(deadline) ? deadline : null;
}

export function workerOfferWindowWhere(now = new Date()) {
  const range = { gte: new Date(now.getTime() - WORKER_OFFER_WINDOW_MS), lte: now };
  return { OR: [
    { scheduledAt: null, createdAt: range },
    { createdAt: { lte: now }, scheduledAt: { gt: now } },
  ] };
}

export function workerOfferExpiresAt(order, now = Date.now()) {
  const start = new Date(order.createdAt).getTime();
  const expires = orderMatchingDeadline(order);
  return Number.isFinite(start) && start <= now && expires > now ? new Date(expires).toISOString() : null;
}
