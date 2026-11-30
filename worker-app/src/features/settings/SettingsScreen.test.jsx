import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import SettingsScreen from '../../../app/common/settings';
const mockBack = jest.fn();
const mockUpdate = jest.fn();
const mockPermission = jest.fn();
let mockState;
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack, canGoBack: () => true }), Redirect: () => null }));
jest.mock('../auth', () => ({ useAuth: () => ({ user: { id: 'worker-a', role: 'WORKER' }, isLoading: false }) }));
jest.mock('./useWorkerSettings', () => ({ useWorkerSettings: () => mockState }));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '2.3.4', nativeBuildVersion: '12' }));
beforeEach(() => {
  jest.clearAllMocks();
  mockState = {
    settings: { notificationSound: true, newOrderVibration: false },
    loading: false, saving: false, error: '', permissions: {},
    locationStatus: 'Đã cấp quyền · GPS đang tắt', cameraStatus: 'Bị từ chối', notificationStatus: 'Chưa cấp quyền',
    updateSetting: mockUpdate, handlePermissionPress: mockPermission,
  };
});
test('renders metadata, working toggles and back navigation', () => {
  const ui = render(<SettingsScreen />);
  expect(ui.getByText('Phiên bản 2.3.4 · Build 12')).toBeTruthy();
  fireEvent(ui.getByLabelText('Âm thanh thông báo'), 'valueChange', false);
  expect(mockUpdate).toHaveBeenCalledWith('notificationSound', false);
  fireEvent(ui.getByLabelText('Rung khi có đơn mới'), 'valueChange', true);
  expect(mockUpdate).toHaveBeenCalledWith('newOrderVibration', true);
  fireEvent.press(ui.getByLabelText('Quay lại'));
  expect(mockBack).toHaveBeenCalled();
  fireEvent.press(ui.getByText('Camera'));
  expect(mockPermission).toHaveBeenCalledWith('camera');
});
test('disables controls until storage loads', () => {
  mockState.loading = true;
  const ui = render(<SettingsScreen />);
  expect(ui.getByLabelText('Âm thanh thông báo').props.disabled).toBe(true);
  expect(ui.getByLabelText('Đang tải cài đặt')).toBeTruthy();
});

test('offers all three themes and connects selection to persistence', () => {
  const ui = render(<SettingsScreen />);
  expect(ui.getByLabelText('Chế độ giao diện')).toBeTruthy();
  expect(ui.getByLabelText('Theo hệ thống').props.accessibilityState.checked).toBe(true);
  fireEvent.press(ui.getByLabelText('Tối'));
  expect(mockUpdate).toHaveBeenCalledWith('theme', 'dark');
  fireEvent.press(ui.getByLabelText('Sáng'));
  expect(mockUpdate).toHaveBeenCalledWith('theme', 'light');
  fireEvent.press(ui.getByLabelText('Theo hệ thống'));
  expect(mockUpdate).toHaveBeenCalledWith('theme', 'system');
});
