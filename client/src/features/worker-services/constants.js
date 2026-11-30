// Mirrors backend worker-service enums. The server re-validates every decision.
export const APPROVAL_LABEL = {
  PENDING: { label: 'Chờ duyệt', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30' },
  APPROVED: { label: 'Đã duyệt', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  REJECTED: { label: 'Từ chối', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30' },
};
export const DISPLAY_LABEL = {
  ACTIVE: 'Đang hoạt động', PENDING: 'Chờ duyệt', REJECTED: 'Bị từ chối', INACTIVE: 'Thợ ngừng nhận', DISABLED: 'Nền tảng ngừng cung cấp',
};
export const AUDIT_LABEL = {
  REQUESTED: 'Gửi đăng ký', RESUBMITTED: 'Đăng ký lại', APPROVED: 'Duyệt', REJECTED: 'Từ chối',
  PROFILE_APPROVED: 'Duyệt cùng hồ sơ', DEACTIVATED: 'Thợ ngừng nhận', REACTIVATED: 'Thợ kích hoạt lại',
};
export const STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];
export const REASON_MIN = 5;
export const REASON_MAX = 500;
export const WORKER_SERVICE_SOCKET_EVENT = 'worker-service:updated';
