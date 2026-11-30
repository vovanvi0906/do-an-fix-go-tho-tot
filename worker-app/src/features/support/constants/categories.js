import { Briefcase, ScanFace, Wallet, UserCog, Bug, ShieldAlert, Scale, CircleHelp } from 'lucide-react-native';

// Mirrors the backend SupportTicketCategory enum.
export const TICKET_CATEGORIES = [
  { key: 'ORDER', label: 'Công việc và đơn hàng', short: 'Công việc', icon: Briefcase, topic: 'JOB' },
  { key: 'FACE_VERIFICATION', label: 'Xác thực khuôn mặt', short: 'FaceID', icon: ScanFace, topic: 'FACE' },
  { key: 'PAYMENT', label: 'Thanh toán và thu nhập', short: 'Thu nhập', icon: Wallet, topic: 'PAYMENT' },
  { key: 'ACCOUNT', label: 'Tài khoản và bảo mật', short: 'Tài khoản', icon: UserCog, topic: 'ACCOUNT' },
  { key: 'TECHNICAL', label: 'Lỗi ứng dụng', short: 'Kỹ thuật', icon: Bug, topic: 'TECHNICAL' },
  { key: 'SAFETY', label: 'An toàn khi làm việc', short: 'An toàn', icon: ShieldAlert, topic: 'SAFETY' },
  { key: 'DISPUTE', label: 'Tranh chấp', short: 'Tranh chấp', icon: Scale, topic: null },
  { key: 'OTHER', label: 'Vấn đề khác', short: 'Khác', icon: CircleHelp, topic: null },
];

export const categoryMeta = (key) =>
  TICKET_CATEGORIES.find((c) => c.key === key) || TICKET_CATEGORIES[TICKET_CATEGORIES.length - 1];

// The six Help Center topics shown on the home grid.
export const HELP_TOPICS = TICKET_CATEGORIES.filter((c) => c.topic);

// Suggest a category from the job's current order status.
export function suggestCategoryForOrder(status) {
  if (status === 'DISPUTED') return 'DISPUTE';
  if (['AWAITING_PAYMENT', 'COMPLETED', 'PAID'].includes(status)) return 'PAYMENT';
  if (status === 'ARRIVED') return 'FACE_VERIFICATION';
  return 'ORDER';
}
