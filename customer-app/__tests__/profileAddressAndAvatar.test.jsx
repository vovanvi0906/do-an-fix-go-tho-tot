import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import AvatarSourceSheet from '../src/features/profile/components/AvatarSourceSheet';
import DefaultAddressField from '../src/features/profile/components/DefaultAddressField';
import { customerAddressService } from '../src/features/profile/services/customerAddressService';
import { apiClient } from '../src/services/api/apiClient';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn() } }));
jest.mock('../src/features/booking/components/BookingLocationPicker', () => 'BookingLocationPicker');
const saved = { id: 'home', street: '12 Nguyễn Văn Lượng', ward: 'Phường 16', city: 'TP.HCM', latitude: 10.8, longitude: 106.7, isDefault: true };
beforeEach(() => { jest.clearAllMocks(); apiClient.get.mockResolvedValue([saved]); });

it('offers separate camera, library and cancel actions', () => {
  const camera = jest.fn(), library = jest.fn(), close = jest.fn();
  const ui = render(<AvatarSourceSheet visible onCamera={camera} onLibrary={library} onClose={close} />);
  fireEvent.press(ui.getByText('Chụp ảnh mới'));
  fireEvent.press(ui.getByText('Chọn từ thư viện'));
  fireEvent.press(ui.getByText('Hủy'));
  expect(camera).toHaveBeenCalledTimes(1);
  expect(library).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it('loads the saved address and updates it from the confirmed pin', async () => {
  const ui = render(<DefaultAddressField userId="customer" />);
  await ui.findByText('12 Nguyễn Văn Lượng, Phường 16, TP.HCM');
  fireEvent.press(ui.getByLabelText('Chỉnh sửa địa chỉ mặc định'));
  const picker = ui.UNSAFE_getByType('BookingLocationPicker');
  expect(picker.props.initial).toEqual({ lat: 10.8, lng: 106.7 });
  apiClient.patch.mockResolvedValue({ ...saved, street: '34 Lê Đức Thọ', ward: '', city: '' });
  await act(async () => picker.props.onConfirm({ lat: 10.81, lng: 106.71, addressText: '34 Lê Đức Thọ' }));
  expect(apiClient.patch).toHaveBeenCalledWith('/customers/me/addresses/home', expect.objectContaining({ street: '34 Lê Đức Thọ', ward: '', city: '', latitude: 10.81, longitude: 106.71, isDefault: true }));
  await ui.findByText('34 Lê Đức Thọ');
});

it('creates the first default address and rejects incomplete coordinates', async () => {
  apiClient.post.mockResolvedValue(saved);
  await customerAddressService.saveDefault(null, { lat: 10.8, lng: 106.7, addressText: 'Nhà mới' });
  expect(apiClient.post).toHaveBeenCalledWith('/customers/me/addresses', expect.objectContaining({ street: 'Nhà mới', isDefault: true }));
  await expect(customerAddressService.saveDefault(null, { addressText: 'Nhà mới' })).rejects.toThrow('xác nhận điểm');
  expect(apiClient.post).toHaveBeenCalledTimes(1);
});

it('keeps the saved address when saving fails and allows a reload', async () => {
  const ui = render(<DefaultAddressField userId="customer" />);
  await ui.findByText('12 Nguyễn Văn Lượng, Phường 16, TP.HCM');
  fireEvent.press(ui.getByLabelText('Chỉnh sửa địa chỉ mặc định'));
  apiClient.patch.mockRejectedValue(new Error('Không lưu được địa chỉ'));
  await act(async () => ui.UNSAFE_getByType('BookingLocationPicker').props.onConfirm({ lat: 10.81, lng: 106.71, addressText: 'Nhà mới' }));
  expect(ui.getByText('12 Nguyễn Văn Lượng, Phường 16, TP.HCM')).toBeTruthy();
  expect(ui.getByRole('alert')).toHaveTextContent('Không lưu được địa chỉ');
  fireEvent.press(ui.getByText('Tải lại địa chỉ'));
  await waitFor(() => expect(ui.queryByRole('alert')).toBeNull());
});
