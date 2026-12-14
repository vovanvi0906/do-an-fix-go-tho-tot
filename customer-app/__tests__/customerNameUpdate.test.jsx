import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import EditFieldScreen from '../app/(user)/profile/edit-field';
import { profileService } from '../src/features/auth/services/profileService';
import { apiClient } from '../src/services/api/apiClient';
import { AppAlert } from '../src/components/feedback/appAlert';

const mockBack = jest.fn(), mockUpdate = jest.fn();
let mockParams, mockUser;
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }), useLocalSearchParams: () => mockParams }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', FontAwesome: 'FontAwesome' }));
jest.mock('@expo-google-fonts/inter', () => ({ useFonts: () => [true] }));
jest.mock('../src/features/auth', () => ({ useAuth: () => ({ user: mockUser, updateUser: mockUpdate }), otpService: {} }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { patch: jest.fn(), get: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { field: 'name', value: 'Văn An' };
  mockUser = { id: 'customer', fullName: 'Nguyễn Văn An', customerProfile: { fullName: 'Nguyễn Văn An' } };
  jest.spyOn(AppAlert, 'alert').mockImplementation(() => {});
  apiClient.patch.mockImplementation(async (_url, body) => ({ id: 'profile', fullName: body.fullName }));
});
afterEach(() => jest.restoreAllMocks());

it.each([
  ['name', 'Văn Bình', 'Nguyễn Văn Bình'],
  ['surname', 'Trần', 'Trần Văn An'],
])('persists %s through the customer API before updating local state', async (field, value, fullName) => {
  mockParams = { field, value: '' };
  const ui = render(<EditFieldScreen />);
  fireEvent.changeText(ui.getByPlaceholderText(field === 'name' ? 'Nhập tên của bạn' : 'Nhập họ của bạn'), value);
  fireEvent.press(ui.getByText(field === 'name' ? 'Cập nhật tên' : 'Cập nhật họ'));
  await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ fullName, customerProfile: expect.objectContaining({ fullName }) })));
  expect(apiClient.patch).toHaveBeenCalledWith('/customers/me', { fullName });
  expect(AppAlert.alert).toHaveBeenCalledWith('Cập nhật thành công', expect.any(String), expect.any(Array));
  expect(mockBack).not.toHaveBeenCalled();
  AppAlert.alert.mock.calls[0][2][0].onPress();
  expect(mockBack).toHaveBeenCalledTimes(1);
});

it('keeps the existing name and reports a server failure', async () => {
  apiClient.patch.mockRejectedValue(new Error('Không kết nối được máy chủ'));
  const ui = render(<EditFieldScreen />);
  fireEvent.changeText(ui.getByPlaceholderText('Nhập tên của bạn'), 'Tên mới');
  fireEvent.press(ui.getByText('Cập nhật tên'));
  await waitFor(() => expect(AppAlert.alert).toHaveBeenCalledWith('Chưa cập nhật được thông tin', 'Không kết nối được máy chủ'));
  expect(mockUpdate).not.toHaveBeenCalled();
  expect(mockBack).not.toHaveBeenCalled();
});

it('does not add a fabricated given name when editing a one-word name', async () => {
  mockUser = { id: 'customer', customerProfile: { fullName: 'Vĩ' } };
  mockParams = { field: 'surname', value: 'Vĩ' };
  const ui = render(<EditFieldScreen />);
  fireEvent.changeText(ui.getByPlaceholderText('Nhập họ của bạn'), 'Trần');
  fireEvent.press(ui.getByText('Cập nhật họ'));
  await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/customers/me', { fullName: 'Trần' }));
});

it('uses the persisted customer name when refreshing the profile', async () => {
  apiClient.get.mockResolvedValue({ id: 'customer', name: 'Tên cũ từ Google', customerProfile: { fullName: 'Nguyễn Văn Bình' } });
  const profile = await profileService.getProfile();
  expect(profile.fullName).toBe('Nguyễn Văn Bình');
});

it('rejects an unconfirmed name response', async () => {
  apiClient.patch.mockResolvedValue({ id: 'profile', fullName: 'Tên cũ' });
  await expect(profileService.updateName('Tên mới')).rejects.toThrow('chưa xác nhận tên mới');
});
