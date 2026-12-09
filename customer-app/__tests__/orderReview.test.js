import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { OrderReviewCard } from '../src/features/orders/components/OrderReviewCard';
import { orderService } from '../src/services/api/orderService';
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/services/api/orderService', () => ({ orderService: { reviewOrder: jest.fn() } }));
const order = { id: 'order-1', status: 'COMPLETED', workerId: 'worker-1', worker: { id: 'worker-1', fullName: 'Thợ điện' } };
beforeEach(() => { jest.clearAllMocks(); orderService.reviewOrder.mockReset(); });
it('requires stars, submits a review once and shows the confirmed result', async () => {
  let resolve;
  orderService.reviewOrder.mockImplementation(() => new Promise(done => { resolve = done; }));
  const onSaved = jest.fn();
  const ui = render(<OrderReviewCard order={order} onSaved={onSaved} />);
  expect(ui.getByText('Gửi đánh giá')).toBeDisabled();
  fireEvent.press(ui.getByLabelText('4 sao'));
  fireEvent.changeText(ui.getByLabelText('Nhận xét về thợ'), '  Đúng giờ, làm cẩn thận  ');
  fireEvent.press(ui.getByText('Gửi đánh giá'));
  expect(orderService.reviewOrder).toHaveBeenCalledTimes(1);
  expect(orderService.reviewOrder).toHaveBeenCalledWith('order-1', { rating: 4, comment: 'Đúng giờ, làm cẩn thận' });
  expect(ui.getByLabelText('Đang gửi đánh giá')).toBeTruthy();
  await act(async () => resolve({ success: true, review: { id: 'review-1', orderId: 'order-1', rating: 4, comment: 'Đúng giờ, làm cẩn thận' } }));
  expect(ui.getByText('Đã gửi đánh giá · 4/5 sao')).toBeTruthy();
  expect(onSaved).toHaveBeenCalledTimes(1);
});
it('shows a persisted review after reopening and allows editing', async () => {
  const ui = render(<OrderReviewCard order={{ ...order, review: { id: 'r1', orderId: order.id, rating: 5, comment: 'Rất tốt' } }} />);
  expect(ui.getByText('Đã gửi đánh giá · 5/5 sao')).toBeTruthy();
  expect(ui.queryByText('Gửi đánh giá')).toBeNull();
  fireEvent.press(ui.getByText('Chỉnh sửa đánh giá'));
  expect(ui.getByLabelText('Nhận xét về thợ').props.value).toBe('Rất tốt');
  fireEvent.press(ui.getByLabelText('3 sao'));
  orderService.reviewOrder.mockResolvedValue({ review: { id: 'r1', orderId: order.id, rating: 3, comment: 'Rất tốt' } });
  fireEvent.press(ui.getByText('Lưu đánh giá'));
  await waitFor(() => expect(ui.getByText('Đã gửi đánh giá · 3/5 sao')).toBeTruthy());
});
it('preserves the draft when submission fails', async () => {
  orderService.reviewOrder.mockRejectedValue(new Error('Mất kết nối'));
  const ui = render(<OrderReviewCard order={order} />);
  fireEvent.press(ui.getByLabelText('5 sao'));
  fireEvent.changeText(ui.getByLabelText('Nhận xét về thợ'), 'Tốt');
  fireEvent.press(ui.getByText('Gửi đánh giá'));
  await waitFor(() => expect(ui.getByText('Mất kết nối')).toBeTruthy());
  expect(ui.getByLabelText('Nhận xét về thợ').props.value).toBe('Tốt');
  expect(ui.getByText('Gửi đánh giá')).toBeEnabled();
});
it('hides reviews for unfinished orders and disables offline submission', () => {
  const ui = render(<OrderReviewCard order={{ ...order, status: 'IN_PROGRESS' }} />);
  expect(ui.queryByText('Đánh giá thợ')).toBeNull();
  ui.rerender(<OrderReviewCard order={order} disabled />);
  expect(ui.getByText('Gửi đánh giá')).toBeDisabled();
  expect(ui.getByLabelText('5 sao')).toHaveAccessibilityState({ disabled: true });
});
it('does not report success for a response belonging to another order', async () => {
  orderService.reviewOrder.mockResolvedValue({ review: { id: 'r1', orderId: 'other', rating: 5 } });
  const ui = render(<OrderReviewCard order={order} />);
  fireEvent.press(ui.getByLabelText('5 sao'));
  fireEvent.press(ui.getByText('Gửi đánh giá'));
  await waitFor(() => expect(ui.getByText('Chưa xác nhận được đánh giá. Vui lòng thử lại.')).toBeTruthy());
});
