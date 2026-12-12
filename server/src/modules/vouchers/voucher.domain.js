import { BadRequestException } from '@nestjs/common';

export const normalizeVoucherCode = value => String(value || '').trim().toUpperCase();
export function voucherDiscount(voucher, amount, categoryId, now = new Date()) {
  if (!voucher || !voucher.isActive) throw new BadRequestException('Mã ưu đãi không tồn tại hoặc đã bị tắt.');
  if (now < new Date(voucher.startDate)) throw new BadRequestException('Mã ưu đãi chưa đến thời gian sử dụng.');
  if (now >= new Date(voucher.endDate)) throw new BadRequestException('Mã ưu đãi đã hết hạn.');
  if (voucher.categoryId && voucher.categoryId !== categoryId) throw new BadRequestException('Mã không áp dụng cho danh mục dịch vụ này.');
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new BadRequestException('Chỉ áp dụng voucher khi dịch vụ có giá niêm yết lớn hơn 0.');
  if (amount < Number(voucher.minOrderValue || 0)) throw new BadRequestException(`Đơn tối thiểu ${Number(voucher.minOrderValue).toLocaleString('vi-VN')} đ để dùng mã này.`);
  if (voucher.usageLimit != null && voucher.usedCount >= voucher.usageLimit) throw new BadRequestException('Mã ưu đãi đã hết lượt sử dụng.');
  const value = Number(voucher.discountValue);
  if (!['PERCENTAGE', 'FIXED'].includes(voucher.discountType) || !Number.isFinite(value) || value <= 0 || (voucher.discountType === 'PERCENTAGE' && value > 100)) throw new BadRequestException('Cấu hình mã ưu đãi không hợp lệ.');
  let discount = voucher.discountType === 'PERCENTAGE' ? Math.floor(amount * value / 100) : value;
  if (voucher.maxDiscount != null) discount = Math.min(discount, Number(voucher.maxDiscount));
  discount = Math.min(amount, Math.floor(discount));
  if (discount <= 0) throw new BadRequestException('Mã không tạo ra khoản giảm cho đơn này.');
  return discount;
}

export async function checkVoucher(db, code, customerId, amount, categoryId, lock = false) {
  const normalized = normalizeVoucherCode(code);
  if (lock) await db.$queryRaw`SELECT id FROM vouchers WHERE code = ${normalized} FOR UPDATE`;
  const voucher = await db.voucher.findUnique({ where: { code: normalized } });
  const discountAmount = voucherDiscount(voucher, amount, categoryId);
  // Voucher row lock serializes both the global and per-customer quota checks.
  const used = await db.voucherRedemption.count({ where: { voucherId: voucher.id, customerId, releasedAt: null } });
  if (used >= voucher.perUserLimit) throw new BadRequestException('Bạn đã dùng hết lượt áp dụng mã này.');
  if (voucher.firstOrderOnly && await db.order.count({ where: { customerId, status: { not: 'CANCELLED' } } })) throw new BadRequestException('Mã chỉ dành cho đơn hàng đầu tiên.');
  return { voucher, code: normalized, originalAmount: amount, discountAmount, payableAmount: amount - discountAmount, fundedBy: 'FIXGO' };
}

export async function releaseVoucher(tx, orderId) {
  const redemption = await tx.voucherRedemption?.findUnique({ where: { orderId } });
  if (!redemption || redemption.releasedAt) return;
  const updated = await tx.voucherRedemption.updateMany({ where: { id: redemption.id, releasedAt: null }, data: { releasedAt: new Date() } });
  if (updated.count) await tx.voucher.update({ where: { id: redemption.voucherId }, data: { usedCount: { decrement: 1 } } });
}

export const payableAmount = order => Math.max(0, Number(order.finalPrice ?? order.estimatedPrice) - Number(order.voucherDiscount || 0));
