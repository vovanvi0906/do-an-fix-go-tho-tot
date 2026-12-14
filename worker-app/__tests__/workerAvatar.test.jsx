import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import WorkerAvatarEditor from '../src/features/profile/components/WorkerAvatarEditor';
import { useAuth } from '../src/features/auth';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/auth', () => ({ useAuth: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(), launchImageLibraryAsync: jest.fn(),
}));
const upload = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ user: { id: 'worker', avatarUrl: 'https://example.com/old.jpg' }, uploadAvatar: upload });
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
  ImagePicker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///camera.jpg' }] });
  ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///library.jpg' }] });
  upload.mockResolvedValue({ avatarUrl: 'https://example.com/new.jpg' });
});

it.each([
  ['Chụp ảnh mới', 'file:///camera.jpg'],
  ['Chọn từ thư viện', 'file:///library.jpg'],
])('uploads the image selected with %s and shows the saved avatar', async (label, uri) => {
  const busy = jest.fn();
  const ui = render(<WorkerAvatarEditor onBusyChange={busy} />);
  fireEvent.press(ui.getByLabelText('Đổi ảnh đại diện thợ'));
  fireEvent.press(ui.getByText(label));
  await ui.findByText('Đã cập nhật ảnh đại diện');
  expect(upload).toHaveBeenCalledWith(uri);
  expect(ui.getByLabelText('Ảnh đại diện thợ').props.source.uri).toBe('https://example.com/new.jpg');
  expect(busy).toHaveBeenLastCalledWith(false);
});

it('keeps the current avatar when photo selection is cancelled', async () => {
  ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: true });
  const ui = render(<WorkerAvatarEditor />);
  fireEvent.press(ui.getByText('Đổi ảnh đại diện'));
  fireEvent.press(ui.getByText('Chọn từ thư viện'));
  await waitFor(() => expect(ui.getByLabelText('Đổi ảnh đại diện thợ')).toHaveAccessibilityState({ busy: false }));
  expect(upload).not.toHaveBeenCalled();
  expect(ui.getByLabelText('Ảnh đại diện thợ').props.source.uri).toContain('old.jpg');
});

it('explains missing camera permission without starting an upload', async () => {
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });
  const ui = render(<WorkerAvatarEditor />);
  fireEvent.press(ui.getByText('Đổi ảnh đại diện'));
  fireEvent.press(ui.getByText('Chụp ảnh mới'));
  await ui.findByText('Vui lòng cho phép truy cập máy ảnh trong cài đặt điện thoại.');
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  expect(upload).not.toHaveBeenCalled();
});

it('preserves the current avatar after an upload failure and allows another attempt', async () => {
  upload.mockRejectedValueOnce(new Error('Mạng bị gián đoạn'));
  const ui = render(<WorkerAvatarEditor />);
  fireEvent.press(ui.getByText('Đổi ảnh đại diện'));
  fireEvent.press(ui.getByText('Chọn từ thư viện'));
  await ui.findByText('Mạng bị gián đoạn');
  expect(ui.getByLabelText('Ảnh đại diện thợ').props.source.uri).toContain('old.jpg');
  fireEvent.press(ui.getByText('Đổi ảnh đại diện'));
  fireEvent.press(ui.getByText('Chọn từ thư viện'));
  await ui.findByText('Đã cập nhật ảnh đại diện');
  expect(upload).toHaveBeenCalledTimes(2);
});
