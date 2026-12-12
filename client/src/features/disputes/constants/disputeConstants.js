export const STAGE_LABELS = {
  OPEN: { label: 'Mới tiếp nhận', tone: 'warning' },
  IN_REVIEW: { label: 'Đang xem xét', tone: 'info' },
  WAITING_RESPONSE: { label: 'Chờ phản hồi', tone: 'indigo' },
  RESOLVED: { label: 'Đã giải quyết', tone: 'success' },
  CLOSED: { label: 'Đã đóng', tone: 'neutral' },
};

export const CLASSIFICATION_OPTIONS = [
  { value: 'SERVICE_QUALITY', label: 'Chất lượng dịch vụ' },
  { value: 'WORKER_NO_SHOW', label: 'Thợ không đến' },
  { value: 'INCOMPLETE_WORK', label: 'Thợ chưa hoàn thành' },
  { value: 'CUSTOMER_NO_ACCEPTANCE', label: 'Khách không nghiệm thu' },
  { value: 'CUSTOMER_NON_PAYMENT', label: 'Khách không thanh toán' },
  { value: 'EXTRA_FEE_DISPUTE', label: 'Tranh chấp phí phát sinh' },
  { value: 'PROPERTY_DAMAGE', label: 'Hư hỏng tài sản' },
  { value: 'PAYMENT_MISMATCH', label: 'Thanh toán sai lệch' },
  { value: 'MISCONDUCT', label: 'Hành vi không phù hợp' },
  { value: 'OTHER', label: 'Vấn đề khác' },
];

export const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Thấp', tone: 'neutral' },
  { value: 'MEDIUM', label: 'Trung bình', tone: 'info' },
  { value: 'HIGH', label: 'Cao', tone: 'warning' },
  { value: 'URGENT', label: 'Khẩn cấp', tone: 'danger' },
];

export function labelForClassification(code) {
  return CLASSIFICATION_OPTIONS.find((c) => c.value === code)?.label || 'Vấn đề khác';
}

export function metaForPriority(code) {
  return PRIORITY_OPTIONS.find((p) => p.value === code) || PRIORITY_OPTIONS[1];
}
