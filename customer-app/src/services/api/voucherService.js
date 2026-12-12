import { apiClient } from './apiClient';
export const voucherService = {
  async list() { const res = await apiClient.get('/vouchers'); return res.data || res; },
  async preview(code, serviceId) { const res = await apiClient.post('/vouchers/preview', { code: code.trim().toUpperCase(), serviceId }); return res.data || res; },
};
export function toVoucherTicket(voucher, index = 0) {
  const amount = value => Number(value).toLocaleString('vi-VN') + ' đ';
  return { id: voucher.id, code: voucher.code, title: voucher.title,
    subtitle: [voucher.discountType === 'PERCENTAGE' ? `Giảm ${voucher.discountValue}%` : `Giảm ${amount(voucher.discountValue)}`,
      voucher.maxDiscount ? `Tối đa ${amount(voucher.maxDiscount)}` : '',
      voucher.minOrderValue ? `Đơn từ ${amount(voucher.minOrderValue)}` : '',
      voucher.firstOrderOnly ? 'Đơn đầu tiên' : '', voucher.categoryId ? 'Theo danh mục quy định' : ''].filter(Boolean).join(' · '),
    discountPercent: voucher.discountType === 'PERCENTAGE' ? Number(voucher.discountValue) : 0,
    maxDiscount: Number(voucher.maxDiscount || voucher.discountValue), expiryDate: `HSD: ${new Date(voucher.endDate).toLocaleDateString('vi-VN')}`,
    theme: index % 2 ? 'blue' : 'orange', isClaimed: false };
}
