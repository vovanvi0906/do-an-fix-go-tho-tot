export const FEEDBACK_CATEGORIES = [
  { key: 'APP_FEEDBACK', label: 'Góp ý app', icon: 'chatbubble-ellipses-outline' },
  { key: 'FEATURE_IDEA', label: 'Hiến ý tưởng', icon: 'bulb-outline' },
  { key: 'BUG_REPORT', label: 'Báo lỗi', icon: 'bug-outline' },
  { key: 'SERVICE_QUALITY', label: 'Chất lượng dịch vụ', icon: 'star-outline' },
  { key: 'UI_UX', label: 'Giao diện & UX', icon: 'color-palette-outline' },
  { key: 'OTHER', label: 'Khác', icon: 'ellipsis-horizontal-circle-outline' },
];

export const FEEDBACK_CATEGORY_MAP = Object.fromEntries(
  FEEDBACK_CATEGORIES.map((item) => [item.key, item])
);

export const FEEDBACK_STATUS_META = {
  NEW: { label: 'Mới gửi', tone: 'amber' },
  READ: { label: 'Admin đã đọc', tone: 'primary' },
  REPLIED: { label: 'Đã phản hồi', tone: 'emerald' },
};
