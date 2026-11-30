import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockReplace }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  hasServicesEnabledAsync: jest.fn(async () => true),
}));

jest.mock('expo-image-picker', () => ({
  getMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: false, status: 'undetermined', canAskAgain: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    setItem: jest.fn(async (k, v) => { store[k] = String(v); return null; }),
    getItem: jest.fn(async (k) => store[k] || null),
    removeItem: jest.fn(async (k) => { delete store[k]; return null; }),
    multiRemove: jest.fn(async (keys) => { keys.forEach((k) => delete store[k]); return null; }),
    getAllKeys: jest.fn(async () => Object.keys(store)),
    clear: jest.fn(async () => { store = {}; return null; }),
  };
});

import { apiClient } from '../src/services/api/apiClient';
import { AuthProvider } from '../src/features/auth/context/AuthContext';
import CustomerProfileScreen from '../app/(user)/(tabs)/profile';
import CustomerSettingsScreen from '../app/common/settings';
import { CUSTOMER_SETTINGS_KEY } from '../src/features/settings';

describe('Customer Profile Redesign & Settings Flow', () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    jest.spyOn(apiClient, 'get').mockResolvedValue(null);
    await AsyncStorage.clear();
  });

  it('navigates from Profile screen "Cài đặt" row to /common/settings', async () => {
    const screen = render(
      <AuthProvider>
        <CustomerProfileScreen />
      </AuthProvider>
    );

    expect(screen.getByText('FixCoins')).toBeTruthy();
    expect(screen.getByText('Cài đặt')).toBeTruthy();

    fireEvent.press(screen.getByText('Cài đặt'));
    expect(mockPush).toHaveBeenCalledWith('/common/settings');
  });

  it('renders settings sections, persists switch changes, and navigates to password reset', async () => {
    const screen = render(<CustomerSettingsScreen />);

    await waitFor(() => {
      expect(screen.getByText('Thông báo & Trải nghiệm')).toBeTruthy();
      expect(screen.getByText('Quyền truy cập thiết bị')).toBeTruthy();
      expect(screen.getByText('Bảo mật & Dữ liệu')).toBeTruthy();
      expect(screen.getByText('Đã cấp quyền')).toBeTruthy();
    });

    const orderSwitch = screen.getByLabelText('Cập nhật đơn hàng');
    fireEvent(orderSwitch, 'valueChange', false);

    await waitFor(async () => {
      const saved = JSON.parse(await AsyncStorage.getItem(CUSTOMER_SETTINGS_KEY));
      expect(saved.orderUpdates).toBe(false);
    });

    fireEvent.press(screen.getByText('Đặt lại mật khẩu'));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/forgot-password');
  });
});
