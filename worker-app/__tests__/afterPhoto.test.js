import { manipulateAsync } from 'expo-image-manipulator';
jest.mock('expo-image-manipulator', () => ({ manipulateAsync: jest.fn(async () => ({ uri: 'file:///cropped.jpg' })), SaveFormat: { JPEG: 'jpeg' } }));
import React from 'react';
import { fireEvent, render, waitFor, act } from '@testing-library/react-native';
import { AfterPhotoCapture } from '../src/features/orders/components/AfterPhotoCapture';
import { jobReadiness } from '../src/features/orders/jobReadiness';
import { orderService } from '../src/services/api/orderService';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
const mockTake = jest.fn();
jest.mock('expo-camera', () => {
  const React = require('react'), { View } = require('react-native');
  return { useCameraPermissions: () => [{ granted: true }, jest.fn()],
    CameraView: React.forwardRef((props, ref) => {
      React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTake }));
      return <View testID="after-camera" {...props} />;
    }) };
});
jest.mock('../src/services/api/orderService', () => ({ orderService: { uploadAfterMedia: jest.fn(), uploadImage: jest.fn() } }));
jest.mock('../src/features/face-verification/utils/captureFiles', () => ({ deleteCaptureFile: jest.fn(async () => {}) }));
const now = Date.now();
const order = { id: 'o', status: 'ARRIVED', images: [], statusHistory: [{ status: 'ARRIVED', createdAt: new Date(now - 10000).toISOString() }] };
const proof = { id: 'p', orderId: 'o', purpose: 'ORDER', templateVersion: 1, consumedAt: null,
  issuedAt: new Date(now - 1000).toISOString(), expiresAt: new Date(now + 60000).toISOString() };
const face = { canVerifyOrder: true, canUseOrderProof: true, orderProof: proof };
beforeEach(() => {
  jest.clearAllMocks(); mockTake.mockResolvedValue({ uri: 'file:///after.jpg' });
  orderService.uploadAfterMedia.mockResolvedValue({ success: true, data: { url: 'https://storage.invalid/after.jpg' } });
  orderService.uploadImage.mockResolvedValue({ success: true, image: { orderId: 'o', type: 'AFTER', url: 'https://storage.invalid/after.jpg' } });
});
async function capture(ui) {
  fireEvent.press(ui.getByText('Chụp ảnh sau khi làm'));
  fireEvent(ui.getByTestId('after-camera'), 'cameraReady');
  await act(async () => fireEvent.press(ui.getByLabelText('Chụp ảnh')));
  fireEvent(ui.getByLabelText('Ảnh cần căn chỉnh'), 'load', { nativeEvent: { source: { width: 1200, height: 1600 } } });
}
it('AC-07/11 double tap uploads bytes once, then persists URL and awaits refetch', async () => {
  const saved = jest.fn(async () => {});
  const ui = render(<AfterPhotoCapture orderId="o" enabled onSaved={saved} />);
  await capture(ui);
  await act(async () => { fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc')); fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc')); });
  expect(orderService.uploadAfterMedia).toHaveBeenCalledTimes(1);
  expect(orderService.uploadAfterMedia).toHaveBeenCalledWith('o', 'file:///cropped.jpg', expect.anything());
  expect(manipulateAsync).toHaveBeenCalledTimes(1);
  expect(orderService.uploadImage).toHaveBeenCalledWith('o', { type: 'AFTER', url: 'https://storage.invalid/after.jpg' }, expect.anything());
  expect(saved).toHaveBeenCalledTimes(1);
});
it('AC-09 failed storage does not persist image/start; same capture can retry', async () => {
  orderService.uploadAfterMedia.mockRejectedValueOnce(Error('Storage unavailable'));
  const ui = render(<AfterPhotoCapture orderId="o" enabled onSaved={jest.fn()} />);
  await capture(ui); await act(async () => fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc')));
  expect(orderService.uploadImage).not.toHaveBeenCalled();
  expect(ui.getByText(/Storage unavailable/)).toBeTruthy();
  await act(async () => fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc')));
  expect(mockTake).toHaveBeenCalledTimes(1); expect(orderService.uploadImage).toHaveBeenCalledTimes(1);
});
it('AC-10 DB save retry reuses uploaded URL rather than uploading again', async () => {
  orderService.uploadImage.mockRejectedValueOnce(Error('Timeout'));
  const ui = render(<AfterPhotoCapture orderId="o" enabled onSaved={jest.fn()} />);
  await capture(ui); await act(async () => fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc')));
  await act(async () => fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc')));
  expect(orderService.uploadAfterMedia).toHaveBeenCalledTimes(1);
  expect(orderService.uploadAfterMedia).toHaveBeenCalledWith('o', 'file:///cropped.jpg', expect.anything());
  expect(manipulateAsync).toHaveBeenCalledTimes(1);
  expect(orderService.uploadImage).toHaveBeenCalledTimes(2);
});
it('AC-12 expired proof closes the scene camera and prevents persistence', async () => {
  const ui = render(<AfterPhotoCapture orderId="o" enabled onSaved={jest.fn()} />);
  await capture(ui);
  ui.rerender(<AfterPhotoCapture orderId="o" enabled={false} onSaved={jest.fn()} />);
  expect(ui.getByText('Gửi ảnh & kết thúc công việc')).toBeDisabled();
  fireEvent.press(ui.getByText('Gửi ảnh & kết thúc công việc'));
  expect(orderService.uploadAfterMedia).not.toHaveBeenCalled();
});

it('keeps capture in review and retakes without uploading or finishing prematurely', async () => {
  const finish = jest.fn();
  const ui = render(<AfterPhotoCapture orderId="o" enabled onSaved={finish} />);
  await capture(ui);
  expect(ui.getByText('Kiểm tra ảnh')).toBeTruthy();
  expect(ui.getByText('Gửi ảnh & kết thúc công việc')).toBeTruthy();
  expect(orderService.uploadAfterMedia).not.toHaveBeenCalled();
  expect(finish).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Chụp lại'));
  expect(ui.getByTestId('after-camera')).toBeTruthy();
  expect(ui.queryByText('Gửi ảnh & kết thúc công việc')).toBeNull();
  expect(orderService.uploadAfterMedia).not.toHaveBeenCalled();
});
