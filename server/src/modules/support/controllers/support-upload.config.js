import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { SUPPORT_LIMITS } from '../domain/support.constants';

// Memory storage: bytes are validated (magic bytes) before anything reaches Cloudinary.
export const SupportUploadInterceptor = FilesInterceptor(
  'attachments',
  SUPPORT_LIMITS.attachmentMax,
  {
    storage: memoryStorage(),
    limits: {
      fileSize: SUPPORT_LIMITS.attachmentBytes,
      files: SUPPORT_LIMITS.attachmentMax,
      fields: 12,
      fieldSize: 16 * 1024,
    },
  },
);
