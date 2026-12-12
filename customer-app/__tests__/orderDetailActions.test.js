import { AppThemeProvider, darkColors, lightColors } from '../src/theme';
import { useCustomerSettingsStore } from '../src/features/settings/store/customerSettingsStore';
import React from 'react';
import { render, act, fireEvent } from '@testing-library/react-native';
import OrderDetailScreen from '../app/(user)/order/[id]';
let mockOrder;
const mockReplace = jest.fn();
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ id: 'order-1' }), useRouter: () => ({ back: jest.fn(), replace: mockReplace }) }));
jest.mock('../src/features/orders/hooks/useOrderDetailSync', () => ({ useOrderDetailSync: () => ({ order: mockOrder, loading: false, refreshing: false, error: null, isOffline: false, refetch: jest.fn() }) }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { on: jest.fn(), off: jest.fn() } }));
jest.mock('../src/services/api/orderService', () => ({ orderService: {} }));
jest.mock('../src/components/WorkerTrackingMapView', () => () => {
  const { Text } = require('react-native'); return <Text>Travel map</Text>;
});
beforeEach(() => { mockOrder = { id: 'order-1', status: 'AWAITING_ACCEPTANCE', lat: 10.8, lng: 106.7, service: { name: 'Sửa điện' }, estimatedPrice: 100000 }; });
it('exposes acceptance on reopened pending orders and hides travel map', () => {
  const ui = render(<OrderDetailScreen />);
  expect(ui.getByText('Xác nhận nghiệm thu')).toBeTruthy();
  expect(ui.queryByText('Travel map')).toBeNull();
});
it('shows travel map only during travel and no acceptance while work is in progress', () => {
  mockOrder = { ...mockOrder, status: 'WORKER_EN_ROUTE' };
  const ui = render(<OrderDetailScreen />);
  expect(ui.getByText('Travel map')).toBeTruthy();
  expect(ui.queryByText('Xác nhận nghiệm thu')).toBeNull();
  mockOrder = { ...mockOrder, status: 'IN_PROGRESS' };
  ui.rerender(<OrderDetailScreen />);
  expect(ui.queryByText('Travel map')).toBeNull();
});
it('shows payment status instead of accepting a second time', () => {
  mockOrder = { ...mockOrder, status: 'AWAITING_PAYMENT' };
  const ui = render(<OrderDetailScreen />);
  expect(ui.getByText('Đã nghiệm thu · Chờ thanh toán')).toBeTruthy();
  expect(ui.queryByText('Xác nhận nghiệm thu')).toBeNull();
});

it('updates order detail, acceptance and feedback together when app theme changes without duplicate keys', () => {
  const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  useCustomerSettingsStore.setState({ settings: { theme: 'dark' }, loading: false });
  const ui = render(<AppThemeProvider><OrderDetailScreen /></AppThemeProvider>);
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-detail-screen-container' })).toHaveStyle({ backgroundColor: darkColors.bg });
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-acceptance-card' })).toHaveStyle({ backgroundColor: darkColors.surface });
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-feedback-card' })).toHaveStyle({ backgroundColor: darkColors.surface });
  expect(ui.getByText('Xác nhận nghiệm thu')).toHaveStyle({ color: darkColors.onPrimary });
  fireEvent.press(ui.getByText('Xác nhận nghiệm thu'));
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-accept-confirm-dialog' })).toHaveStyle({ backgroundColor: darkColors.surface });
  act(() => useCustomerSettingsStore.setState({ settings: { theme: 'light' } }));
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-accept-confirm-dialog' })).toHaveStyle({ backgroundColor: lightColors.surface });
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-detail-screen-container' })).toHaveStyle({ backgroundColor: lightColors.bg });
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-acceptance-card' })).toHaveStyle({ backgroundColor: lightColors.surface });
  expect(ui.UNSAFE_getByProps({ nativeID: 'order-feedback-card' })).toHaveStyle({ backgroundColor: lightColors.surface });
  expect(errors.mock.calls.filter(args => args.some(arg => /same key|unique.*key/i.test(String(arg))))).toHaveLength(0);
  errors.mockRestore();
});

it('preserves a confirmed zero final price instead of displaying the earlier estimate', () => {
  mockOrder = { ...mockOrder, status: 'IN_PROGRESS', finalPrice: 0, estimatedPrice: 250000 };
  const ui = render(<OrderDetailScreen />);
  expect(ui.getByText(/0\s*₫/)).toBeTruthy();
  expect(ui.queryByText(/250\.000/)).toBeNull();
});
it('labels an unknown server status without suggesting a successful or searchable state', () => {
  mockOrder = { ...mockOrder, status: 'FUTURE_SERVER_STATUS' };
  const ui = render(<OrderDetailScreen />);
  expect(ui.getByText('Chưa xác định')).toBeTruthy();
  expect(ui.queryByText('Xác nhận nghiệm thu')).toBeNull();
});
it('does not invent an approval deadline from the local device clock', () => {
  mockOrder = { ...mockOrder, status: 'AWAITING_CONFIRM', createdAt: '2020-01-01T00:00:00Z' };
  const ui = render(<OrderDetailScreen />);
  expect(ui.getByText('Chờ xác nhận')).toBeTruthy();
  expect(ui.queryByText(/Còn .* phút/)).toBeNull();
});

it.each(['COMPLETED', 'PAID'])('returns the customer home for a finished %s order', status => {
  mockReplace.mockClear();
  mockOrder = { ...mockOrder, status };
  const ui = render(<OrderDetailScreen />);
  fireEvent.press(ui.getByText('Về trang chủ'));
  expect(mockReplace).toHaveBeenCalledWith('/(user)/(tabs)');
});
it.each(['IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT'])('hides the completion home action during %s', status => {
  mockOrder = { ...mockOrder, status };
  const ui = render(<OrderDetailScreen />);
  expect(ui.queryByText('Về trang chủ')).toBeNull();
});
