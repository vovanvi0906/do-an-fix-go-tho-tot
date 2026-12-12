import { lightColors } from '../theme/palettes';
import { getOrderStatusDisplay, orderStatusLabels } from './orderStatusDisplay';
const actions = {
  MATCHED: 'Bắt đầu di chuyển', WORKER_EN_ROUTE: 'Xác nhận đã đến',
  ARRIVED: 'Xác thực & Bắt đầu', IN_PROGRESS: 'Hoàn tất công việc',
  AWAITING_ACCEPTANCE: 'Xem trạng thái nghiệm thu', AWAITING_PAYMENT: 'Xem trạng thái thanh toán',
};
const displayMeta = status => {
  const { label, tone } = getOrderStatusDisplay(status);
  return { label, actionLabel: actions[status] || 'Xem chi tiết',
    color: tone === 'neutral' ? lightColors.textSecondary : lightColors[tone],
    bg: tone === 'neutral' ? lightColors.disabledBg : lightColors[`${tone}Bg`],
    group: status === 'COMPLETED' ? 'completed' : status === 'CANCELLED' ? 'cancelled' : 'active' };
};
// Preserve existing filter grouping and CTA contracts; aliases here are display only.
export const ORDER_FSM_MAP = Object.fromEntries(Object.keys(orderStatusLabels).map(status => [status, displayMeta(status)]));
export function getOrderFsmMeta(status) { return displayMeta(status); }
