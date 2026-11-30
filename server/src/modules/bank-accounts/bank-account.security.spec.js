import { BankAccountsService } from './bank-accounts.service';
import { BankAccountCrypto } from './bank-account.crypto';
import { normalizedHolder, validateBankDto } from './bank-account.validation';
import { SubmitBankAccountDto } from './dto/bank-account.dto';
const originalKey = process.env.BANK_ACCOUNT_ENCRYPTION_KEY;
afterEach(() => {
  if (originalKey === undefined) delete process.env.BANK_ACCOUNT_ENCRYPTION_KEY;
  else process.env.BANK_ACCOUNT_ENCRYPTION_KEY = originalKey;
});
test('encrypted numbers are randomized, owner-bound and reject tampering', () => {
  process.env.BANK_ACCOUNT_ENCRYPTION_KEY = Buffer.alloc(32, 8).toString(
    'base64',
  );
  const protection = new BankAccountCrypto();
  const encrypted = protection.encrypt('001234567890', 'worker-a');
  expect(encrypted).not.toContain('001234567890');
  expect(protection.encrypt('001234567890', 'worker-a')).not.toBe(encrypted);
  expect(protection.decrypt(encrypted, 'worker-a')).toBe('001234567890');
  expect(() => protection.decrypt(encrypted, 'worker-b')).toThrow();
  const parts = encrypted.split('.');
  const bytes = Buffer.from(parts[3], 'base64');
  bytes[0] ^= 1;
  parts[3] = bytes.toString('base64');
  expect(() => protection.decrypt(parts.join('.'), 'worker-a')).toThrow();
});
test('missing/weak encryption key fails closed without a JWT-secret fallback', () => {
  const protection = new BankAccountCrypto();
  delete process.env.BANK_ACCOUNT_ENCRYPTION_KEY;
  expect(() => protection.encrypt('123456', 'worker')).toThrow(
    'chưa được cấu hình',
  );
  process.env.BANK_ACCOUNT_ENCRYPTION_KEY = 'weak-key';
  expect(() => protection.encrypt('123456', 'worker')).toThrow(
    'chưa được cấu hình',
  );
});
test('name normalization handles Vietnamese and DTO rejects credentials/identity injection', () => {
  expect(normalizedHolder(' Đặng  Văn An ')).toBe(
    normalizedHolder('DANG VAN AN'),
  );
  expect(normalizedHolder('Đặng Văn An')).not.toBe(
    normalizedHolder('Đặng Văn Anh'),
  );
  expect(() =>
    validateBankDto(SubmitBankAccountDto, { userId: 'victim', code: '314159' }),
  ).toThrow();
});

test('saving unverified details cannot silently set a payment destination default', () => {
  const service = new BankAccountsService(null, null, null, null);
  expect(() =>
    service.input(
      {
        bankId: '10000000-0000-4000-8000-000000000001',
        accountNumber: '001234567890',
        holderName: 'DANG VAN AN',
        expectedRevision: 0,
        clientRequestId: '20000000-0000-4000-8000-000000000002',
        defaultRequested: true,
      },
      true,
    ),
  ).toThrow('không tự đặt');
});
test('normalizes bank holder input to uppercase unaccented Vietnamese', () => {
  const service = new BankAccountsService(null, null, null, null);
  const input = {
    bankId: '10000000-0000-4000-8000-000000000001',
    accountNumber: '001234567890',
    holderName: '  Đặng  Văn An  ',
    expectedRevision: 0,
    clientRequestId: '20000000-0000-4000-8000-000000000002',
  };
  expect(service.input(input, true).holderName).toBe('DANG VAN AN');
  expect(() => service.input({ ...input, holderName: '王明' }, true)).toThrow(
    'chữ hoa không dấu',
  );
});

test('allows a receiving account holder different from the worker profile', async () => {
  const service = new BankAccountsService(null, null, null, null);
  const bank = { isActive: true, accountLengths: [12] };
  const db = { bank: { findUnique: jest.fn().mockResolvedValue(bank) } };
  await expect(
    service.checkInput(
      db,
      { id: 'worker-a', fullName: 'Lê Văn An' },
      {
        bankId: 'bank-a',
        accountNumber: '001234567890',
        holderName: 'VO VAN VI',
      },
    ),
  ).resolves.toBe(bank);
});
