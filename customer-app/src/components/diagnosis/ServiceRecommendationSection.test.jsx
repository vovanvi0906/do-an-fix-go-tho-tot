jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ServiceRecommendationSection from './ServiceRecommendationSection';
import { catalogService } from '../../services/api/catalogService';
jest.mock('../../services/api/catalogService', () => ({ catalogService: { getServicesPage: jest.fn() } }));
const rows = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, name: `Dịch vụ ${i}`, targetId: 'fridge', categoryId: 'cold', basePrice: 100000, isActive: true }));
it('shows every active service and loads only the selected target when browsing', async () => {
  catalogService.getServicesPage.mockResolvedValue({ items: [...rows, { ...rows[0], id: 'foreign', targetId: 'washer', name: 'Máy giặt' }], hasMore: false });
  const onSelectService = jest.fn();
  const screen = render(<ServiceRecommendationSection targetId="fridge" categoryId="cold" suggestedServices={rows} onSelectService={onSelectService} />);
  expect(screen.getAllByText(/^Dịch vụ \d/)).toHaveLength(8);
  expect(catalogService.getServicesPage).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Xem tất cả dịch vụ'));
  await waitFor(() => expect(catalogService.getServicesPage).toHaveBeenCalledWith('cold', 'fridge', { page: 1, search: '' }));
  await waitFor(() => expect(screen.getAllByText('Dịch vụ 7').length).toBeGreaterThan(0));
  expect(screen.queryByText('Máy giặt')).toBeNull();
  fireEvent.changeText(screen.getByPlaceholderText('Tìm tên dịch vụ'), 'Dịch vụ 7');
  await waitFor(() => expect(catalogService.getServicesPage).toHaveBeenLastCalledWith('cold', 'fridge', { page: 1, search: 'Dịch vụ 7' }));
  await waitFor(() => expect(screen.getAllByText('Dịch vụ 7').length).toBeGreaterThan(0));
  fireEvent.press(screen.getAllByText('Dịch vụ 7').at(-1));
  expect(onSelectService).toHaveBeenCalledWith('s7', { manual: true });
});
it('supports retry after a catalog network failure', async () => {
  catalogService.getServicesPage.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ items: [], hasMore: false });
  const screen = render(<ServiceRecommendationSection targetId="fridge" categoryId="cold" />);
  fireEvent.press(screen.getByText('Xem tất cả dịch vụ'));
  await waitFor(() => expect(screen.getByText('Thử lại')).toBeTruthy());
  fireEvent.press(screen.getByText('Thử lại'));
  await waitFor(() => expect(screen.getByText('Chưa tìm thấy dịch vụ phù hợp. Thử từ khóa khác hoặc đổi thiết bị.')).toBeTruthy());
});

it('shows the confirmed device, clears search, and closes the catalog', async () => {
  catalogService.getServicesPage.mockResolvedValue({ items: rows, hasMore: false });
  const screen = render(<ServiceRecommendationSection targetId="fridge" categoryId="cold" targetName="Tủ lạnh" onSelectService={jest.fn()} />);
  fireEvent.press(screen.getByText('Xem tất cả dịch vụ'));
  await waitFor(() => expect(screen.getByText('Tủ lạnh')).toBeTruthy());
  await waitFor(() => expect(screen.getByText('8 dịch vụ')).toBeTruthy());
  fireEvent.changeText(screen.getByPlaceholderText('Tìm tên dịch vụ'), 'sửa');
  await waitFor(() => expect(catalogService.getServicesPage).toHaveBeenLastCalledWith('cold', 'fridge', { page: 1, search: 'sửa' }));
  fireEvent.press(screen.getByLabelText('Xóa tìm kiếm'));
  await waitFor(() => expect(catalogService.getServicesPage).toHaveBeenLastCalledWith('cold', 'fridge', { page: 1, search: '' }));
  fireEvent.press(screen.getByLabelText('Đóng danh sách dịch vụ'));
  expect(screen.queryByPlaceholderText('Tìm tên dịch vụ')).toBeNull();
});
