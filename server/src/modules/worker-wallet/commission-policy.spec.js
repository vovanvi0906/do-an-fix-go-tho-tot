import { configuredCommissionRate, validateCommissionRate } from './commission-policy';
import { orderAmounts } from './wallet.domain';
import { validateInput } from '../support/domain/validate-input';
import { CommissionPolicyDto } from '../admin-operations/dto/commission-policy.dto';
it.each([0, 15, 22.5, 33.33, 100])('accepts a valid configured percentage %s', rate => {
  expect(validateCommissionRate(rate)).toBe(rate);
  expect(validateInput(CommissionPolicyDto, { defaultCommissionRate: rate }).defaultCommissionRate).toBe(rate);
});
it.each([-1, 101, NaN, Infinity, '', null, false, 'abc', 1.234])('rejects invalid rates %s', value => {
  expect(() => validateCommissionRate(value)).toThrow();
});
it('defaults only when absent and respects zero', () => {
  expect(configuredCommissionRate(null)).toBe(15);
  expect(configuredCommissionRate({ defaultCommissionRate: 0 })).toBe(0);
});
it('settles the stored order rate instead of any later system configuration', () => {
  expect(orderAmounts({ finalPrice: 200000, commissionPercent: 22.5 })).toMatchObject({ gross: 200000, fee: 45000, net: 155000 });
  expect(orderAmounts({ finalPrice: 200000, commissionPercent: 0 })).toMatchObject({ fee: 0, net: 200000 });
});
