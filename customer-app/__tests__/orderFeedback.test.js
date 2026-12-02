import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { OrderFeedbackCard } from '../src/features/orders/components/OrderFeedbackCard';
import { apiClient } from '../src/services/api/apiClient';
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'request-order-feedback-1') }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { post: jest.fn() } }));
const order = { id: 'order-1', status: 'COMPLETED' };
function fill(ui) {
  fireEvent.press(ui.getByText('Gửi feedback về đơn hàng'));
  fireEvent.changeText(ui.getByLabelText('Tiêu đề phản hồi'), 'Phản hồi chất lượng dịch vụ');
  fireEvent.changeText(ui.getByLabelText('Nội dung phản hồi theo đơn hàng'), 'Mong admin kiểm tra lại chất lượng sửa chữa.');
}
beforeEach(() => jest.clearAllMocks());
it('submits a real support request linked to the viewed order and displays its code', async () => {
  apiClient.post.mockResolvedValue({ ticket: { id: 'ticket-1', ticketCode: 'HT-001', order: { id: order.id } } });
  const ui = render(<OrderFeedbackCard order={order} />);
  fill(ui);
  fireEvent.press(ui.getByText('Chi phí / thanh toán'));
  fireEvent.press(ui.getByText('Gửi phản hồi đến admin'));
  await waitFor(() => expect(ui.getByText('Đã gửi phản hồi · HT-001')).toBeTruthy());
  expect(apiClient.post).toHaveBeenCalledWith('/support/tickets', {
    orderId: 'order-1', category: 'PAYMENT', subject: 'Phản hồi chất lượng dịch vụ', description: 'Mong admin kiểm tra lại chất lượng sửa chữa.', clientRequestId: 'request-order-feedback-1',
  });
});
it('validates empty content before making a request', () => {
  const ui = render(<OrderFeedbackCard order={order} />);
  fireEvent.press(ui.getByText('Gửi feedback về đơn hàng'));
  fireEvent.press(ui.getByText('Gửi phản hồi đến admin'));
  expect(ui.getByText('Tiêu đề cần từ 5 đến 120 ký tự.')).toBeTruthy();
  expect(apiClient.post).not.toHaveBeenCalled();
});
it('retains feedback and the deduplication key after a transport error', async () => {
  apiClient.post.mockRejectedValueOnce(new Error('Mất kết nối')).mockResolvedValueOnce({ ticket: { id: 'ticket-1', order: { id: order.id } } });
  const ui = render(<OrderFeedbackCard order={order} />);
  fill(ui); fireEvent.press(ui.getByText('Gửi phản hồi đến admin'));
  await waitFor(() => expect(ui.getByText('Mất kết nối')).toBeTruthy());
  expect(ui.getByLabelText('Tiêu đề phản hồi').props.value).toBe('Phản hồi chất lượng dịch vụ');
  fireEvent.press(ui.getByText('Gửi phản hồi đến admin'));
  await waitFor(() => expect(ui.getByText('Đã gửi phản hồi · ticket-1')).toBeTruthy());
  expect(apiClient.post.mock.calls[0][1]).toEqual(apiClient.post.mock.calls[1][1]);
});
it('blocks double tap while submitting and offline submission', async () => {
  let resolve;
  apiClient.post.mockImplementation(() => new Promise(done => { resolve = done; }));
  const ui = render(<OrderFeedbackCard order={order} />);
  fill(ui);
  const button = ui.getByText('Gửi phản hồi đến admin');
  fireEvent.press(button); fireEvent.press(button);
  expect(apiClient.post).toHaveBeenCalledTimes(1);
  await act(async () => resolve({ ticket: { id: 'ticket-1', order: { id: order.id } } }));
  ui.unmount();
  const offline = render(<OrderFeedbackCard order={order} disabled />);
  fill(offline);
  expect(offline.getByText('Gửi phản hồi đến admin')).toBeDisabled();
});
