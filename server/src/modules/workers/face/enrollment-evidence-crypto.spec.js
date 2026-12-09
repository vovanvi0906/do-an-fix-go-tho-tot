import { randomBytes } from 'crypto';
import { imageDigest, validateReviewImage, sealEnrollmentImages, openEnrollmentImages } from './enrollment-evidence-crypto';
const photo = `data:image/jpeg;base64,${Buffer.from([255,216,...Buffer.from('synthetic'),255,217]).toString('base64')}`;
const images = { selfie: photo, identityDocument: photo };
const record = { workerId: 'w', sessionId: 's', templateId: 't', epoch: 0, templateVersion: 1, captureDigest: imageDigest(photo), documentDigest: imageDigest(photo), consentVersion: 'v1', expiresAt: new Date(Date.now()+60000) };
it('encrypts both images with authenticated session/template binding', () => {
  const key = randomBytes(32);
  const encrypted = sealEnrollmentImages(images, record, key);
  expect(openEnrollmentImages({ ...record, encrypted }, key)).toEqual(images);
  for (const change of [{ sessionId: 'other' }, { workerId: 'other' }, { templateId: 'other' }, { documentDigest: 'b'.repeat(64) }, { epoch: 2 }])
    expect(() => openEnrollmentImages({ ...record, ...change, encrypted }, key)).toThrow();
  expect(() => openEnrollmentImages({ ...record, encrypted }, randomBytes(32))).toThrow();
});
it('rejects URLs, SVG, invalid magic bytes and oversize data', () => {
  validateReviewImage(photo);
  for (const value of ['https://example.invalid/image.jpg', 'data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,AAAA', 'a'.repeat(6990601)])
    expect(() => validateReviewImage(value)).toThrow('REVIEW_JPEG_OR_PNG_REQUIRED');
});
