// FaceID UI regression tests for 21fc72b: fail-closed states, cancel, permission, retry.
import React from 'react';
import { AppState } from 'react-native';
import { AppAlert as Alert } from '../src/components/feedback/appAlert';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import FaceScreen from '../app/(worker)/verification/face';
import { apiClient } from '../src/services/api/apiClient';
import { faceShortLabel } from '../src/features/face-verification/utils/faceStatus';

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockParams = {};
jest.mock('expo-router', () => ({ useNavigation: () => ({ getState: () => ({ routes: [], index: 0 }) }), useLocalSearchParams: () => mockParams, useRouter: () => ({ back: mockBack, replace: mockReplace }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/face-verification/components/LiveFaceCamera', () => ({
  LiveFaceCamera: ({ visible, onCapture }) => visible ? require('react').createElement(mockCaptureButton, { onCapture }) : null,
}));
function mockCaptureButton({ onCapture }) {
  const { TouchableOpacity, Text } = require('react-native');
  return <TouchableOpacity onPress={() => onCapture('file:///face.jpg')}><Text>Chụp thử</Text></TouchableOpacity>;
}
jest.mock('expo-crypto', () => ({ randomUUID: () => 'synthetic-request-key' }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), post: jest.fn(), delete: jest.fn() } }));
jest.mock('expo-image-picker', () => ({ requestCameraPermissionsAsync: jest.fn(), launchCameraAsync: jest.fn(), CameraType: { front: 'front' } }));

const ready = { enrollmentStatus: 'NOT_ENROLLED', canEnroll: true, canVerifyDaily: false, canVerifyOrder: false, consentRequired: false, requiredConsentVersion: 'v1', blockers: [] };
const sessionPosts = () => apiClient.post.mock.calls.filter(([url]) => url === '/workers/me/face/sessions');
beforeEach(() => {
  jest.useFakeTimers(); jest.clearAllMocks(); mockParams = { mode: 'enrollment' };
  apiClient.get.mockResolvedValue(ready);
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});
afterEach(() => { act(() => jest.runOnlyPendingTimers()); jest.useRealTimers(); });

it('camera permission denied: explains, opens no backend session', async () => {
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByRole('checkbox')).toHaveAccessibilityState({ checked: false }));
  fireEvent.press(ui.getByRole('checkbox'));
  await waitFor(() => expect(ui.getByText('Chụp khuôn mặt')).toBeEnabled());
  fireEvent.press(ui.getByText('Chụp khuôn mặt'));
  await waitFor(() => expect(ui.getByText(/Cần quyền camera/)).toBeTruthy());
  expect(sessionPosts()).toHaveLength(0);
});

it('cancel while the permission dialog is open: leaves and never creates a session', async () => {
  let grant;
  ImagePicker.requestCameraPermissionsAsync.mockReturnValue(new Promise(resolve => { grant = resolve; }));
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByRole('checkbox')).toHaveAccessibilityState({ checked: false }));
  fireEvent.press(ui.getByRole('checkbox'));
  await waitFor(() => expect(ui.getByText('Chụp khuôn mặt')).toBeEnabled());
  fireEvent.press(ui.getByText('Chụp khuôn mặt'));
  fireEvent.press(ui.getByLabelText('Quay lại và hủy xác thực'));
  expect(mockBack).toHaveBeenCalled();
  await act(async () => grant({ granted: true }));
  expect(sessionPosts()).toHaveLength(0);
});

it('status API error is shown as an error with retry, never as "not enrolled"', async () => {
  apiClient.get.mockRejectedValueOnce(new Error('500'));
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText(/Không tải được trạng thái/)).toBeTruthy());
  expect(ui.queryByText(/Chưa có mẫu khuôn mặt/)).toBeNull();
  expect(ui.getByText('Chụp ảnh — chưa sẵn sàng')).toBeDisabled();
  fireEvent.press(ui.getByText('Kiểm tra lại trạng thái'));
  await waitFor(() => expect(ui.getByText('Chụp ảnh — chưa sẵn sàng')).toBeDisabled());
  expect(ui.getByRole('checkbox')).toHaveAccessibilityState({ checked: false });
  fireEvent.press(ui.getByRole('checkbox'));
  await waitFor(() => expect(ui.getByText('Chụp khuôn mặt')).toBeEnabled());
});

it.each([
  ['PAD_NOT_EVALUATED', /Kiểm tra người thật chưa sẵn sàng/],
  ['IDENTITY_MODEL_NOT_READY', /Dịch vụ nhận diện chưa sẵn sàng/],
  ['FACE_KEYS_NOT_CONFIGURED', /lưu trữ mẫu an toàn/],
  ['WORKER_APPROVAL_REQUIRED', /Hồ sơ thợ cần được duyệt/],
])('server blocker %s disables capture and is explained', async (code, text) => {
  apiClient.get.mockResolvedValue({ ...ready, canEnroll: false, blockers: [code] });
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText(text)).toBeTruthy());
  expect(ui.getByText('Chụp ảnh — chưa sẵn sàng')).toBeDisabled();
  fireEvent.press(ui.getByText('Chụp ảnh — chưa sẵn sàng'));
  expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
});

it('order before ARRIVED: verification stays disabled', async () => {
  mockParams = { orderId: 'synthetic-order' };
  apiClient.get.mockResolvedValue({ ...ready, enrollmentStatus: 'ENROLLED', canEnroll: false, canVerifyOrder: false, canUseOrderProof: false });
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText('Chụp ảnh — chưa sẵn sàng')).toBeDisabled());
  expect(apiClient.get).toHaveBeenCalledWith('/workers/me/face/status', expect.objectContaining({ params: { orderId: 'synthetic-order' } }));
});

it('enrolled but model changed: card warns, withdraw needs explicit confirmation', async () => {
  apiClient.get.mockResolvedValue({ ...ready, enrollmentStatus: 'ENROLLED', canEnroll: false, blockers: ['TEMPLATE_MODEL_CHANGED'] });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText('CẦN KIỂM TRA')).toBeTruthy());
  expect(ui.getByText(/thay đổi phiên bản nhận diện/)).toBeTruthy();
  fireEvent.press(ui.getByText('Thu hồi đồng ý và xóa mẫu'));
  expect(alert).toHaveBeenCalled();
  expect(apiClient.delete).not.toHaveBeenCalled();
});

describe('faceShortLabel keeps Home and Profile consistent', () => {
  it('API failure is not "not enrolled"', () => {
    expect(faceShortLabel({ loading: false, error: 'x', status: null }).text).toBe('Không tải được trạng thái khuôn mặt');
  });
  it('enrolled with valid consent', () => {
    expect(faceShortLabel({ status: { enrollmentStatus: 'ENROLLED', consentRequired: false, blockers: [] } })).toMatchObject({ enrolled: true });
  });
  it.each([{ consentRequired: true, blockers: [] }, { consentRequired: false, blockers: ['TEMPLATE_MODEL_CHANGED'] }])('enrolled but unusable %#', extra => {
    expect(faceShortLabel({ status: { enrollmentStatus: 'ENROLLED', ...extra } }).text).toBe('Cần kiểm tra lại đăng ký khuôn mặt');
  });
  it('withdrawn and not enrolled', () => {
    expect(faceShortLabel({ status: { enrollmentStatus: 'WITHDRAWN' } }).text).toBe('Cần đăng ký lại khuôn mặt');
    expect(faceShortLabel({ status: { enrollmentStatus: 'NOT_ENROLLED' } }).text).toBe('Chưa đăng ký khuôn mặt');
  });
});

it('after order face capture shows one submit action and removes the camera start button', async () => {
  mockParams = { orderId: 'synthetic-order' };
  apiClient.get.mockResolvedValue({ ...ready, enrollmentStatus: 'ENROLLED', canEnroll: false, canVerifyOrder: true });
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  apiClient.post.mockResolvedValue({ id: 'session-1', nonce: 'nonce-1', purpose: 'ORDER', orderId: 'synthetic-order', expiresAt: new Date(Date.now() + 60000).toISOString() });
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText('Chụp khuôn mặt')).toBeEnabled());
  fireEvent.press(ui.getByText('Chụp khuôn mặt'));
  await waitFor(() => expect(ui.getByText('Chụp thử')).toBeTruthy());
  fireEvent.press(ui.getByText('Chụp thử'));
  expect(ui.queryByText('Chụp khuôn mặt')).toBeNull();
  expect(ui.queryByText('Bắt đầu xác thực')).toBeNull();
  expect(ui.getByText('Gửi ảnh để xác thực')).toBeEnabled();
  expect(ui.getByText(/Chụp ảnh xong chưa hoàn tất xác thực/)).toBeTruthy();
  expect(apiClient.post.mock.calls.filter(([url]) => url.endsWith('/capture'))).toHaveLength(0);
  fireEvent.press(ui.getByText('Gửi ảnh để xác thực'));
  await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/workers/me/face/sessions/session-1/capture', expect.anything(), expect.anything()));
});

// Consent is a user action on every enrollment screen, even when stored consent exists.
it('does not request camera or create a session before explicit enrollment consent', async () => {
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByRole('checkbox')).toHaveAccessibilityState({ checked: false }));
  const capture = ui.getByText('Chụp ảnh — chưa sẵn sàng');
  expect(capture).toBeDisabled();
  fireEvent.press(capture);
  expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  expect(sessionPosts()).toHaveLength(0);
  fireEvent.press(ui.getByRole('checkbox'));
  expect(ui.getByText('Chụp khuôn mặt')).toBeEnabled();
  fireEvent.press(ui.getByText('Cần cấp lại đăng ký?'));
  expect(ui.getByRole('checkbox')).toHaveAccessibilityState({ checked: false });
});

it('pending supervised enrollment is not verified and offers no new capture', async () => {
  apiClient.get.mockResolvedValue({ ...ready, enrollmentStatus: 'PENDING_IDENTITY_REVIEW', canEnroll: false, trusted: false, canVerifyOrder: false, blockers: ['INITIAL_IDENTITY_REVIEW_REQUIRED'] });
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText('CHỜ ĐỐI CHIẾU DANH TÍNH')).toBeTruthy());
  expect(ui.queryByText('Chụp khuôn mặt')).toBeNull();
  expect(ui.getByText(/Mẫu này chưa được dùng để xác thực theo đơn/)).toBeTruthy();
  expect(apiClient.post).not.toHaveBeenCalled();
  apiClient.get.mockResolvedValue({ ...ready, enrollmentStatus: 'ENROLLED', canEnroll: false, trusted: true });
  fireEvent.press(ui.getByText('Kiểm tra kết quả đối chiếu'));
  await waitFor(() => expect(ui.getByText('✓ ĐÃ ĐĂNG KÝ')).toBeTruthy());
});
it('expired supervision asks for deletion and a new supervised enrollment', async () => {
  apiClient.get.mockResolvedValue({ ...ready, enrollmentStatus: 'PENDING_IDENTITY_REVIEW', canEnroll: false, reviewWindowExpired: true, blockers: ['INITIAL_IDENTITY_REVIEW_REQUIRED'] });
  const ui = render(<FaceScreen />);
  await waitFor(() => expect(ui.getByText(/Lượt đăng ký đã hết thời gian đối chiếu/)).toBeTruthy());
  expect(ui.queryByText('Chụp khuôn mặt')).toBeNull();
});
