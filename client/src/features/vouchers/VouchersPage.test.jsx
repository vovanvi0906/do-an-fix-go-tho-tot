import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import VouchersPage from './VouchersPage';
import { voucherService } from './voucherService';
vi.mock('./voucherService', () => ({ voucherService: { list: vi.fn(), categories: vi.fn(), save: vi.fn(), activate: vi.fn() } }));
const voucher = { id: 'voucher', code: 'FIXGO30', title: 'Ưu đãi thật', discountType: 'PERCENTAGE', discountValue: 30,
  minOrderValue: 100000, maxDiscount: 50000, usedCount: 2, usageLimit: 100, perUserLimit: 1, isActive: true,
  startDate: '2020-01-01T00:00:00Z', endDate: '2099-01-01T00:00:00Z', firstOrderOnly: false };
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks(); voucherService.categories.mockResolvedValue([]);
  voucherService.list.mockResolvedValue({ items: [voucher], total: 1 });
  voucherService.activate.mockResolvedValue({ ...voucher, isActive: false }); voucherService.save.mockResolvedValue(voucher);
});
it('lists live vouchers and allows an admin to disable one', async () => {
  render(<VouchersPage />);
  await screen.findByText('FIXGO30');
  expect(screen.getByText('2 / 100')).toBeTruthy();
  fireEvent.click(screen.getByText('Tắt'));
  await waitFor(() => expect(voucherService.activate).toHaveBeenCalledWith('voucher', false));
});
it('creates a voucher with validated dates, quota and platform-funded terms', async () => {
  render(<VouchersPage />);
  fireEvent.click(screen.getByText('Tạo voucher'));
  fireEvent.change(screen.getByLabelText('Mã voucher'), { target: { value: 'new30' } });
  fireEvent.change(screen.getByLabelText('Tên ưu đãi'), { target: { value: 'Ưu đãi mới' } });
  fireEvent.change(screen.getByLabelText('Mức giảm (%)'), { target: { value: '30' } });
  fireEvent.click(screen.getByText('Lưu voucher'));
  await waitFor(() => expect(voucherService.save).toHaveBeenCalledWith(undefined, expect.objectContaining({
    code: 'NEW30', discountType: 'PERCENTAGE', discountValue: 30, perUserLimit: 1, isActive: true, firstOrderOnly: false,
  })));
});
it('shows API validation errors without closing the editor', async () => {
  voucherService.save.mockRejectedValue({ response: { data: { message: 'Mã voucher đã tồn tại.' } } });
  render(<VouchersPage />);
  await screen.findByText('FIXGO30');
  fireEvent.click(screen.getByText('Sửa'));
  fireEvent.click(screen.getByText('Lưu voucher'));
  await screen.findByText('Mã voucher đã tồn tại.');
  expect(screen.getByRole('dialog')).toBeTruthy();
});
