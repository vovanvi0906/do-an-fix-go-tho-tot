// Display statuses come from the backend (derived from approvalStatus + isAvailable + offered).
export const SERVICE_STATUS = {
  ACTIVE: { label: 'Đang hoạt động', tone: 'green' },
  PENDING: { label: 'Chờ duyệt', tone: 'amber' },
  REJECTED: { label: 'Bị từ chối', tone: 'error' },
  INACTIVE: { label: 'Ngừng nhận', tone: 'muted' },
  DISABLED: { label: 'Nền tảng ngừng cung cấp', tone: 'muted' },
};

export const SERVICE_FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'ACTIVE', label: 'Đang hoạt động' },
  { key: 'PENDING', label: 'Chờ duyệt' },
  { key: 'REJECTED', label: 'Bị từ chối' },
  { key: 'INACTIVE', label: 'Ngừng nhận' },
];

export const EMPTY_BY_FILTER = {
  ALL: 'Bạn chưa đăng ký dịch vụ nào.',
  ACTIVE: 'Chưa có dịch vụ nào đang hoạt động.',
  PENDING: 'Không có dịch vụ nào đang chờ duyệt.',
  REJECTED: 'Không có dịch vụ nào bị từ chối.',
  INACTIVE: 'Không có dịch vụ nào đang ngừng nhận.',
};

export const DEACTIVATE_CONFIRM =
  'Bạn sẽ không nhận thêm công việc mới thuộc dịch vụ này. Các công việc đã nhận vẫn cần được hoàn thành theo quy định.';

export const REQUEST_MAX = 20;
export const WORKER_SERVICE_SOCKET_EVENT = 'worker-service:updated';
