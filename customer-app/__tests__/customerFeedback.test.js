import React from 'react';
import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
  useRouter: () => ({ push: mockPush, back: mockBack, replace: jest.fn() }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => null),
}));

import { apiClient } from '../src/services/api/apiClient';
import { AuthProvider } from '../src/features/auth/context/AuthContext';
import CustomerProfileScreen from '../app/(user)/(tabs)/profile';
import CustomerSupportAndFeedbackScreen from '../app/common/help';

describe('Customer Support & Feedback Flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it('navigates from Profile "Đóng góp ý kiến & Hỗ trợ" to /common/help', () => {
    jest.spyOn(apiClient, 'get').mockResolvedValue(null);
    const ui = render(
      <AuthProvider>
        <CustomerProfileScreen />
      </AuthProvider>
    );

    fireEvent.press(ui.getByText('Đóng góp ý kiến & Hỗ trợ'));
    expect(mockPush).toHaveBeenCalledWith('/common/help');
  });

  it('renders hotline 24/7, feedback categories, admin reply history, and submits new feedback', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: [{
        id: 'fb-1',
        category: 'FEATURE_IDEA',
        title: 'Thêm thanh toán Apple Pay',
        content: 'Mong app sớm hỗ trợ thêm ví mới',
        status: 'REPLIED',
        adminReply: 'Cảm ơn bạn, đội ngũ đang phát triển tính năng này!',
        repliedByName: 'Admin FixGo',
      }],
    });
    jest.spyOn(apiClient, 'post').mockResolvedValue({
      success: true,
      data: {
        id: 'fb-2',
        category: 'BUG_REPORT',
        title: 'Báo lỗi hiển thị',
        content: 'Mô tả lỗi chi tiết để admin kiểm tra',
        status: 'NEW',
      },
    });

    const ui = render(<CustomerSupportAndFeedbackScreen />);

    await waitFor(() => {
      expect(ui.getByText('Tổng đài hỗ trợ 24/7')).toBeTruthy();
      expect(ui.getByText('Góp ý app')).toBeTruthy();
      expect(ui.getAllByText('Hiến ý tưởng').length).toBeGreaterThan(0);
      expect(ui.getByText('Báo lỗi')).toBeTruthy();
      expect(ui.getByText('Thêm thanh toán Apple Pay')).toBeTruthy();
      expect(ui.getByText('Cảm ơn bạn, đội ngũ đang phát triển tính năng này!')).toBeTruthy();
    });

    fireEvent.press(ui.getByText('Báo lỗi'));
    fireEvent.changeText(ui.getByPlaceholderText('VD: Góp ý tối ưu nút đặt thợ nhanh'), 'Báo lỗi hiển thị');
    fireEvent.changeText(ui.getByPlaceholderText('Mô tả góp ý, ý tưởng hoặc lỗi bạn gặp phải...'), 'Mô tả lỗi chi tiết để admin kiểm tra');
    fireEvent.press(ui.getByText('Gửi góp ý ngay'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/feedback', {
        category: 'BUG_REPORT',
        title: 'Báo lỗi hiển thị',
        content: 'Mô tả lỗi chi tiết để admin kiểm tra',
      });
      expect(ui.getByText('Báo lỗi hiển thị')).toBeTruthy();
    });
  });
});
