import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import ArrivalTimePicker from '../src/features/booking/components/ArrivalTimePicker';
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
it('keeps a draft, shows the next-day window and resets cancelled edits on reopening', () => {
  const confirm = jest.fn(); const close = jest.fn();
  const screen = render(<ArrivalTimePicker visible value={480} onConfirm={confirm} onClose={close} />);
  fireEvent.scroll(screen.getByTestId('arrival-wheel-hour'), { nativeEvent: { contentSize: { width: 150, height: 3200 }, layoutMeasurement: { width: 150, height: 240 }, contentOffset: { x: 0, y: 23 * 48 } } });
  fireEvent.scroll(screen.getByTestId('arrival-wheel-minute'), { nativeEvent: { contentSize: { width: 150, height: 3200 }, layoutMeasurement: { width: 150, height: 240 }, contentOffset: { x: 0, y: 45 * 48 } } });
  expect(screen.getByText('23:45 - 01:45 (ngày hôm sau)')).toBeTruthy();
  expect(confirm).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Hủy chọn giờ'));
  expect(close).toHaveBeenCalledTimes(1);
  screen.rerender(<ArrivalTimePicker visible={false} value={480} onConfirm={confirm} onClose={close} />);
  screen.rerender(<ArrivalTimePicker visible value={480} onConfirm={confirm} onClose={close} />);
  expect(screen.getByText('08:00 - 10:00')).toBeTruthy();
  fireEvent.press(screen.getByText('Xác nhận giờ đến'));
  expect(confirm).toHaveBeenCalledWith(480);
});
