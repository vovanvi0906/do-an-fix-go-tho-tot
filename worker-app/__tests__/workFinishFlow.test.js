import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { WorkTimerSection } from '../src/features/orders/components/WorkTimerSection';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/orders/components/AfterPhotoCapture', () => ({
  AfterPhotoCapture: ({ autoOpen, onSaved }) => {
    const { Text, TouchableOpacity } = require('react-native');
    return <TouchableOpacity onPress={onSaved}><Text>{autoOpen ? 'Camera tự mở' : 'Mở camera'}</Text></TouchableOpacity>;
  },
}));
const order = { id: 'job-1', status: 'IN_PROGRESS', startedAt: '2026-12-02T07:00:00Z', images: [] };
it('finish opens capture directly and replaces the initial finish action', () => {
  const finish = jest.fn();
  const ui = render(<WorkTimerSection order={order} now={Date.parse('2026-12-02T07:20:00Z')} onFinish={finish} />);
  fireEvent.press(ui.getByText('Kết thúc công việc'));
  expect(ui.getByText('Camera tự mở')).toBeTruthy();
  expect(ui.queryByText('Kết thúc công việc')).toBeNull();
  expect(finish).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Camera tự mở'));
  expect(finish).toHaveBeenCalledTimes(1);
});
it('canceling finish returns to the running job without sending acceptance', () => {
  const finish = jest.fn();
  const ui = render(<WorkTimerSection order={order} now={Date.parse('2026-12-02T07:20:00Z')} onFinish={finish} />);
  fireEvent.press(ui.getByText('Kết thúc công việc'));
  fireEvent.press(ui.getByText('Quay lại làm việc'));
  expect(ui.queryByText('Camera tự mở')).toBeNull();
  expect(ui.getByText('Kết thúc công việc')).toBeTruthy();
  expect(ui.getByText('00:20:00')).toBeTruthy();
  expect(finish).not.toHaveBeenCalled();
});

it('shows completed status and hides payment wait message once customer accepts', () => {
  const completed = {
    id: 'job-2',
    status: 'COMPLETED',
    startedAt: '2026-12-02T07:00:00Z',
    statusHistory: [{ status: 'AWAITING_ACCEPTANCE', createdAt: '2026-12-02T07:18:52Z' }],
    images: [],
  };
  const ui = render(<WorkTimerSection order={completed} now={Date.parse('2026-12-02T07:25:00Z')} onFinish={jest.fn()} />);
  expect(ui.getByText('Hoàn thành')).toBeTruthy();
  expect(ui.getByText('Khách đã nghiệm thu và đơn hàng đã hoàn tất.')).toBeTruthy();
  expect(ui.queryByText('Chờ thanh toán')).toBeNull();
});

it.each(['COMPLETED', 'PAID'])('lets workers return home after %s', status => {
  const home = jest.fn();
  const ui = render(<WorkTimerSection order={{ ...order, status }} now={Date.now()} onGoHome={home} />);
  fireEvent.press(ui.getByText('Về trang chủ'));
  expect(home).toHaveBeenCalledTimes(1);
});
it.each(['IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT'])('hides the completion home action during %s', status => {
  const ui = render(<WorkTimerSection order={{ ...order, status }} now={Date.now()} onGoHome={jest.fn()} />);
  expect(ui.queryByText('Về trang chủ')).toBeNull();
});
