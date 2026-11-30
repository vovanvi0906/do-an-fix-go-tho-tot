import {
  BadGatewayException,
  BadRequestException,
  Dependencies,
  Injectable,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { validateDiagnosisImage } from '../../orders/diagnosis/diagnosis-upload.interceptor';
import { ATTACHMENT_MIME, SUPPORT_LIMITS } from '../domain/support.constants';
import { SUPPORT_ATTACHMENT_STORAGE } from './support-attachment.storage';

const safeName = (name, index) => {
  const base = String(name || '')
    .split(/[\\/]/)
    .pop()
    .replace(/[^\p{L}\p{N}._ -]/gu, '')
    .trim();
  return (base || `anh-${index + 1}`).slice(0, 160);
};

@Injectable()
@Dependencies(SUPPORT_ATTACHMENT_STORAGE)
export class SupportAttachmentsService {
  constructor(storage) {
    this.storage = storage;
    this.logger = new Logger(SupportAttachmentsService.name);
  }

  // Server-side checks: count, size, declared MIME AND magic bytes (client MIME is not trusted).
  validate(files = []) {
    if (files.length > SUPPORT_LIMITS.attachmentMax) {
      throw new BadRequestException({
        code: 'ATTACHMENT_LIMIT',
        message: `Tối đa ${SUPPORT_LIMITS.attachmentMax} ảnh đính kèm`,
      });
    }
    files.forEach((file) => {
      if (
        !file?.buffer?.length ||
        file.buffer.length > SUPPORT_LIMITS.attachmentBytes
      ) {
        throw new BadRequestException({
          code: 'ATTACHMENT_SIZE',
          message: 'Mỗi ảnh phải nhỏ hơn 5MB',
        });
      }
      if (!ATTACHMENT_MIME.includes(file.mimetype)) {
        throw new BadRequestException({
          code: 'ATTACHMENT_TYPE',
          message: 'Chỉ chấp nhận ảnh JPG, PNG hoặc WebP',
        });
      }
      validateDiagnosisImage(file.buffer, file.mimetype);
    });
  }

  async uploadAll(files, ownerId) {
    const uploaded = [];
    try {
      for (const [index, file] of files.entries()) {
        const storageKey = `fixgo/support/${ownerId}/${randomUUID()}`;
        await this.storage.upload(file.buffer, storageKey);
        uploaded.push({
          storageKey,
          fileName: safeName(file.originalname, index),
          fileType: file.mimetype,
          fileSize: file.buffer.length,
        });
      }
      return uploaded;
    } catch (error) {
      await this.removeAll(uploaded);
      if (error?.getStatus) throw error;
      throw new BadGatewayException({
        code: 'STORAGE_UNAVAILABLE',
        message: 'Không lưu được ảnh đính kèm. Vui lòng thử lại.',
      });
    }
  }

  // Cleanup for orphans when the DB transaction fails or the request was a duplicate.
  async removeAll(items = []) {
    await Promise.all(
      items.map((item) => this.storage.remove(item.storageKey)),
    );
    if (items.length)
      this.logger.warn(`Đã dọn ${items.length} ảnh hỗ trợ không được ghi nhận`);
  }

  signer() {
    return (storageKey, fileType) => {
      try {
        return this.storage.signedUrl(storageKey, fileType);
      } catch {
        return null;
      }
    };
  }
}
