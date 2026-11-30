// Mirrors the backend SupportTicketStatus enum.
export const TICKET_STATUS = {
  OPEN: { label: 'Chờ tiếp nhận', tone: 'amber' },
  IN_PROGRESS: { label: 'Đang xử lý', tone: 'info' },
  RESOLVED: { label: 'Đã giải quyết', tone: 'green' },
  CLOSED: { label: 'Đã đóng', tone: 'muted' },
};

export const STATUS_FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'OPEN', label: 'Chờ tiếp nhận' },
  { key: 'IN_PROGRESS', label: 'Đang xử lý' },
  { key: 'RESOLVED', label: 'Đã giải quyết' },
  { key: 'CLOSED', label: 'Đã đóng' },
];

export const EMPTY_BY_FILTER = {
  ALL: 'Bạn chưa gửi yêu cầu hỗ trợ nào.',
  OPEN: 'Không có yêu cầu nào đang chờ tiếp nhận.',
  IN_PROGRESS: 'Không có yêu cầu nào đang được xử lý.',
  RESOLVED: 'Chưa có yêu cầu nào được giải quyết.',
  CLOSED: 'Chưa có yêu cầu nào đã đóng.',
};

// Mirrors backend SUPPORT_LIMITS.
export const SUPPORT_LIMITS = {
  subjectMin: 5,
  subjectMax: 120,
  descriptionMin: 10,
  descriptionMax: 2000,
  messageMax: 2000,
  attachmentMax: 3,
  attachmentBytes: 5 * 1024 * 1024,
  attachmentTypes: ['image/jpeg', 'image/png', 'image/webp'],
};

export const SUPPORT_SOCKET_EVENT = 'support:ticket_updated';
