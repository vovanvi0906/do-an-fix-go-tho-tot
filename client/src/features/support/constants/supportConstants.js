// Mirrors backend Support Ticket enums and FSM (server is authoritative).
export const SUPPORT_STATUS = {
  OPEN: { label: 'Chờ tiếp nhận', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30' },
  IN_PROGRESS: { label: 'Đang xử lý', cls: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30' },
  RESOLVED: { label: 'Đã giải quyết', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  CLOSED: { label: 'Đã đóng', cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/30' },
};
export const STATUS_KEYS = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const SUPPORT_CATEGORY = {
  ORDER: 'Công việc và đơn hàng',
  PAYMENT: 'Thanh toán và thu nhập',
  FACE_VERIFICATION: 'Xác thực khuôn mặt',
  ACCOUNT: 'Tài khoản và bảo mật',
  TECHNICAL: 'Lỗi ứng dụng',
  DISPUTE: 'Tranh chấp',
  SAFETY: 'An toàn khi làm việc',
  OTHER: 'Vấn đề khác',
};

export const REQUESTER_ROLE = { WORKER: 'Thợ', CUSTOMER: 'Khách hàng' };

export const HISTORY_ACTION = { CREATED: 'Tạo yêu cầu', STATUS_CHANGED: 'Đổi trạng thái', ASSIGNED: 'Phân công' };

// Allowed admin transitions per status; `note` = label of the required note (if any).
export const NEXT_ACTIONS = {
  OPEN: [
    { to: 'IN_PROGRESS', label: 'Tiếp nhận xử lý', primary: true },
    { to: 'CLOSED', label: 'Đóng (trùng/không hợp lệ)', note: 'Lý do đóng yêu cầu' },
  ],
  IN_PROGRESS: [{ to: 'RESOLVED', label: 'Đánh dấu đã giải quyết', note: 'Nội dung giải quyết gửi cho người dùng', primary: true }],
  RESOLVED: [
    { to: 'CLOSED', label: 'Đóng yêu cầu', primary: true },
    { to: 'IN_PROGRESS', label: 'Mở lại xử lý', note: 'Lý do mở lại' },
  ],
  CLOSED: [],
};

export const SUPPORT_SOCKET_EVENT = 'support:ticket_updated';
export const MESSAGE_MAX = 2000;
export const NOTE_MAX = 1000;
