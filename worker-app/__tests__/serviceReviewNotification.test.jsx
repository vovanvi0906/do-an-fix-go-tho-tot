import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import { WorkerServiceNotificationListener } from '../src/features/my-services/components/WorkerServiceNotificationListener';
import { socketService } from '../src/services/socket/socketService';
import { useAppTheme } from '../src/theme';
import { darkColors, lightColors } from '../src/theme/palettes';
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { on: jest.fn(), off: jest.fn() } }));
jest.mock('../src/theme', () => ({ useAppTheme: jest.fn() }));
const approved = { type: 'WORKER_SERVICE_APPROVED', eventId: 'review-1', serviceName: 'Thay dây cũ / xuống cấp' };
let listener;
const emit = event => act(() => listener(event));
beforeEach(() => {
  jest.clearAllMocks();
  useAppTheme.mockReturnValue({ colors: darkColors });
  socketService.on.mockImplementation((event, handler) => { listener = handler; });
});

it('uses a themed dialog with the approved service and a working services link', () => {
  const screen = render(<WorkerServiceNotificationListener userId="worker-1" />);
  emit(approved);
  expect(screen.getByText('Dịch vụ đã được duyệt')).toBeTruthy();
  expect(screen.getByText(approved.serviceName)).toBeTruthy();
  const card = screen.UNSAFE_getByProps({ nativeID: 'service-review-notification-modal' });
  expect(StyleSheet.flatten(card.props.style).backgroundColor).toBe(darkColors.paper);
  useAppTheme.mockReturnValue({ colors: lightColors });
  screen.rerender(<WorkerServiceNotificationListener userId="worker-1" />);
  expect(StyleSheet.flatten(screen.UNSAFE_getByProps({ nativeID: 'service-review-notification-modal' }).props.style).backgroundColor).toBe(lightColors.paper);
  fireEvent.press(screen.getByText('Xem dịch vụ'));
  expect(mockPush).toHaveBeenCalledWith('/(worker)/services');
  expect(screen.queryByText('Dịch vụ đã được duyệt')).toBeNull();
});

it('deduplicates events and queues multiple approvals instead of overwriting them', () => {
  const screen = render(<WorkerServiceNotificationListener userId="worker-1" />);
  emit(approved); emit(approved);
  emit({ ...approved, eventId: 'review-2', serviceName: 'Sửa ổ cắm' });
  expect(screen.getByText(approved.serviceName)).toBeTruthy();
  fireEvent.press(screen.getByText('Đóng'));
  expect(screen.getByText('Sửa ổ cắm')).toBeTruthy();
  fireEvent.press(screen.getByText('Đóng'));
  expect(screen.queryByText('Dịch vụ đã được duyệt')).toBeNull();
});

it('shows the rejection reason in the same themed dialog', () => {
  const screen = render(<WorkerServiceNotificationListener userId="worker-1" />);
  emit({ ...approved, type: 'WORKER_SERVICE_REJECTED', reason: 'Chưa đủ kinh nghiệm' });
  expect(screen.getByText('Dịch vụ chưa được duyệt')).toBeTruthy();
  expect(screen.getByText('Chưa đủ kinh nghiệm')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Đóng thông báo'));
  expect(screen.queryByText('Dịch vụ chưa được duyệt')).toBeNull();
});

it('clears pending notices on account changes and ignores unrelated events', () => {
  const screen = render(<WorkerServiceNotificationListener userId="worker-1" />);
  emit({ type: 'WORKER_SERVICE_REQUESTED', eventId: 'other' });
  expect(screen.queryByText('Dịch vụ đã được duyệt')).toBeNull();
  emit(approved);
  screen.rerender(<WorkerServiceNotificationListener userId="worker-2" />);
  expect(screen.queryByText(approved.serviceName)).toBeNull();
  expect(socketService.off).toHaveBeenCalledWith('worker-service:updated', expect.any(Function));
});
