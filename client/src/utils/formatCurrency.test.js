import { expect, it } from 'vitest';
import { formatCurrency } from './formatCurrency';

it('distinguishes unavailable money from a confirmed zero and rejects infinite totals', () => {
  for (const amount of [undefined, null, '', NaN, Infinity, 'unavailable']) expect(formatCurrency(amount)).toBe('—');
  expect(formatCurrency(0)).toMatch(/^0\s*₫$/);
  expect(formatCurrency(150000)).toMatch(/^150\.000\s*₫$/);
});
