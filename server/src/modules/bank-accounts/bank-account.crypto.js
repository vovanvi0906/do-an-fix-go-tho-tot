import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHmac,
} from 'crypto';

@Injectable()
export class BankAccountCrypto {
  key() {
    const configured = process.env.BANK_ACCOUNT_ENCRYPTION_KEY || '';
    const key = Buffer.from(configured, 'base64');
    if (key.length !== 32 || key.toString('base64') !== configured)
      throw new ServiceUnavailableException(
        'Chức năng ngân hàng chưa được cấu hình khóa bảo vệ dữ liệu.',
      );
    return key;
  }
  fingerprint(payload) {
    return createHmac('sha256', this.key())
      .update(JSON.stringify(payload))
      .digest('hex');
  }
  encrypt(number, workerId) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(), iv);
    cipher.setAAD(Buffer.from(workerId));
    const encrypted = Buffer.concat([
      cipher.update(number, 'utf8'),
      cipher.final(),
    ]);
    return [
      'v1',
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      encrypted.toString('base64'),
    ].join('.');
  }
  decrypt(value, workerId) {
    const [version, iv, tag, ciphertext] = value.split('.');
    if (version !== 'v1')
      throw new ServiceUnavailableException(
        'Chưa đọc được thông tin tài khoản ngân hàng.',
      );
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key(),
      Buffer.from(iv, 'base64'),
    );
    decipher.setAAD(Buffer.from(workerId));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  }
}
