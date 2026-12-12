import { voucherDiscount, checkVoucher, payableAmount, normalizeVoucherCode } from './voucher.domain';
import { validateInput } from '../support/domain/validate-input';
import { VoucherDto } from './dto/voucher.dto';
const now = new Date('2026-12-10T12:00:00Z');
const voucher = { id: 'v1', code: 'SALE30', isActive: true, startDate: '2026-12-01T00:00:00Z', endDate: '2026-12-31T00:00:00Z',
  discountType: 'PERCENTAGE', discountValue: 30, minOrderValue: 100000, maxDiscount: 50000, usageLimit: 2, usedCount: 0, perUserLimit: 1 };
it('caps percentage reductions and never exceeds the service price', () => {
  expect(voucherDiscount(voucher, 200000, 'c1', now)).toBe(50000);
  expect(voucherDiscount({ ...voucher, discountType: 'FIXED', discountValue: 300000, maxDiscount: null }, 120000, 'c1', now)).toBe(120000);
});
it.each([
  [null, 200000, 'c1'], [{ ...voucher, isActive: false }, 200000, 'c1'],
  [{ ...voucher, startDate: '2027-01-01' }, 200000, 'c1'], [{ ...voucher, endDate: now }, 200000, 'c1'],
  [voucher, 99999, 'c1'], [voucher, 0, 'c1'], [{ ...voucher, usedCount: 2 }, 200000, 'c1'],
  [{ ...voucher, categoryId: 'other' }, 200000, 'c1'], [{ ...voucher, discountValue: 101 }, 200000, 'c1'],
])('rejects an ineligible voucher or order %#', (v, amount, category) => expect(() => voucherDiscount(v, amount, category, now)).toThrow());
it('normalizes codes and uses the stored discount snapshot after price adjustments', () => {
  expect(normalizeVoucherCode(' sale30 ')).toBe('SALE30');
  expect(payableAmount({ estimatedPrice: 200000, finalPrice: 250000, voucherDiscount: 50000 })).toBe(200000);
  expect(payableAmount({ finalPrice: 10000, voucherDiscount: 50000 })).toBe(0);
});
it('rejects forged usage counters and validates numerical/date fields in admin input', () => {
  expect(() => validateInput(VoucherDto, { ...voucher, startDate: voucher.startDate, endDate: voucher.endDate, firstOrderOnly: false })).toThrow();
});
it('checks per-customer quota and first-order restrictions', async () => {
  const active = { ...voucher, startDate: '2020-01-01', endDate: '2099-01-01' };
  const db = { voucher: { findUnique: jest.fn(async () => active) }, voucherRedemption: { count: jest.fn(async () => 1) }, order: { count: jest.fn(async () => 1) } };
  await expect(checkVoucher(db, 'SALE30', 'customer', 200000, 'c1')).rejects.toThrow('Bạn đã dùng hết');
  db.voucherRedemption.count.mockResolvedValue(0);
  db.voucher.findUnique.mockResolvedValue({ ...active, firstOrderOnly: true });
  await expect(checkVoucher(db, 'SALE30', 'customer', 200000, 'c1')).rejects.toThrow('đầu tiên');
});
