import type { CategoryItem, ServiceItem, UserProfile, VoucherItem } from '../types/home.types';

export const MOCK_USER: UserProfile = {
  id: 'cust-001',
  fullName: 'Khách hàng FixGo',
  phone: '',
  email: '',
  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
  role: 'CUSTOMER',
  rewardPoints: 0,
  currentDistrict: '606/20, Hiệp Bình, Hồ Chí Minh',
};

export const MOCK_CATEGORIES: CategoryItem[] = [
  { id: 'cat-01', name: 'Sửa điện', slug: 'sua-dien', iconName: 'Zap', gradientColors: ['#F59E0B', '#EA580C'], serviceCount: 14, isPopular: true },
  { id: 'cat-02', name: 'Sửa nước', slug: 'sua-nuoc', iconName: 'Droplets', gradientColors: ['#06B6D4', '#2563EB'], serviceCount: 12, isPopular: true },
  { id: 'cat-03', name: 'Điện lạnh', slug: 'dien-lanh', iconName: 'Wind', gradientColors: ['#0284C7', '#4F46E5'], serviceCount: 18, isPopular: true },
  { id: 'cat-04', name: 'Thiết bị', slug: 'thiet-bi', iconName: 'Tv', gradientColors: ['#6366F1', '#9333EA'], serviceCount: 9, isPopular: true },
  { id: 'cat-05', name: 'Làm vườn', slug: 'lam-vuon', iconName: 'Trees', gradientColors: ['#10B981', '#0D9488'], serviceCount: 7, isPopular: false },
  { id: 'cat-06', name: 'Giúp việc', slug: 'giup-viec', iconName: 'Sparkles', gradientColors: ['#EC4899', '#E11D48'], serviceCount: 15, isPopular: false },
  { id: 'cat-07', name: 'Bảng giá', slug: 'bang-gia', iconName: 'FileText', gradientColors: ['#14B8A6', '#059669'], serviceCount: 45, isPopular: false },
  { id: 'cat-08', name: 'Dịch vụ khác', slug: 'dich-vu-khac', iconName: 'LayoutGrid', gradientColors: ['#64748B', '#334155'], serviceCount: 22, isPopular: false },
];

export const MOCK_POPULAR_SERVICES: ServiceItem[] = [
  {
    id: 'svc-01', name: 'Vệ sinh máy lạnh treo tường (1.0 - 2.5 HP)', slug: 've-sinh-may-lanh',
    categoryName: 'Điện lạnh', basePrice: 150000, unit: 'bộ', durationMin: 60, rating: 4.9, reviewsCount: 342,
    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&q=80', tag: 'Bán chạy nhất',
  },
  {
    id: 'svc-02', name: 'Khắc phục chập điện & Thay Aptomat', slug: 'khac-phuc-chap-dien',
    categoryName: 'Sửa điện', basePrice: 150000, unit: 'lần', durationMin: 45, rating: 5.0, reviewsCount: 218,
    imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=400&q=80', tag: 'Cứu hộ khẩn cấp',
  },
  {
    id: 'svc-03', name: 'Sửa rò rỉ đường ống nước sinh hoạt', slug: 'sua-ro-ri-ong-nuoc',
    categoryName: 'Sửa nước', basePrice: 180000, unit: 'lần', durationMin: 60, rating: 4.85, reviewsCount: 165,
    imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400&q=80', tag: 'Bảo hành 30 ngày',
  },
  {
    id: 'svc-04', name: 'Tổng vệ sinh căn hộ gia đình (Gói 3 giờ)', slug: 'tong-ve-sinh-can-ho',
    categoryName: 'Giúp việc', basePrice: 240000, unit: 'gói', durationMin: 180, rating: 4.92, reviewsCount: 512,
    imageUrl: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&q=80',
  },
];

export const MOCK_VOUCHERS: VoucherItem[] = [
  {
    id: 'v-01', code: 'FIXGO30', title: 'Giảm 30% lần đầu', subtitle: 'Tối đa 100K cho đơn dịch vụ đầu tiên',
    discountPercent: 30, maxDiscount: 100000, expiryDate: 'HSD: 30/11/2026', theme: 'orange', isClaimed: false,
  },
  {
    id: 'v-02', code: 'FREESCAN', title: 'Giảm 50K cho đơn', subtitle: 'Áp dụng cho dịch vụ Điện lạnh & Sửa nước',
    discountPercent: 20, maxDiscount: 50000, expiryDate: 'HSD: 15/12/2026', theme: 'blue', isClaimed: false,
  },
];
