import React from 'react';
import { Text, View } from 'react-native';
import { act, render, waitFor } from '@testing-library/react-native';

const mockSocketListeners = new Map();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }) => children }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/services/socket/socketService', () => ({
  socketService: {
    connect: jest.fn(),
    on: jest.fn((event, cb) => {
      if (!mockSocketListeners.has(event)) mockSocketListeners.set(event, new Set());
      mockSocketListeners.get(event).add(cb);
    }),
    off: jest.fn((event, cb) => mockSocketListeners.get(event)?.delete(cb)),
  },
}));
jest.mock('../src/services/api/apiClient', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn(), post: jest.fn() },
}));

import { apiClient } from '../src/services/api/apiClient';
import { RegisteredServiceItem } from '../src/features/my-services/components/RegisteredServiceItem';
import { ServiceCheckboxItem } from '../src/features/my-services/components/ServiceCheckboxItem';
import { useMyServices } from '../src/features/my-services/hooks/useMyServices';
import { useServiceRegistration } from '../src/features/my-services/hooks/useServiceRegistration';
import { useOrderRecovery } from '../src/features/orders/hooks/useOrderRecovery';
import PriceEstimateScreen from '../src/features/services/screens/PriceEstimateScreen';

const emitSocket = (event, payload) => {
  mockSocketListeners.get(event)?.forEach((cb) => cb(payload));
};

function MyServicesProbe() {
  const { items } = useMyServices();
  return <Text testID="my-svc">{items[0] ? `${items[0].serviceName}:${items[0].basePrice}` : 'empty'}</Text>;
}

function RegisterProbe() {
  const { visible } = useServiceRegistration(jest.fn());
  return <Text testID="reg-svc">{visible[0] ? `${visible[0].name}:${visible[0].basePrice}` : 'empty'}</Text>;
}

describe('Worker realtime service price sync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSocketListeners.clear();
  });

  it('renders live DB prices in RegisteredServiceItem and ServiceCheckboxItem including 0đ and null quote', () => {
    const ui = render(
      <View>
        <RegisteredServiceItem
          item={{ id: 'ws1', serviceName: 'Khảo sát', status: 'ACTIVE', basePrice: 0, unit: 'lần', actions: {} }}
        />
        <RegisteredServiceItem
          item={{ id: 'ws2', serviceName: 'Báo giá riêng', status: 'ACTIVE', basePrice: null, unit: 'lần', actions: {} }}
        />
        <ServiceCheckboxItem
          service={{ id: 's1', name: 'Thay công tắc', basePrice: 145000, unit: 'cái', selectable: true }}
          checked={false}
          onToggle={jest.fn()}
        />
      </View>,
    );
    expect(ui.getByText('0đ / lần')).toBeTruthy();
    expect(ui.getByText('Báo giá sau kiểm tra')).toBeTruthy();
    expect(ui.getByText('145.000đ / cái')).toBeTruthy();
  });

  it('reloads useMyServices and useServiceRegistration when catalog:updated or service.updated fires', async () => {
    apiClient.get.mockImplementation(async (url) => {
      if (url === '/workers/me/services') {
        const callCount = apiClient.get.mock.calls.filter(([u]) => u === '/workers/me/services').length;
        return {
          summary: { ACTIVE: 1 },
          data: [{ id: 'ws1', serviceName: 'Sửa ổ cắm', basePrice: callCount > 1 ? 260000 : 120000, unit: 'lần', status: 'ACTIVE', actions: {} }],
        };
      }
      const catCount = apiClient.get.mock.calls.filter(([u]) => u === '/workers/me/service-catalog').length;
      return {
        canRequest: true,
        data: [{ id: 's1', name: 'Sửa ổ cắm', basePrice: catCount > 1 ? 260000 : 120000, unit: 'lần', category: { id: 'c1', name: 'Điện' }, selectable: true }],
      };
    });

    const ui = render(
      <View>
        <MyServicesProbe />
        <RegisterProbe />
      </View>,
    );
    await waitFor(() => {
      expect(ui.getByTestId('my-svc').props.children).toBe('Sửa ổ cắm:120000');
      expect(ui.getByTestId('reg-svc').props.children).toBe('Sửa ổ cắm:120000');
    });

    await act(async () => { emitSocket('catalog:updated', { action: 'update' }); });
    await waitFor(() => {
      expect(ui.getByTestId('my-svc').props.children).toBe('Sửa ổ cắm:260000');
      expect(ui.getByTestId('reg-svc').props.children).toBe('Sửa ổ cắm:260000');
    });
  });

  it('loads live DB prices in PriceEstimateScreen and reloads useOrderRecovery on order:price_adjusted', async () => {
    apiClient.get
      .mockResolvedValueOnce([{ id: 'c1', name: 'Điện', targets: [{ id: 't1', name: 'Ổ cắm', services: [{ id: 's1', name: 'Thay ổ cắm', basePrice: 199000, unit: 'cái' }] }] }])
      .mockResolvedValueOnce([{ id: 'c1', name: 'Điện', targets: [{ id: 't1', name: 'Ổ cắm', services: [{ id: 's1', name: 'Thay ổ cắm', basePrice: 310000, unit: 'cái' }] }] }]);

    const loader = jest.fn().mockResolvedValue({ id: 'ord-1' });
    function OrderProbe() {
      useOrderRecovery(loader, 'ord-1');
      return <View />;
    }

    const screen = render(
      <View>
        <PriceEstimateScreen />
        <OrderProbe />
      </View>,
    );
    await waitFor(() => expect(screen.getByText('199.000 đ / cái')).toBeTruthy());

    await act(async () => {
      emitSocket('service.updated', { id: 's1', basePrice: 310000 });
      emitSocket('order:price_adjusted', { orderId: 'ord-1' });
    });
    await waitFor(() => expect(screen.getByText('310.000 đ / cái')).toBeTruthy());
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
