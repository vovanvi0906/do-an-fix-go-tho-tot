import { BadRequestException } from '@nestjs/common';

export const SYSTEM_SETTING_ORDER = { createdAt: 'asc' };
export function validateCommissionRate(value) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '')
    throw new BadRequestException('Tỷ lệ hoa hồng phải là số từ 0 đến 100%.');
  const rate = Number(value);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100 || Number(rate.toFixed(2)) !== rate)
    throw new BadRequestException('Tỷ lệ hoa hồng từ 0 đến 100%, tối đa 2 chữ số thập phân.');
  return rate;
}
export const configuredCommissionRate = setting => validateCommissionRate(setting?.defaultCommissionRate ?? 15);
