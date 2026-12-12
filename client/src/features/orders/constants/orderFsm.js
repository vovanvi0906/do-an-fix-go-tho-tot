export const ORDER_STATUS_META = {
  PENDING_AI: { label: 'Chờ AI', tone: 'neutral' },
  AWAITING_CONFIRM: { label: 'Chờ xác nhận', tone: 'warning' },
  CREATED: { label: 'Mới tạo', tone: 'neutral' },
  SEARCHING_WORKER: { label: 'Đang tìm thợ', tone: 'warning' },
  SEARCHING: { label: 'Đang tìm thợ', tone: 'warning' },
  MATCHED: { label: 'Đã khớp thợ', tone: 'info' },
  ASSIGNED: { label: 'Đã gán thợ', tone: 'info' },
  WORKER_EN_ROUTE: { label: 'Thợ đang đến', tone: 'info' },
  WORKER_ARRIVING: { label: 'Thợ đang đến', tone: 'info' },
  ARRIVED: { label: 'Thợ đã đến', tone: 'info' },
  IN_PROGRESS: { label: 'Đang thực hiện', tone: 'indigo' },
  AWAITING_ACCEPTANCE: { label: 'Chờ nghiệm thu', tone: 'warning' },
  AWAITING_CONFIRMATION: { label: 'Chờ nghiệm thu', tone: 'warning' },
  AWAITING_PAYMENT: { label: 'Chờ thanh toán', tone: 'warning' },
  DISPUTED: { label: 'Đang tranh chấp', tone: 'danger' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success' },
  PAID: { label: 'Hoàn thành', tone: 'success' },
  CANCELLED: { label: 'Đã hủy', tone: 'danger' },
};

const ALIASES = {
  SEARCHING: 'SEARCHING_WORKER',
  ASSIGNED: 'MATCHED',
  WORKER_ARRIVING: 'WORKER_EN_ROUTE',
  AWAITING_CONFIRMATION: 'AWAITING_ACCEPTANCE',
  PAID: 'COMPLETED',
};

export const VALID_ORDER_TRANSITIONS = {
  PENDING_AI: ['AWAITING_CONFIRM', 'CANCELLED'],
  AWAITING_CONFIRM: ['SEARCHING_WORKER', 'CANCELLED'],
  CREATED: ['SEARCHING_WORKER', 'CANCELLED'],
  SEARCHING_WORKER: ['MATCHED', 'CANCELLED'],
  MATCHED: ['WORKER_EN_ROUTE', 'CANCELLED'],
  WORKER_EN_ROUTE: ['ARRIVED', 'CANCELLED'],
  ARRIVED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['AWAITING_ACCEPTANCE', 'CANCELLED'],
  AWAITING_ACCEPTANCE: ['AWAITING_PAYMENT', 'DISPUTED', 'COMPLETED'],
  AWAITING_PAYMENT: ['COMPLETED', 'DISPUTED'],
  DISPUTED: [],
  COMPLETED: [],
  CANCELLED: [],
};

export function getAllowedNextStatuses(status) {
  const norm = ALIASES[status] || status;
  return VALID_ORDER_TRANSITIONS[norm] || [];
}

export function effectiveOrderPrice(order) {
  if (!order) return 0;
  return Number(order.finalPrice ?? order.totalPrice ?? order.estimatedPrice ?? 0);
}
