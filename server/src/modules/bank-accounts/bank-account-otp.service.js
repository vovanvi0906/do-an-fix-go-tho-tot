import { Injectable, Dependencies, BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { OtpService } from '../auth/otp.service';
import { EsmsService } from '../auth/esms.service';
import { BankAccountCrypto } from './bank-account.crypto';

export const BANK_OTP_PURPOSE = 'bank-account-change';
const TTL = 180;
@Injectable()
@Dependencies(RedisService, OtpService, EsmsService, BankAccountCrypto)
export class BankAccountOtpService {
  constructor(redis, otp, sms, protection) {
    this.redis = redis.getClient();
    this.otp = otp;
    this.sms = sms;
    this.protection = protection;
  }
  async send(userId, phone, requestHash) {
    const reserved = await this.redis.eval(
      `
      if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
      if tonumber(redis.call('GET', KEYS[2]) or '0') >= 10 then return -1 end
      redis.call('SET', KEYS[1], '1', 'EX', 60)
      local count = redis.call('INCR', KEYS[2])
      if count == 1 then redis.call('EXPIRE', KEYS[2], 3600) end
      return 1
    `,
      2,
      `bank-otp:cooldown:${userId}`,
      `bank-otp:hourly:${userId}`,
    );
    if (reserved !== 1)
      throw new BadRequestException(
        reserved === -1
          ? 'Đã đạt giới hạn gửi mã trong giờ này.'
          : 'Vui lòng đợi 60 giây trước khi gửi lại OTP.',
      );
    const challengeId = randomUUID();
    const code = this.otp.generateOtp();
    const data = {
      userId,
      phoneHash: this.protection.fingerprint(phone),
      requestHash,
      codeHash: this.protection.fingerprint([
        BANK_OTP_PURPOSE,
        challengeId,
        code,
      ]),
      attempts: 0,
    };
    // No registration/reset-password proof is issued, and the destination is server-owned.
    await this.sms.sendOtpSms(phone, code, BANK_OTP_PURPOSE);
    await this.redis.set(
      `bank-otp:challenge:${challengeId}`,
      JSON.stringify(data),
      'EX',
      TTL,
    );
    return {
      challengeId,
      purpose: BANK_OTP_PURPOSE,
      expiresIn: TTL,
      cooldown: 60,
      maskedPhone: `•••• ${phone.slice(-4)}`,
    };
  }
  async claim(
    { challengeId, code, clientRequestId },
    userId,
    phone,
    requestHash,
  ) {
    const status = await this.redis.eval(
      `
      local raw = redis.call('GET', KEYS[1])
      if not raw then return 0 end
      local data = cjson.decode(raw)
      if data.userId ~= ARGV[1] or data.phoneHash ~= ARGV[2] or data.requestHash ~= ARGV[3] then return 0 end
      if data.claimedBy and data.claimedBy ~= ARGV[5] then return 0 end
      if data.attempts >= 5 then return 0 end
      if data.codeHash ~= ARGV[4] then
        data.attempts = data.attempts + 1
        redis.call('SET', KEYS[1], cjson.encode(data), 'KEEPTTL')
        return 0
      end
      data.claimedBy = ARGV[5]
      redis.call('SET', KEYS[1], cjson.encode(data), 'KEEPTTL')
      return 1
    `,
      1,
      `bank-otp:challenge:${challengeId}`,
      userId,
      this.protection.fingerprint(phone),
      requestHash,
      this.protection.fingerprint([BANK_OTP_PURPOSE, challengeId, code]),
      clientRequestId,
    );
    // Same request may retry after a DB/network failure, but cannot authorize another change.
    if (status !== 1)
      throw new BadRequestException(
        'OTP không hợp lệ, đã dùng, hết hạn hoặc vượt số lần thử.',
      );
  }
}
