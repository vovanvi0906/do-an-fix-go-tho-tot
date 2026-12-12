import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import ServiceListScreen from '../src/features/services/screens/ServiceListScreen';
import { catalogService } from '../src/services/api/catalogService';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn() }), useLocalSearchParams: () => ({}) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('lucide-react-native', () => ({ AlertCircle: 'AlertCircle', Search: 'Search' }));
jest.mock('../src/features/services/hooks/useCatalogRealtime', () => ({ useCatalogRealtime: jest.fn() }));
jest.mock('../src/services/api/catalogService', () => ({ catalogService: { getServicesPage: jest.fn() } }));
jest.mock('../src/components/ui/Button', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return { Button: ({ children, ...props }) => <Pressable {...props}><Text>{children}</Text></Pressable> };
});

const service = { id: 'repair', name: 'Sửa ổ cắm', categoryId: 'electric', targetId: 'socket',
  category: { id: 'electric', name: 'Sửa điện' }, basePrice: 0, unit: 'lần' };
const page = (items = [service], hasMore = false) => ({ items, total: items.length, page: 1, hasMore });

beforeEach(() => { jest.clearAllMocks(); });

it('loads real service rows and opens booking with the selected service, target and zero price', async () => {
  catalogService.getServicesPage.mockResolvedValue(page());
  const ui = render(<ServiceListScreen />);
  await waitFor(() => expect(ui.getByText('Sửa ổ cắm')).toBeTruthy());
  expect(ui.getByText('Sửa điện')).toBeTruthy();
  expect(ui.getByText('0 đ/lần')).toBeTruthy();
  fireEvent.press(ui.getByLabelText('Đặt dịch vụ Sửa ổ cắm'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(user)/booking/create-booking', params: {
    serviceId: 'repair', serviceName: 'Sửa ổ cắm', categoryId: 'electric', categoryName: 'Sửa điện',
    targetId: 'socket', basePrice: '0',
  } });
});

it('loads the next page and keeps already displayed services without duplicates', async () => {
  const next = { ...service, id: 'next', name: 'Thay vòi nước' };
  catalogService.getServicesPage.mockResolvedValueOnce(page([service], true))
    .mockResolvedValueOnce(page([service, next]));
  const ui = render(<ServiceListScreen />);
  await waitFor(() => expect(ui.getByText('Xem thêm dịch vụ')).toBeTruthy());
  fireEvent.press(ui.getByText('Xem thêm dịch vụ'));
  await waitFor(() => expect(ui.getByText('Thay vòi nước')).toBeTruthy());
  expect(ui.getAllByText('Sửa ổ cắm')).toHaveLength(1);
  expect(catalogService.getServicesPage).toHaveBeenLastCalledWith(undefined, undefined,
    { page: 2, limit: 20, search: '' });
});

it('searches the full catalog and shows a useful empty state', async () => {
  catalogService.getServicesPage.mockResolvedValueOnce(page()).mockResolvedValue(page([]));
  const ui = render(<ServiceListScreen />);
  await waitFor(() => expect(ui.getByText('Sửa ổ cắm')).toBeTruthy());
  fireEvent.changeText(ui.getByLabelText('Tìm dịch vụ'), 'máy lạnh');
  await waitFor(() => expect(catalogService.getServicesPage).toHaveBeenLastCalledWith(undefined, undefined,
    { page: 1, limit: 20, search: 'máy lạnh' }));
  await waitFor(() => expect(ui.getByText('Không tìm thấy dịch vụ')).toBeTruthy());
  expect(ui.queryByText('Sửa ổ cắm')).toBeNull();
});

it('allows retrying a failed catalog request', async () => {
  catalogService.getServicesPage.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(page());
  const ui = render(<ServiceListScreen />);
  await waitFor(() => expect(ui.getByText('Chưa tải được dịch vụ')).toBeTruthy());
  fireEvent.press(ui.getByText('Thử lại'));
  await waitFor(() => expect(ui.getByText('Sửa ổ cắm')).toBeTruthy());
  expect(ui.queryByText('Chưa tải được dịch vụ')).toBeNull();
});

it('keeps the latest search results when an older request finishes later', async () => {
  let resolvePrevious;
  catalogService.getServicesPage.mockImplementationOnce(() => new Promise(resolve => { resolvePrevious = resolve; }))
    .mockResolvedValueOnce(page([{ ...service, id: 'ac', name: 'Vệ sinh máy lạnh' }]));
  const ui = render(<ServiceListScreen />);
  fireEvent.changeText(ui.getByLabelText('Tìm dịch vụ'), 'máy lạnh');
  await waitFor(() => expect(ui.getByText('Vệ sinh máy lạnh')).toBeTruthy());
  await act(async () => { resolvePrevious(page()); });
  expect(ui.queryByText('Sửa ổ cắm')).toBeNull();
  expect(ui.getByText('Vệ sinh máy lạnh')).toBeTruthy();
});
