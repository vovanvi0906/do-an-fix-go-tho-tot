export const DATE_FILTERS = [
  { key: 'ALL', label: 'Mọi ngày' },
  { key: 'TODAY', label: 'Hôm nay' },
  { key: 'WEEK', label: '7 ngày qua' },
  { key: 'MONTH', label: 'Tháng này' },
];

// Use local calendar boundaries; the API receives unambiguous UTC instants.
export function jobDateRange(key, now = new Date()) {
  if (key === 'ALL') return {};
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (key === 'WEEK') from.setDate(from.getDate() - 6);
  if (key === 'MONTH') from.setDate(1);
  return { fromDate: from.toISOString(), toDate: to.toISOString() };
}

export function jobDay(order) {
  const date = new Date(order.createdAt);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('vi-VN') : 'Chưa có ngày';
}
