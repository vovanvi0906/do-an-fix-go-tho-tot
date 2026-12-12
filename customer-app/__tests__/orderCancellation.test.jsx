import React from 'react';
import { fireEvent, render, waitFor, act } from '@testing-library/react-native';
import { CancelOrderAction } from '../src/features/orders/components/CancelOrderAction';
const order = { id: 'order-1', status: 'MATCHED', cancellation: { allowed: true, fee: 20000 } };
let cancel, refresh;
beforeEach(() => { cancel = jest.fn(async () => ({ success: true, order: { id: order.id, status: 'CANCELLED' } })); refresh = jest.fn(async () => {}); });
const mount = (extra = {}) => render(<CancelOrderAction order={order} onCancel={cancel} onRefresh={refresh} {...extra} />);
it('shows the server fee and requires a reason before confirming', async () => {
  const ui = mount(); fireEvent.press(ui.getByText('Hủy đơn hàng'));
  expect(ui.getByText('Phí hủy dự kiến: 20.000 ₫')).toBeTruthy();
  fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn')); expect(cancel).not.toHaveBeenCalled();
  fireEvent.changeText(ui.getByLabelText('Lý do hủy đơn'), '  Thay đổi kế hoạch  ');
  fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn'));
  await waitFor(() => expect(cancel).toHaveBeenCalledWith('Thay đổi kế hoạch', 20000));
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
});
it('closing confirmation preserves the order', () => {
  const ui = mount(); fireEvent.press(ui.getByText('Hủy đơn hàng')); fireEvent.press(ui.getByText('Giữ lại đơn hàng'));
  expect(cancel).not.toHaveBeenCalled();
});
it('suppresses duplicate cancellation while the request is pending', async () => {
  let finish; cancel.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const ui = mount(); fireEvent.press(ui.getByText('Hủy đơn hàng')); fireEvent.changeText(ui.getByLabelText('Lý do hủy đơn'), 'Không thể tiếp tục');
  fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn')); fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn'));
  expect(cancel).toHaveBeenCalledTimes(1);
  fireEvent.press(ui.getByText('Giữ lại đơn hàng'));
  expect(ui.getByText('Đang hủy đơn…')).toBeTruthy();
  await act(async () => finish({ success: true, order: { id: order.id, status: 'CANCELLED' } }));
});
it('keeps the reason and refetches after a rejected request', async () => {
  cancel.mockRejectedValue(new Error('Phí hủy đã thay đổi'));
  const ui = mount(); fireEvent.press(ui.getByText('Hủy đơn hàng')); fireEvent.changeText(ui.getByLabelText('Lý do hủy đơn'), 'Lý do thử');
  fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn'));
  await ui.findByText('Phí hủy đã thay đổi');
  expect(ui.getByLabelText('Lý do hủy đơn').props.value).toBe('Lý do thử');
  await waitFor(() => expect(refresh).toHaveBeenCalled());
});
it('does not report success for an unconfirmed response', async () => {
  cancel.mockResolvedValue({ success: true }); const done = jest.fn();
  const ui = mount({ onCancelled: done }); fireEvent.press(ui.getByText('Hủy đơn hàng')); fireEvent.changeText(ui.getByLabelText('Lý do hủy đơn'), 'Lý do thử'); fireEvent.press(ui.getByLabelText('Xác nhận hủy đơn'));
  await ui.findByText(/Máy chủ chưa xác nhận hủy đơn/); expect(done).not.toHaveBeenCalled();
});
it.each(['AWAITING_PAYMENT', 'COMPLETED', 'CANCELLED'])('hides cancellation when the server forbids it (%s)', status => {
  const ui = mount({ order: { ...order, status, cancellation: { allowed: false, fee: null } } }); expect(ui.queryByText('Hủy đơn hàng')).toBeNull();
});
it('disables cancellation when the snapshot is offline or another action is pending', () => {
  const ui = mount({ disabled: true }); fireEvent.press(ui.getByText('Hủy đơn hàng')); expect(ui.queryByLabelText('Lý do hủy đơn')).toBeNull();
});
it('shows free cancellation when the server returns zero fee', () => {
  const ui = mount({ order: { ...order, cancellation: { allowed: true, fee: 0 } } }); fireEvent.press(ui.getByText('Hủy đơn hàng')); expect(ui.getByText('Không mất phí hủy')).toBeTruthy();
});
