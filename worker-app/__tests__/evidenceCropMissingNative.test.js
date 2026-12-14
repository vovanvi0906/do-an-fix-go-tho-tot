jest.mock('expo-image-manipulator', () => {
  throw new Error("Cannot find native module 'ExpoImageManipulator'");
});

it('loads order photo utilities without the native module and explains how to restore cropping', async () => {
  const { cropEvidencePhoto } = require('../src/features/orders/cropEvidencePhoto');
  const sourceUri = 'file:///photo.jpg';
  const selection = {
    sourceUri,
    size: { width: 1200, height: 1600 },
    box: { x: 0, y: 0, w: 0.5, h: 0.5 },
  };
  await expect(cropEvidencePhoto(sourceUri, selection)).rejects.toThrow('build và cài lại ứng dụng thợ');
  await expect(cropEvidencePhoto(sourceUri, {
    ...selection, box: { x: 0, y: 0, w: 1, h: 1 },
  })).resolves.toBe(sourceUri);
});
