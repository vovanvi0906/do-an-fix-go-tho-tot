import React from 'react';
import { Modal, StyleSheet } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import AppAlertHost from '../src/components/feedback/AppAlertHost';
import { createAlertController } from '../src/components/feedback/appAlert';
import { useAppTheme } from '../src/theme';
import { lightColors, darkColors } from '../src/theme/palettes';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/theme', () => ({ useAppTheme: jest.fn() }));
beforeEach(() => { useAppTheme.mockReturnValue({ colors: lightColors }); });

it.each([lightColors, darkColors])('themes messages and confirmation buttons with the active palette', (colors) => {
  useAppTheme.mockReturnValue({ colors });
  const controller = createAlertController();
  const ui = render(<AppAlertHost controller={controller} />);
  act(() => controller.alert('Thành công', 'Ảnh đại diện đã cập nhật.'));
  expect(StyleSheet.flatten(ui.getByRole('header').props.style).color).toBe(colors.text);
  expect(StyleSheet.flatten(ui.getByText('Ảnh đại diện đã cập nhật.').props.style).color).toBe(colors.textSecondary);
  fireEvent.press(ui.getByText('Đã hiểu'));
  expect(ui.queryByRole('header')).toBeNull();
});

it('preserves cancel and destructive callbacks and ignores a stale double press', () => {
  const controller = createAlertController(), cancel = jest.fn(), remove = jest.fn();
  const ui = render(<AppAlertHost controller={controller} />);
  act(() => controller.alert('Xóa ảnh?', 'Xác nhận lựa chọn.', [
    { text: 'Hủy', style: 'cancel', onPress: cancel }, { text: 'Xóa', style: 'destructive', onPress: remove },
  ]));
  const oldId = controller.getSnapshot().id;
  fireEvent.press(ui.getByText('Hủy'));
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(remove).not.toHaveBeenCalled();
  act(() => controller.alert('Xóa ảnh?', '', [{ text: 'Xóa', style: 'destructive', onPress: remove }]));
  act(() => controller.press(oldId, 1));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Xóa'));
  expect(remove).toHaveBeenCalledTimes(1);
});

it('queues messages and supports another alert inside a button callback', () => {
  const controller = createAlertController();
  const ui = render(<AppAlertHost controller={controller} />);
  act(() => {
    controller.alert('Xác nhận', '', [{ text: 'Tiếp tục', onPress: () => controller.alert('Hoàn tất') }]);
    controller.alert('Thông báo thứ hai');
  });
  expect(ui.queryByText('Thông báo thứ hai')).toBeNull();
  fireEvent.press(ui.getByText('Tiếp tục'));
  expect(ui.getByText('Thông báo thứ hai')).toBeTruthy();
  fireEvent.press(ui.getByText('Đã hiểu'));
  expect(ui.getByText('Hoàn tất')).toBeTruthy();
});

it('allows back dismissal only when cancelable and calls onDismiss once', () => {
  const controller = createAlertController(), dismiss = jest.fn();
  const ui = render(<AppAlertHost controller={controller} />);
  act(() => controller.alert('Không tự đóng', '', undefined, { onDismiss: dismiss }));
  act(() => ui.UNSAFE_getByType(Modal).props.onRequestClose());
  expect(ui.getByText('Không tự đóng')).toBeTruthy();
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Đã hiểu'));
  act(() => controller.alert('Có thể đóng', '', undefined, { cancelable: true, onDismiss: dismiss }));
  const close = ui.UNSAFE_getByType(Modal).props.onRequestClose;
  act(() => { close(); close(); });
  expect(ui.queryByText('Có thể đóng')).toBeNull();
  expect(dismiss).toHaveBeenCalledTimes(1);
});
