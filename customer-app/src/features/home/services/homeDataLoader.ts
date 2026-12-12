import { tokenStorage } from '../../../services/storage/tokenStorage';
import { catalogService } from '../../../services/api/catalogService';
import type { CategoryItem, ServiceItem, UserProfile } from '../types/home.types';
import { MOCK_CATEGORIES, MOCK_POPULAR_SERVICES, MOCK_USER } from '../data/homeFallbackData';
import { voucherService, toVoucherTicket } from '../../../services/api/voucherService';

export function mapStoredUser(storedUser: any): UserProfile {
  if (!storedUser) return MOCK_USER;
  return {
    id: storedUser.id || 'cust-001',
    fullName: storedUser.fullName || storedUser.name || 'Khách hàng FixGo',
    phone: storedUser.phone || '',
    email: storedUser.email || '',
    avatarUrl: storedUser.avatarUrl || MOCK_USER.avatarUrl,
    role: storedUser.role || 'CUSTOMER',
    rewardPoints: storedUser.rewardPoints ?? 0,
    currentDistrict: '606/20, Hiệp Bình, Hồ Chí Minh',
  };
}

export function mapCategories(backendCats: any[]): CategoryItem[] {
  if (!Array.isArray(backendCats) || backendCats.length === 0) return [];
  return backendCats.map((cat, idx) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug || cat.id,
    iconName: cat.icon || MOCK_CATEGORIES[idx % MOCK_CATEGORIES.length].iconName,
    gradientColors: MOCK_CATEGORIES[idx % MOCK_CATEGORIES.length].gradientColors,
    serviceCount: cat.services?.length || cat._count?.services || 0,
    isPopular: idx < 4,
  }));
}

export function mapPopularServices(backendServices: any[]): ServiceItem[] {
  if (!Array.isArray(backendServices) || backendServices.length === 0) return [];
  return backendServices.slice(0, 10).map((svc, idx) => ({
    id: svc.id,
    name: svc.name,
    slug: svc.slug || svc.id,
    categoryName: svc.category?.name || 'Dịch vụ gia đình',
    basePrice: Number(svc.basePrice),
    unit: svc.unit || 'lần',
    durationMin: svc.durationMin || 60,
    rating: 0,
    reviewsCount: 0,
    imageUrl:
      svc.imageUrl ||
      MOCK_POPULAR_SERVICES[idx % MOCK_POPULAR_SERVICES.length]?.imageUrl ||
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&q=80',
    tag: idx === 0 ? 'Phổ biến' : undefined,
  }));
}

export async function fetchHomeSnapshot() {
  const [storedUser, backendCats, backendServices, vouchers] = await Promise.all([
    tokenStorage.getUser().catch(() => null),
    catalogService.getCategories().catch((err) => {
      console.warn('⚠️ [useHomeData] Không lấy được danh mục từ API:', err);
      return [];
    }),
    catalogService.getServices().catch((err) => {
      console.warn('⚠️ [useHomeData] Không lấy được dịch vụ từ API:', err);
      return [];
    }),
    voucherService.list().catch(() => []),
  ]);

  return {
    user: mapStoredUser(storedUser),
    categories: mapCategories(backendCats),
    popularServices: mapPopularServices(backendServices),
    vouchers: vouchers.map(toVoucherTicket),
  };
}
