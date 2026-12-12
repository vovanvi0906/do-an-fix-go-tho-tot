import React from 'react';
jest.mock('../src/services/api/voucherService', () => ({ voucherService: { list: jest.fn(async () => []) }, toVoucherTicket: value => value }));
jest.mock('../src/features/services/hooks/useCatalogRealtime', () => ({ useCatalogRealtime: jest.fn() }));
import { Text, TouchableOpacity, View } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => null),
  removeItem: jest.fn(async () => null),
}));

jest.mock('../src/services/api/catalogService', () => ({
  catalogService: {
    getCategories: jest.fn(),
    getServices: jest.fn(),
  },
}));

import { catalogService } from '../src/services/api/catalogService';
import { useHomeData } from '../src/features/home/hooks/useHomeData';

function HomeDataProbe() {
  const { data, isLoading, refetch } = useHomeData();
  return (
    <View>
      <Text testID="loading-state">{String(isLoading)}</Text>
      <Text testID="cat-count">{data.categories.length}</Text>
      <Text testID="svc-count">{data.popularServices.length}</Text>
      <TouchableOpacity testID="btn-focus-refresh" onPress={() => refetch(false)}>
        <Text>Focus</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="btn-force-refresh" onPress={() => refetch(true)}>
        <Text>Force</Text>
      </TouchableOpacity>
    </View>
  );
}

describe('useHomeData loading optimization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    catalogService.getCategories.mockResolvedValue([
      { id: 'c1', name: 'Sửa điện', slug: 'sua-dien' },
    ]);
    catalogService.getServices.mockResolvedValue([
      { id: 's1', name: 'Thay ổ cắm', basePrice: 120000, category: { name: 'Sửa điện' } },
    ]);
  });

  it('loads categories and services once and never re-enables skeleton on subsequent refreshes', async () => {
    const ui = render(<HomeDataProbe />);

    await waitFor(() => {
      expect(ui.getByTestId('loading-state').props.children).toBe('false');
      expect(ui.getByTestId('cat-count').props.children).toBe(1);
      expect(ui.getByTestId('svc-count').props.children).toBe(1);
    });

    expect(catalogService.getCategories).toHaveBeenCalledTimes(1);
    expect(catalogService.getServices).toHaveBeenCalledTimes(1);

    // Rapid focus switch within TTL should not re-fetch or flip isLoading to true
    await act(async () => {
      fireEvent.press(ui.getByTestId('btn-focus-refresh'));
    });
    expect(ui.getByTestId('loading-state').props.children).toBe('false');
    expect(catalogService.getCategories).toHaveBeenCalledTimes(1);

    // Explicit pull-to-refresh (force=true) refreshes quietly without resetting isLoading to true
    await act(async () => {
      fireEvent.press(ui.getByTestId('btn-force-refresh'));
    });
    await waitFor(() => {
      expect(catalogService.getCategories).toHaveBeenCalledTimes(2);
      expect(catalogService.getServices).toHaveBeenCalledTimes(2);
    });
    expect(ui.getByTestId('loading-state').props.children).toBe('false');
  });
});
