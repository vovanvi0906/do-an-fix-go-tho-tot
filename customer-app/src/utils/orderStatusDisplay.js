// Display-only mapping, verified against server/modules/orders/constants/order-status.js.
// This module never grants an action, writes an enum, or infers payment settlement.
const statuses = Object.freeze({
  PENDING_AI: ['Chờ phân tích ảnh', 'neutral'], AWAITING_CONFIRM: ['Chờ xác nhận', 'warning'],
  CREATED: ['Mới tạo', 'neutral'], SEARCHING_WORKER: ['Đang tìm thợ', 'info'],
  MATCHED: ['Đã nhận đơn', 'info'], WORKER_EN_ROUTE: ['Thợ đang di chuyển', 'info'],
  ARRIVED: ['Thợ đã đến nơi', 'info'], IN_PROGRESS: ['Đang thực hiện', 'info'],
  AWAITING_ACCEPTANCE: ['Chờ nghiệm thu', 'warning'], AWAITING_PAYMENT: ['Chờ thanh toán', 'warning'],
  COMPLETED: ['Hoàn thành', 'success'], CANCELLED: ['Đã hủy', 'neutral'],
  DISPUTED: ['Đang xử lý khiếu nại', 'danger'],
});
const aliases = Object.freeze({ SEARCHING: 'SEARCHING_WORKER', ASSIGNED: 'MATCHED',
  WORKER_ARRIVING: 'WORKER_EN_ROUTE', AWAITING_CONFIRMATION: 'AWAITING_ACCEPTANCE', PAID: 'COMPLETED' });
export function getOrderStatusDisplay(status) {
  const key = Object.hasOwn(aliases, status) ? aliases[status] : status;
  const [label, tone] = Object.hasOwn(statuses, key) ? statuses[key] : ['Chưa xác định', 'neutral'];
  return { label, tone };
}
export const orderStatusLabels = Object.freeze(Object.fromEntries(
  [...Object.keys(statuses), ...Object.keys(aliases)].map(key => [key, getOrderStatusDisplay(key).label])
));
