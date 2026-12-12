import {
  LayoutDashboard,
  Users,
  Briefcase,
  Layers,
  Wrench,
  ShoppingBag,
  CreditCard,
  Percent,
  ShieldAlert,
  FileBarChart,
  Settings,
  LifeBuoy,
  BadgeCheck,
  ScanFace,
  MessageSquarePlus,
  Landmark,
  Ticket,
} from 'lucide-react';

export const adminMenuGroups = [
  {
    id: 'overview',
    title: 'TỔNG QUAN',
    items: [
      { id: 'dashboard', title: 'Tổng quan hệ thống', path: '/admin/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    id: 'users-partners',
    title: 'NGƯỜI DÙNG VÀ ĐỐI TÁC',
    items: [
      { id: 'users', title: 'Quản lý người dùng', path: '/admin/users', icon: Users },
      { id: 'workers', title: 'Đối tác thợ', path: '/admin/workers', icon: Briefcase, badgeKey: 'workers' },
      { id: 'worker-services', title: 'Duyệt dịch vụ thợ', path: '/admin/worker-services', icon: BadgeCheck, badgeKey: 'worker-services' },
      { id: 'face-reviews', title: 'Duyệt xác thực FaceID', path: '/admin/face-reviews', icon: ScanFace, badgeKey: 'face-reviews' },
      { id: 'bank-accounts', title: 'Ngân hàng của thợ', path: '/admin/bank-accounts', icon: Landmark, badgeKey: 'bank-accounts' },
    ],
  },
  {
    id: 'services',
    title: 'DỊCH VỤ',
    items: [
      { id: 'categories', title: 'Quản lý danh mục', path: '/admin/categories', icon: Layers },
      { id: 'services', title: 'Quản lý dịch vụ', path: '/admin/services', icon: Wrench },
    ],
  },
  {
    id: 'operations',
    title: 'VẬN HÀNH',
    items: [
      { id: 'orders', title: 'Quản lý đơn hàng', path: '/admin/orders', icon: ShoppingBag },
      { id: 'disputes', title: 'Khiếu nại & tranh chấp', path: '/admin/disputes', icon: ShieldAlert, badgeKey: 'disputes' },
      { id: 'support', title: 'Quản lý hỗ trợ', path: '/admin/support', icon: LifeBuoy, badgeKey: 'support' },
      { id: 'feedback', title: 'Quản lý góp ý', path: '/admin/feedback', icon: MessageSquarePlus, badgeKey: 'feedback' },
    ],
  },
  {
    id: 'finance',
    title: 'TÀI CHÍNH',
    items: [
      { id: 'payments', title: 'Thanh toán & ví tiền', path: '/admin/payments', icon: CreditCard, badgeKey: 'payments' },
      { id: 'vouchers', title: 'Quản lý voucher', path: '/admin/vouchers', icon: Ticket },
      { id: 'commissions', title: 'Hoa hồng & chiết khấu', path: '/admin/commissions', icon: Percent },
      { id: 'reports', title: 'Báo cáo & thống kê', path: '/admin/reports', icon: FileBarChart },
    ],
  },
  {
    id: 'system',
    title: 'HỆ THỐNG',
    items: [
      { id: 'settings', title: 'Cài đặt hệ thống', path: '/admin/settings', icon: Settings },
    ],
  },
];

export const adminMenuConfig = adminMenuGroups
  .filter((g) => g.id !== 'system')
  .flatMap((g) => g.items);

export const aiMenuConfig = adminMenuGroups
  .find((g) => g.id === 'system')?.items || [];

export default adminMenuConfig;
