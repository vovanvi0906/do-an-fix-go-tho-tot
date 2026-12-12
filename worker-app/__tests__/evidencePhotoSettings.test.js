import { chooseEvidencePictureSize } from '../src/features/orders/evidencePhotoSettings';

it('prefers a detailed supported size within the capture budget', () => {
  expect(chooseEvidencePictureSize(['4000x3000', '1920x1080', '1600x1200', '640x480'])).toBe('1600x1200');
});
it('chooses the smallest larger size when the next bounded size is a thumbnail', () => {
  expect(chooseEvidencePictureSize(['4000x3000', '1920x1080', '640x480'])).toBe('1920x1080');
});
it('supports portrait sizes and cameras with only small sizes', () => {
  expect(chooseEvidencePictureSize(['1200x1600', '720x1280'])).toBe('1200x1600');
  expect(chooseEvidencePictureSize(['640x480', '320x240'])).toBe('640x480');
});
it('leaves unsupported size lists on the camera default', () => {
  expect(chooseEvidencePictureSize(['invalid', '0x0'])).toBeUndefined();
  expect(chooseEvidencePictureSize()).toBeUndefined();
});
