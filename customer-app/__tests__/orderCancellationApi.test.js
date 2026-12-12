import { orderService } from '../src/services/api/orderService';
import { apiClient } from '../src/services/api/apiClient';
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { patch: jest.fn(async () => ({ success: true })) } }));
it('sends the fee explicitly confirmed by the user and escapes the order ID', async () => {
  await orderService.cancelOrder('order/id', 'Thay đổi lịch', 20000);
  expect(apiClient.patch).toHaveBeenCalledWith('/orders/order%2Fid/cancel', { reason: 'Thay đổi lịch', expectedCancellationFee: 20000 });
});
it('preserves compatibility for the existing free matching cancellation flow', async () => {
  await orderService.cancelOrder('order-1', 'Dừng tìm thợ');
  expect(apiClient.patch).toHaveBeenLastCalledWith('/orders/order-1/cancel', { reason: 'Dừng tìm thợ' });
});
