import { normalizeOrderStatus, VALID_STATUS_TRANSITIONS } from './constants/order-status';

// Match the existing cancellation fee contract; no wallet deduction is introduced here.
export function cancellationPolicy(order) {
  const status = normalizeOrderStatus(order.status);
  const allowed = VALID_STATUS_TRANSITIONS[status]?.includes('CANCELLED') === true;
  const free = ['PENDING_AI', 'AWAITING_CONFIRM', 'CREATED', 'SEARCHING_WORKER'].includes(status);
  return {
    allowed,
    fee: allowed ? (free ? 0 : Math.round(Number(order.estimatedPrice ?? 150000) * 0.2)) : null,
  };
}
