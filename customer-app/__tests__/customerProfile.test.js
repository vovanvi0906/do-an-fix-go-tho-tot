import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock expo-router
const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams = {};

jest.mock('expo-router', () => ({
  usePathname: () => '/',
  useFocusEffect: (callback) => require('react').useEffect(callback, [callback]),
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockParams,
  Link: ({ children }) => children,
}));

// Mock @expo-google-fonts/inter
jest.mock('@expo-google-fonts/inter', () => ({
  useFonts: () => [true],
  Inter_400Regular: 'Inter_400Regular',
  Inter_500Medium: 'Inter_500Medium',
  Inter_600SemiBold: 'Inter_600SemiBold',
  Inter_700Bold: 'Inter_700Bold',
}));

// Mock @expo/vector-icons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  FontAwesome: 'FontAwesome',
  FontAwesome5: 'FontAwesome5',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    setItem: jest.fn(async (key, value) => {
      store[key] = String(value);
      return null;
    }),
    getItem: jest.fn(async (key) => store[key] || null),
    removeItem: jest.fn(async (key) => {
      delete store[key];
      return null;
    }),
    multiRemove: jest.fn(async (keys) => {
      keys.forEach((k) => delete store[k]);
      return null;
    }),
    clear: jest.fn(async () => {
      store = {};
      return null;
    }),
    __getStore: () => store,
  };
});

import { apiClient } from '../src/services/api/apiClient';
import { AuthProvider } from '../src/features/auth/context/AuthContext';
import CustomerProfileScreen from '../app/(user)/(tabs)/profile';
import EditCustomerProfileScreen from '../app/(user)/profile/edit';
import EditFieldScreen from '../app/(user)/profile/edit-field';
import CustomerWalletScreen from '../app/(user)/profile/wallet';
import VouchersScreen from '../app/(user)/profile/vouchers';
import CategoryGrid from '../src/features/home/components/CategoryGrid';

describe('═══════════════════════════════════════════════════════════════', () => {
  describe('FIXGO CUSTOMER ACCOUNT & PROFILE FLOW - TEST SUITE', () => {
    beforeEach(async () => {
      jest.restoreAllMocks();
      jest.clearAllMocks();
      jest.spyOn(apiClient, 'get').mockResolvedValue(null);
      mockParams = {};
      await AsyncStorage.clear();
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 0. MÀN HÌNH TRANG CHỦ KHÁCH HÀNG (index.jsx)
    // ─────────────────────────────────────────────────────────────────────────
    describe('0. Customer home category grid', () => {
      it('opens the selected category', () => {
        const onSelectCategory = jest.fn();
        const screen = render(<CategoryGrid categories={[{ id: 'electric', name: 'Sửa điện', slug: 'sua-dien' }]} selectedCategoryId={null} onSelectCategory={onSelectCategory} />);
        fireEvent.press(screen.getByText('Sửa điện'));
        expect(onSelectCategory).toHaveBeenCalledWith('electric');
      });
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 1. MÀN HÌNH CHÍNH TÀI KHOẢN (profile.jsx)
    // ─────────────────────────────────────────────────────────────────────────
    describe('1. Main Customer Profile Screen (profile.jsx)', () => {
      it('1.1: Render đầy đủ tên người dùng, avatar và 4 menu mục chức năng', async () => {
        const screen = render(
          <AuthProvider>
            <CustomerProfileScreen />
          </AuthProvider>
        );

        expect(screen.getByText('Người dùng FixGo')).toBeTruthy();
        expect(screen.getByText('Chỉnh sửa thông tin')).toBeTruthy();
        expect(screen.getByText('Ví FixGo')).toBeTruthy();
        expect(screen.getByText('Mã giảm giá')).toBeTruthy();
        expect(screen.getByText('Đăng xuất')).toBeTruthy();
      });

      it('1.2: Bấm vào "Chỉnh sửa thông tin" điều hướng sang /(user)/profile/edit', async () => {
        const screen = render(
          <AuthProvider>
            <CustomerProfileScreen />
          </AuthProvider>
        );

        fireEvent.press(screen.getByText('Chỉnh sửa thông tin'));
        expect(mockPush).toHaveBeenCalledWith('/(user)/profile/edit');
      });

      it('1.3: Bấm vào "Ví FixGo" điều hướng sang /(user)/profile/wallet', async () => {
        const screen = render(
          <AuthProvider>
            <CustomerProfileScreen />
          </AuthProvider>
        );

        fireEvent.press(screen.getByText('Ví FixGo'));
        expect(mockPush).toHaveBeenCalledWith('/(user)/profile/wallet');
      });

      it('1.4: Bấm vào "Mã giảm giá" điều hướng sang /(user)/profile/vouchers', async () => {
        const screen = render(
          <AuthProvider>
            <CustomerProfileScreen />
          </AuthProvider>
        );

        fireEvent.press(screen.getByText('Mã giảm giá'));
        expect(mockPush).toHaveBeenCalledWith('/(user)/profile/vouchers');
      });

      it('1.5: Bấm "Đăng xuất" hiển thị modal xác nhận và bấm xác nhận đăng xuất', async () => {
        const screen = render(
          <AuthProvider>
            <CustomerProfileScreen />
          </AuthProvider>
        );

        fireEvent.press(screen.getByText('Đăng xuất'));

        await waitFor(() => {
          expect(screen.getByText('Đăng xuất tài khoản')).toBeTruthy();
          expect(
            screen.getByText('Bạn có chắc chắn muốn đăng xuất khỏi ứng dụng FIXGO không?')
          ).toBeTruthy();
        });

        // Bấm nút Đăng xuất trong modal
        const confirmBtns = screen.getAllByText('Đăng xuất');
        fireEvent.press(confirmBtns[confirmBtns.length - 1]);

        await waitFor(() => {
          expect(mockReplace).toHaveBeenCalledWith('/(auth)/login');
        });
      });
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 2. MÀN HÌNH CHỈNH SỬA THÔNG TIN (edit.jsx)
    // ─────────────────────────────────────────────────────────────────────────
    describe('2. Edit Profile Screen (edit.jsx)', () => {
      it('2.1: Render tiêu đề, nút Tải ảnh lên và 4 trường thông tin kèm badge', async () => {
        const screen = render(
          <AuthProvider>
            <EditCustomerProfileScreen />
          </AuthProvider>
        );

        expect(screen.getByText('Chỉnh sửa thông tin')).toBeTruthy();
        expect(screen.getByText('Tải ảnh lên')).toBeTruthy();
        expect(screen.getByText('Họ')).toBeTruthy();
        expect(screen.getByText('Tên')).toBeTruthy();
        expect(screen.getByText('Số điện thoại')).toBeTruthy();
        expect(screen.getByText('Email')).toBeTruthy();
        expect(screen.getAllByText('Chưa xác thực').length).toBeGreaterThan(0);
      });

      it('2.2: Bấm vào dòng Họ điều hướng sang edit-field với field: surname', async () => {
        const screen = render(
          <AuthProvider>
            <EditCustomerProfileScreen />
          </AuthProvider>
        );

        fireEvent.press(screen.getByText('Họ'));
        expect(mockPush).toHaveBeenCalledWith({
          pathname: '/(user)/profile/edit-field',
          params: { field: 'surname', value: '' },
        });
      });
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 3. MÀN HÌNH SUB-SCREEN CẬP NHẬT CHI TIẾT & XÁC MINH OTP/PASSWORD (edit-field.jsx)
    // ─────────────────────────────────────────────────────────────────────────
    describe('3. Edit Field Screen (edit-field.jsx)', () => {
      it('3.1: Render giao diện cập nhật Họ với nút đen "Cập nhật họ"', async () => {
        mockParams = { field: 'surname', value: 'Nguyễn' };
        const screen = render(
          <AuthProvider>
            <EditFieldScreen />
          </AuthProvider>
        );

        expect(screen.getByText('Họ')).toBeTruthy();
        expect(screen.getByDisplayValue('Nguyễn')).toBeTruthy();
        expect(screen.getByText('Cập nhật họ')).toBeTruthy();
      });

      it('3.2: Luồng xác minh SĐT: Nhập SĐT -> Gửi OTP -> Bước 3 Verify Password', async () => {
        mockParams = { field: 'phone', value: '0989358777' };
        const screen = render(
          <AuthProvider>
            <EditFieldScreen />
          </AuthProvider>
        );

        expect(screen.getByText('Số điện thoại')).toBeTruthy();
        expect(screen.getByText('+84')).toBeTruthy();
        expect(screen.getByDisplayValue('0989358777')).toBeTruthy();
        expect(screen.getByText('Gửi mã xác minh')).toBeTruthy();

        // Bấm Gửi mã xác minh
        fireEvent.press(screen.getByText('Gửi mã xác minh'));

        // Kiểm tra bước 2: Nhập OTP
        await waitFor(() => {
          expect(screen.getByText('Xác thực Số điện thoại')).toBeTruthy();
          expect(screen.getByText('Tiếp tục')).toBeTruthy();
        });

        // Nhập mã OTP 6 số
        const otpInputs = screen.UNSAFE_getAllByType('TextInput');
        '123456'.split('').forEach((digit, index) => fireEvent.changeText(otpInputs[index], digit));

        // Bấm Xác nhận mã
        fireEvent.press(screen.getByText('Tiếp tục'));

        // Kiểm tra bước 3: Verify password (Khớp Image 2)
        await waitFor(() => {
          expect(screen.getByText('Verify password')).toBeTruthy();
          expect(
            screen.getByText('For your security, please enter your current password')
          ).toBeTruthy();
          expect(screen.getByText('Xác nhận & Lưu')).toBeTruthy();
        });
      });
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 4. MÀN HÌNH VÍ FIXGO (wallet.jsx - Matching Image 3)
    // ─────────────────────────────────────────────────────────────────────────
    describe('4. FixGo Wallet Screen (wallet.jsx)', () => {
      it('4.1: Render số dư khả dụng, 3 nút Nạp/Rút/Quét QR, Phương thức và Giao dịch gần đây', async () => {
        const screen = render(
          <AuthProvider>
            <CustomerWalletScreen />
          </AuthProvider>
        );

        expect(screen.getByText('Ví của tôi')).toBeTruthy();
        expect(screen.getByText('Số dư khả dụng')).toBeTruthy();
        expect(screen.getByText('850.000 đ')).toBeTruthy();

        // 3 nút thao tác
        expect(screen.getByText('Nạp tiền')).toBeTruthy();
        expect(screen.getByText('Rút tiền')).toBeTruthy();
        expect(screen.getByText('Quét QR')).toBeTruthy();

        // Phương thức thanh toán
        expect(screen.getByText('Phương thức thanh toán')).toBeTruthy();
        expect(screen.getByText('MB Bank •••• 6868')).toBeTruthy();
        expect(screen.getByText('Ví MoMo')).toBeTruthy();
        expect(screen.getByText('Thêm phương thức mới')).toBeTruthy();

        // Giao dịch gần đây (Khớp Image 3)
        expect(screen.getByText('Giao dịch gần đây')).toBeTruthy();
        expect(screen.getByText('Sửa rò rỉ nước')).toBeTruthy();
        expect(screen.getByText('Nạp tiền MB Bank')).toBeTruthy();
        expect(screen.getByText('Vệ sinh máy lạnh')).toBeTruthy();
      });
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 5. MÀN HÌNH MÃ GIẢM GIÁ (vouchers.jsx - FixGo Services)
    // ─────────────────────────────────────────────────────────────────────────
    describe('5. Vouchers from the production API contract', () => {
      const voucher = { id: 'qa-voucher', code: 'QA30', title: 'Ưu đãi từ API',
        discountType: 'PERCENTAGE', discountValue: 30, perUserLimit: 1,
        endDate: '2099-01-01T00:00:00Z' };
      it('renders server vouchers and forwards the selected code to service selection', async () => {
        apiClient.get.mockResolvedValue({ data: [voucher] });
        const screen = render(<AuthProvider><VouchersScreen /></AuthProvider>);
        await waitFor(() => expect(screen.getByText('Ưu đãi từ API')).toBeTruthy());
        expect(screen.getByRole('header', { name: 'Ưu đãi của bạn' })).toBeTruthy();
        expect(apiClient.get).toHaveBeenCalledWith('/vouchers');
        fireEvent.press(screen.getByText('Chọn dịch vụ để dùng mã'));
        expect(mockPush).toHaveBeenCalledWith({ pathname: '/(user)/services', params: { voucherCode: 'QA30' } });
      });
      it('shows the empty state instead of obsolete hardcoded voucher cards', async () => {
        apiClient.get.mockResolvedValue({ data: [] });
        const screen = render(<AuthProvider><VouchersScreen /></AuthProvider>);
        await waitFor(() => expect(screen.getByText('Chưa có voucher khả dụng')).toBeTruthy());
        expect(screen.queryByText('Giảm 30% đơn đầu')).toBeNull();
      });
      it('shows an API failure instead of a fake voucher list', async () => {
        apiClient.get.mockRejectedValue(new Error('QA API unavailable'));
        const screen = render(<AuthProvider><VouchersScreen /></AuthProvider>);
        await waitFor(() => expect(screen.getByText('Không tải được ưu đãi')).toBeTruthy());
        expect(screen.getByText('QA API unavailable')).toBeTruthy();
        expect(screen.queryByText('Ưu đãi từ API')).toBeNull();
      });
    });
  });
});
