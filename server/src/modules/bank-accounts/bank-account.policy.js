import { ServiceUnavailableException } from '@nestjs/common';
export function bankAccountPolicy() {
  const maxActive = Number(process.env.BANK_ACCOUNT_MAX_ACTIVE || 3);
  const evidenceDays = Number(process.env.BANK_EVIDENCE_RETENTION_DAYS || 180);
  if (
    !Number.isInteger(maxActive) ||
    maxActive < 1 ||
    maxActive > 10 ||
    !Number.isInteger(evidenceDays) ||
    evidenceDays < 7 ||
    evidenceDays > 3650
  )
    throw new ServiceUnavailableException(
      'Cấu hình quản lý tài khoản ngân hàng chưa hợp lệ.',
    );
  return { maxActive, evidenceDays };
}
export const BANK_ACCOUNT_EVENT = 'bank-account:changed';
export const safeBankNote = (text) =>
  text?.trim().replace(/\d{6,}/g, (value) => `•••• ${value.slice(-4)}`);
