import { ATTACHMENT_URL_TTL_SECONDS } from '../support/domain/support.constants';
import { RedisService } from '../../infrastructure/redis/redis.service';
import {
  Injectable,
  Dependencies,
  BadRequestException,
  NotFoundException,
  GoneException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { validateDiagnosisImage } from '../orders/diagnosis/diagnosis-upload.interceptor';
import { requireBankWorker, requireBankAdmin } from './bank-account.access';
import { bankAccountPolicy } from './bank-account.policy';
export const BANK_EVIDENCE_STORAGE = 'BANK_EVIDENCE_STORAGE';
@Injectable()
@Dependencies(PrismaService, BANK_EVIDENCE_STORAGE, RedisService)
export class BankAccountEvidenceService {
  constructor(db, storage, redis) {
    this.redis = redis.getClient();
    this.db = db;
    this.storage = storage;
  }
  async upload(userId, file) {
    const worker = await requireBankWorker(this.db, userId);
    if (
      !file?.buffer?.length ||
      file.buffer.length > 5 * 1024 * 1024 ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
    )
      throw new BadRequestException(
        'Bằng chứng cần là ảnh JPG, PNG hoặc WebP không quá 5MB.',
      );
    validateDiagnosisImage(file.buffer, file.mimetype);
    const reserved = await this.redis.eval(
      `
      local count = tonumber(redis.call('GET', KEYS[1]) or '0')
      if count >= 10 then return 0 end
      count = redis.call('INCR', KEYS[1])
      if count == 1 then redis.call('EXPIRE', KEYS[1], 3600) end
      return 1
    `,
      1,
      `bank-evidence:hourly:${worker.id}`,
    );
    if (reserved !== 1)
      throw new BadRequestException(
        'Đã đạt giới hạn tải bằng chứng trong giờ này.',
      );
    const recent = await this.db.bankAccountEvidence.count({
      where: {
        workerId: worker.id,
        createdAt: { gte: new Date(Date.now() - 3600000) },
      },
    });
    if (recent >= 10)
      throw new BadRequestException(
        'Đã đạt giới hạn tải bằng chứng trong giờ này.',
      );
    const storageKey = `fixgo/bank-evidence/${worker.id}/${randomUUID()}`;
    try {
      await this.storage.upload(file.buffer, storageKey);
    } catch (error) {
      if (error?.getStatus?.() === 503)
        throw new ServiceUnavailableException(
          'Lưu trữ bằng chứng ngân hàng chưa sẵn sàng. Vui lòng thử lại sau.',
        );
      throw error;
    }
    try {
      const row = await this.db.bankAccountEvidence.create({
        data: {
          workerId: worker.id,
          storageKey,
          fileType: file.mimetype,
          fileSize: file.buffer.length,
          expiresAt: new Date(
            Date.now() + bankAccountPolicy().evidenceDays * 86400000,
          ),
        },
      });
      return { id: row.id, expiresAt: row.expiresAt };
    } catch (error) {
      await this.storage.remove(storageKey);
      throw error;
    }
  }
  async read(userId, id, staff = false) {
    if (staff) await requireBankAdmin(this.db, userId);
    const worker = staff ? null : await requireBankWorker(this.db, userId);
    const row = await this.db.bankAccountEvidence.findUnique({
      where: { id },
      include: { version: true },
    });
    if (!row || (!staff && row.workerId !== worker.id))
      throw new NotFoundException('Không tìm thấy bằng chứng.');
    if (row.expiresAt <= new Date())
      throw new GoneException(
        'Bằng chứng đã hết thời hạn truy cập. Cần bổ sung bằng chứng mới.',
      );
    if (staff && !row.versionId)
      throw new NotFoundException('Bằng chứng chưa thuộc yêu cầu xác minh.');
    if (staff)
      await this.db.bankAccountAudit.create({
        data: {
          actorId: userId,
          versionId: row.versionId,
          action: 'EVIDENCE_VIEWED',
        },
      });
    return {
      id: row.id,
      url: this.storage.signedUrl(row.storageKey, row.fileType),
      expiresIn: ATTACHMENT_URL_TTL_SECONDS,
    };
  }
}
