import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { cloudinary } from '../../../config/cloudinary.config';
import { mapDiagnosisUploadError } from '../../orders/diagnosis/diagnosis-upload.interceptor';
import { ATTACHMENT_URL_TTL_SECONDS } from '../domain/support.constants';

export const SUPPORT_ATTACHMENT_STORAGE = 'SUPPORT_ATTACHMENT_STORAGE';
const FORMAT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// Reuses the existing Cloudinary account, but stores evidence as `private` assets:
// there is no public URL, viewers only get short-lived signed download links.
@Injectable()
export class CloudinarySupportStorage {
  configured() {
    const c = cloudinary.config();
    if (!c.cloud_name || !c.api_key || !c.api_secret) {
      throw new ServiceUnavailableException({
        code: 'STORAGE_NOT_CONFIGURED',
        message:
          'Hệ thống lưu trữ ảnh chưa sẵn sàng. Bạn có thể gửi yêu cầu không kèm ảnh.',
      });
    }
  }

  async upload(buffer, storageKey) {
    this.configured();
    try {
      return await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            public_id: storageKey,
            type: 'private',
            resource_type: 'image',
            overwrite: false,
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            timeout: 15000,
          },
          (error, result) => (error ? reject(error) : resolve(result)),
        );
        stream.on('error', reject);
        stream.end(buffer);
      });
    } catch (error) {
      throw mapDiagnosisUploadError(error);
    }
  }

  async remove(storageKey) {
    try {
      await cloudinary.uploader.destroy(storageKey, {
        type: 'private',
        resource_type: 'image',
        invalidate: true,
      });
    } catch {
      // Best-effort cleanup; never surface storage internals to the client.
    }
  }

  signedUrl(storageKey, fileType) {
    return cloudinary.utils.private_download_url(
      storageKey,
      FORMAT[fileType] || 'jpg',
      {
        resource_type: 'image',
        type: 'private',
        expires_at: Math.floor(Date.now() / 1000) + ATTACHMENT_URL_TTL_SECONDS,
      },
    );
  }
}
