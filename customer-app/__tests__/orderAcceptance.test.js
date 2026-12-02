import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { OrderAcceptanceCard } from '../src/features/orders/components/OrderAcceptanceCard';
import { orderService } from '../src/services/api/orderService';
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/services/api/orderService', () => ({ orderService: { acceptCompletion: jest.fn(), disputeOrder: jest.fn() } }));
const order = { id: 'order-1', status: 'AWAITING_ACCEPTANCE', images: [{ type: 'AFTER', url: 'https://photo.invalid/after.jpg' }] };
beforeEach(() => { jest.clearAllMocks(); });
afterEach(() => jest.restoreAllMocks());
it('renders review with genuine photos and only submits after customer confirmation', async () => {
  const updated = jest.fn();
  orderService.acceptCompletion.mockResolvedValue({ success: true, order: { id: order.id, status: 'AWAITING_PAYMENT' } });
  const ui = render(<OrderAcceptanceCard order={order} onUpdated={updated} />);
  fireEvent.press(ui.getByText('Xác nhận nghiệm thu'));
  expect(orderService.acceptCompletion).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Đồng ý nghiệm thu'));
  await waitFor(() => expect(updated).toHaveBeenCalledTimes(1));
  expect(orderService.acceptCompletion).toHaveBeenCalledWith(order.id);
  expect(updated).toHaveBeenCalledTimes(1);
});
it('cannot accept offline or once payment is pending', () => {
  const ui = render(<OrderAcceptanceCard order={order} disabled onUpdated={jest.fn()} />);
  expect(ui.getByText('Xác nhận nghiệm thu')).toBeDisabled();
  ui.rerender(<OrderAcceptanceCard order={{ ...order, status: 'AWAITING_PAYMENT' }} onUpdated={jest.fn()} />);
  expect(ui.queryByText('Xác nhận nghiệm thu')).toBeNull();
});
it('submits a customer issue through the actual dispute endpoint', async () => {
  orderService.disputeOrder.mockResolvedValue({ success: true, order: { id: order.id, status: 'DISPUTED' } });
  const updated = jest.fn();
  const ui = render(<OrderAcceptanceCard order={order} onUpdated={updated} />);
  fireEvent.press(ui.getByText('Chưa đạt — yêu cầu kiểm tra lại'));
  fireEvent.changeText(ui.getByLabelText('Nội dung cần kiểm tra lại'), 'Vẫn còn hư hỏng');
  fireEvent.press(ui.getByText('Gửi yêu cầu kiểm tra lại'));
  await waitFor(() => expect(updated).toHaveBeenCalled());
  expect(orderService.disputeOrder).toHaveBeenCalledWith(order.id, { reason: 'Vẫn còn hư hỏng' });
});
it('failed acceptance refreshes status and shows retryable error', async () => {
  orderService.acceptCompletion.mockRejectedValue(new Error('Mất kết nối'));
  const updated = jest.fn();
  const ui = render(<OrderAcceptanceCard order={order} onUpdated={updated} />);
  fireEvent.press(ui.getByText('Xác nhận nghiệm thu'));
  fireEvent.press(ui.getByText('Đồng ý nghiệm thu'));
  await waitFor(() => expect(ui.getByText('Mất kết nối')).toBeTruthy());
  expect(ui.getByText('Mất kết nối')).toBeTruthy();
  expect(updated).toHaveBeenCalled();
});

it('lets the customer cancel the themed confirmation without accepting', () => {
  const ui = render(<OrderAcceptanceCard order={order} onUpdated={jest.fn()} />);
  fireEvent.press(ui.getByText('Xác nhận nghiệm thu'));
  expect(ui.getByText('Xác nhận kết quả sửa chữa')).toBeTruthy();
  expect(ui.getByText(/Thao tác này chưa trừ tiền/)).toBeTruthy();
  fireEvent.press(ui.getByText('Quay lại kiểm tra'));
  expect(ui.queryByText('Đồng ý nghiệm thu')).toBeNull();
  expect(orderService.acceptCompletion).not.toHaveBeenCalled();
});
