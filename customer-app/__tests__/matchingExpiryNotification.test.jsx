import React from 'react';
import { render } from '@testing-library/react-native';
import NotificationsScreen from '../app/(user)/(tabs)/notifications';
import { orderStorage } from '../src/services/storage/orderStorage';
import { mapServerOrders } from '../src/services/storage/mapServerOrders';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), useFocusEffect: cb => require('react').useEffect(cb, [cb]) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Icon' }));
jest.mock('../src/theme', () => ({ useAppTheme: () => ({ colors: {}, isDark: false }) }));
jest.mock('../src/services/storage/orderStorage', () => ({ orderStorage: { getAllOrders: jest.fn() } }));

it('shows persisted no-worker expiry when the customer reopens notifications', async () => {
  const orders = mapServerOrders([{
    id: 'expired-order', status: 'CANCELLED', cancelledBy: 'SYSTEM',
    createdAt: '2026-12-15T13:00:00Z', updatedAt: '2026-12-16T13:00:00Z',
    cancellationReason: 'Hết thời hạn tìm thợ nhưng chưa có thợ nhận đơn. Vui lòng tạo yêu cầu mới hoặc chọn lịch khác.',
  }]);
  orderStorage.getAllOrders.mockResolvedValue(orders);
  const ui = render(<NotificationsScreen />);
  await ui.findByText('Hết thời hạn: chưa tìm được thợ nhận đơn');
  expect(ui.getByText(/Vui lòng tạo yêu cầu mới hoặc chọn lịch khác/)).toBeTruthy();
  expect(orders[0].updatedAt).toBe('2026-12-16T13:00:00Z');
  ui.unmount();
  await render(<NotificationsScreen />).findByText('Hết thời hạn: chưa tìm được thợ nhận đơn');
});
