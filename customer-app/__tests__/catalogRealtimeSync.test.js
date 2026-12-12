import React from 'react';
jest.mock('../src/services/api/voucherService', () => ({ voucherService: { list: jest.fn(async () => []) }, toVoucherTicket: value => value }));
import { Text, View, AppState } from 'react-native';
import { act, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockListeners = new Map();
jest.mock('../src/services/socket/socketService', () => ({
  socketService: {
    connect: jest.fn(),
    on: jest.fn((event, cb) => {
      if (!mockListeners.has(event)) mockListeners.set(event, new Set());
      mockListeners.get(event).add(cb);
    }),
    off: jest.fn((event, cb) => mockListeners.get(event)?.delete(cb)),
  },
}));

jest.mock('../src/services/api/apiClient', () => ({
  apiClient: { get: jest.fn() },
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));

jest.mock('../src/theme', () => {
  const palettes = require('../src/theme/palettes');
  return { ...palettes, useAppTheme: jest.fn(() => ({ colors: palettes.lightColors, isDark: false })) };
});

jest.mock('../src/services/api/catalogService', () => ({
  catalogService: {
    getCategories: jest.fn(),
    getServices: jest.fn(),
  },
}));

import { apiClient } from '../src/services/api/apiClient';
import { catalogService } from '../src/services/api/catalogService';
import { serviceCatalogService } from '../src/features/services/services/serviceCatalog.service';
import { usePriceList } from '../src/features/services/hooks/usePriceList';
import { useHomeData } from '../src/features/home/hooks/useHomeData';
import { CategoryDetailModal } from '../src/features/home/components/CategoryDetailModal';
import { darkColors, useAppTheme } from '../src/theme';
import { mapServerOrders } from '../src/services/storage/mapServerOrders';

const emitSocket = (event, payload) => {
  mockListeners.get(event)?.forEach((cb) => cb(payload));
};

function PriceProbe() {
  const { filteredTargets } = usePriceList();
  const svc = filteredTargets?.[0]?.services?.[0];
  return <Text testID="svc-price">{svc ? `${svc.name}:${svc.basePrice}` : 'empty'}</Text>;
}

function HomeProbe() {
  const { data } = useHomeData();
  const svc = data.popularServices?.[0];
  return <Text testID="home-price">{svc ? `${svc.name}:${svc.basePrice}` : 'empty'}</Text>;
}

describe('Customer realtime service price sync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListeners.clear();
  });

  it('fetches live DB catalog tree instead of returning stale AsyncStorage cache', async () => {
    await AsyncStorage.setItem(
      '@fixgo_services_tree_cache',
      JSON.stringify({ timestamp: Date.now(), data: [{ id: 'cat-1', name: 'Old', targets: [] }] }),
    );
    const freshTree = [
      { id: 'cat-1', name: 'Sửa điện', targets: [{ id: 't1', name: 'Ổ cắm', services: [{ id: 's1', name: 'Thay ổ cắm', basePrice: 185000 }] }] },
    ];
    apiClient.get.mockResolvedValueOnce(freshTree);

    const result = await serviceCatalogService.getServicesTree();
    expect(apiClient.get).toHaveBeenCalledWith('/service-categories/tree');
    expect(result).toEqual(freshTree);

    apiClient.get.mockRejectedValueOnce(new Error('Network offline'));
    const fallback = await serviceCatalogService.getServicesTree();
    expect(fallback).toEqual(freshTree);
  });

  it('refreshes usePriceList live prices on catalog:updated and AppState active', async () => {
    apiClient.get
      .mockResolvedValueOnce([{ id: 'c1', name: 'Điện', targets: [{ id: 't1', name: 'Ổ cắm', services: [{ id: 's1', name: 'Thay ổ', basePrice: 120000 }] }] }])
      .mockResolvedValueOnce([{ id: 'c1', name: 'Điện', targets: [{ id: 't1', name: 'Ổ cắm', services: [{ id: 's1', name: 'Thay ổ', basePrice: 245000 }] }] }])
      .mockResolvedValueOnce([{ id: 'c1', name: 'Điện', targets: [{ id: 't1', name: 'Ổ cắm', services: [{ id: 's1', name: 'Thay ổ', basePrice: 0 }] }] }]);

    const appListeners = [];
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_evt, fn) => {
      appListeners.push(fn);
      return { remove: jest.fn() };
    });

    const ui = render(<PriceProbe />);
    await waitFor(() => expect(ui.getByTestId('svc-price').props.children).toBe('Thay ổ:120000'));

    await act(async () => { emitSocket('catalog:updated', { action: 'update' }); });
    await waitFor(() => expect(ui.getByTestId('svc-price').props.children).toBe('Thay ổ:245000'));

    await act(async () => { appListeners.forEach((fn) => fn('background')); appListeners.forEach((fn) => fn('active')); });
    await waitFor(() => expect(ui.getByTestId('svc-price').props.children).toBe('Thay ổ:0'));
    spy.mockRestore();
  });

  it('refreshes useHomeData prices when service.updated is emitted and preserves 0đ price in mapServerOrders', async () => {
    catalogService.getCategories.mockResolvedValue([{ id: 'c1', name: 'Điện', slug: 'dien' }]);
    catalogService.getServices
      .mockResolvedValueOnce([{ id: 's1', name: 'Sửa đèn', basePrice: 100000, category: { name: 'Điện' } }])
      .mockResolvedValueOnce([{ id: 's1', name: 'Sửa đèn', basePrice: 175000, category: { name: 'Điện' } }]);

    const ui = render(<HomeProbe />);
    await waitFor(() => expect(ui.getByTestId('home-price').props.children).toBe('Sửa đèn:100000'));

    await act(async () => { emitSocket('service.updated', { id: 's1', basePrice: 175000 }); });
    await waitFor(() => expect(ui.getByTestId('home-price').props.children).toBe('Sửa đèn:175000'));

    const mapped = mapServerOrders([{ id: 'ord-1', estimatedPrice: 0, finalPrice: 0, service: { name: 'Khảo sát' } }]);
    expect(mapped[0].price).toBe(0);
  });

  it('applies active dark theme palette to CategoryDetailModal and renders live 0đ prices', async () => {
    useAppTheme.mockReturnValue({ colors: darkColors, isDark: true });
    apiClient.get.mockResolvedValueOnce([
      {
        id: 'cat-el',
        name: 'Sửa điện',
        slug: 'sua-dien',
        targets: [
          {
            id: 't-socket',
            name: 'Ổ cắm điện',
            services: [{ id: 's-1', name: 'Di dời ổ cắm', basePrice: 0, unit: 'điểm' }],
          },
        ],
      },
    ]);

    const ui = render(
      <CategoryDetailModal
        visible
        category={{ id: 'cat-el', name: 'Sửa điện', slug: 'sua-dien' }}
        onClose={jest.fn()}
        onSelectSubService={jest.fn()}
      />,
    );

    await waitFor(() => expect(ui.getByText('Di dời ổ cắm')).toBeTruthy());
    expect(ui.getByText('0 đ / điểm')).toBeTruthy();
    const sheet = ui.UNSAFE_getByProps({ nativeID: 'category-detail-sheet' });
    expect(sheet.props.style.backgroundColor).toBe(darkColors.surface);
  });
});
