/**
 * Shared FSM mapping for Worker order statuses and primary actions.
 */
export const ORDER_FSM_MAP = {
  MATCHED: {
    label: 'Đã nhận đơn',
    actionLabel: 'Bắt đầu di chuyển',
    color: '#0284C7',
    bg: '#E0F2FE',
    group: 'active',
  },
  WORKER_EN_ROUTE: {
    label: 'Đang di chuyển',
    actionLabel: 'Xác nhận đã đến',
    color: '#0284C7',
    bg: '#E0F2FE',
    group: 'active',
  },
  ARRIVED: {
    label: 'Đã đến nơi',
    actionLabel: 'Xác thực & Bắt đầu',
    color: '#C48B32',
    bg: '#FEF3C7',
    group: 'active',
  },
  IN_PROGRESS: {
    label: 'Đang thực hiện',
    actionLabel: 'Hoàn tất công việc',
    color: '#328475',
    bg: '#E3F0E8',
    group: 'active',
  },
  AWAITING_ACCEPTANCE: {
    label: 'Chờ nghiệm thu',
    actionLabel: 'Xem trạng thái nghiệm thu',
    color: '#7C3AED',
    bg: '#EDE9FE',
    group: 'active',
  },
  AWAITING_PAYMENT: {
    label: 'Chờ thanh toán',
    actionLabel: 'Xem trạng thái thanh toán',
    color: '#D97706',
    bg: '#FEF3C7',
    group: 'active',
  },
  COMPLETED: {
    label: 'Hoàn thành',
    actionLabel: 'Xem chi tiết',
    color: '#249665',
    bg: '#DCFCE7',
    group: 'completed',
  },
  CANCELLED: {
    label: 'Đã hủy',
    actionLabel: 'Xem chi tiết',
    color: '#C94E4E',
    bg: '#FEE2E2',
    group: 'cancelled',
  },
};

export function getOrderFsmMeta(status) {
  return (
    ORDER_FSM_MAP[status] || {
      label: status || 'Không rõ',
      actionLabel: 'Xem chi tiết',
      color: '#64786E',
      bg: '#F1F5F9',
      group: 'active',
    }
  );
}
