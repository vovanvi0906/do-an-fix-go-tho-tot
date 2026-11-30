import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

// Explicit validation is needed for JS controllers with @Bind (no TS parameter metadata).
export function validateBankDto(Dto, raw) {
  const value = plainToInstance(Dto, raw || {});
  if (
    !raw ||
    Array.isArray(raw) ||
    typeof raw !== 'object' ||
    validateSync(value, { whitelist: true, forbidNonWhitelisted: true }).length
  )
    throw new BadRequestException(
      'Thông tin không hợp lệ. Kiểm tra các trường bắt buộc và định dạng.',
    );
  return value;
}
export function normalizedHolder(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/[.'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
export const maskedAccount = (lastFour) => `•••• ${lastFour}`;
