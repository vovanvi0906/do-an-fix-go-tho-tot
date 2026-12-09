import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

export const REMOTE_REVIEW_MS = 24 * 60 * 60 * 1000;
export const EVIDENCE_CONSENT_VERSION = 'remote-identity-images-v1';
export const imageDigest = value => createHash('sha256').update(value).digest('hex');
export function validateReviewImage(value) {
  const match = typeof value === 'string' && /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || value.length > 6990600) throw new Error('REVIEW_JPEG_OR_PNG_REQUIRED');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.toString('base64') !== match[2] || bytes.length < 12 || bytes.length > 5 * 1024 * 1024 ||
      (match[1] === 'jpeg' ? !(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9)
        : !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])))) throw new Error('REVIEW_JPEG_OR_PNG_REQUIRED');
}
const aad = record => Buffer.from(JSON.stringify([record.workerId, record.sessionId, record.templateId,
  record.epoch, record.templateVersion, record.captureDigest, record.documentDigest, record.consentVersion,
  new Date(record.expiresAt).toISOString()]));
export function sealEnrollmentImages(images, record, key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('INVALID_TEMPLATE_KEY');
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad(record));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(images), 'utf8'), cipher.final()]);
  return { format: 'enrollment-images-aes256gcm-v1', iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), ciphertext: encrypted.toString('base64') };
}
export function openEnrollmentImages(record, key) {
  const envelope = record.encrypted;
  if (envelope?.format !== 'enrollment-images-aes256gcm-v1' || typeof envelope.ciphertext !== 'string' || envelope.ciphertext.length > 19000000) throw new Error('INVALID_REVIEW_EVIDENCE');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64'));
  decipher.setAAD(aad(record)); decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const images = JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, 'base64')), decipher.final()]).toString('utf8'));
  if (imageDigest(images.selfie) !== record.captureDigest || imageDigest(images.identityDocument) !== record.documentDigest) throw new Error('INVALID_REVIEW_EVIDENCE');
  return images;
}
