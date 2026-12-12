import { manipulateAsync } from 'expo-image-manipulator';
import { cropEvidencePhoto } from '../src/features/orders/cropEvidencePhoto';
import { computeImageRect, moveFocusBox, resizeFocusCorner } from '../src/features/orders/hooks/focusFrameMath';

jest.mock('expo-image-manipulator', () => ({ manipulateAsync: jest.fn(), SaveFormat: { JPEG: 'jpeg' } }));
const selection = { sourceUri: 'file:///original.jpg', size: { width: 1200, height: 1600 }, box: { x: 0.1, y: 0.2, w: 0.5, h: 0.6 } };
beforeEach(() => { jest.clearAllMocks(); manipulateAsync.mockResolvedValue({ uri: 'file:///cropped.jpg' }); });
it('crops the selected native pixels rather than viewport coordinates', async () => {
  expect(await cropEvidencePhoto(selection.sourceUri, selection)).toBe('file:///cropped.jpg');
  expect(manipulateAsync).toHaveBeenCalledWith(selection.sourceUri, [{ crop: { originX: 120, originY: 320, width: 600, height: 960 } }], { compress: 0.72, format: 'jpeg' });
});
it('preserves the original file for full image selection', async () => {
  expect(await cropEvidencePhoto(selection.sourceUri, { ...selection, box: { x: 0, y: 0, w: 1, h: 1 } })).toBe(selection.sourceUri);
  expect(manipulateAsync).not.toHaveBeenCalled();
});
it('rejects stale or out-of-bounds selections before writing files', async () => {
  await expect(cropEvidencePhoto('file:///new.jpg', selection)).rejects.toThrow();
  await expect(cropEvidencePhoto(selection.sourceUri, { ...selection, box: { x: 0.9, y: 0, w: 0.5, h: 1 } })).rejects.toThrow();
  expect(manipulateAsync).not.toHaveBeenCalled();
});
it('excludes letterbox space and clamps dragging/resizing to the image', () => {
  expect(computeImageRect({ width: 400, height: 600 }, { width: 1200, height: 600 })).toEqual({ left: 0, top: 200, width: 400, height: 200 });
  expect(moveFocusBox(selection.box, 2, -2)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.6 });
  const resized = resizeFocusCorner('br', selection.box, 2, 2);
  expect(resized.x + resized.w).toBe(1);
  expect(resized.y + resized.h).toBe(1);
});

it('resizes a large selected crop in the same native pass', async () => {
  await cropEvidencePhoto(selection.sourceUri, { ...selection, size: { width: 6000, height: 4000 } });
  expect(manipulateAsync).toHaveBeenCalledWith(selection.sourceUri, [
    { crop: { originX: 600, originY: 800, width: 3000, height: 2400 } },
    { resize: { width: 1600 } },
  ], { compress: 0.72, format: 'jpeg' });
});
it('bounds a full-resolution image even when no crop is requested', async () => {
  await cropEvidencePhoto(selection.sourceUri, { ...selection, size: { width: 3000, height: 4000 }, box: { x: 0, y: 0, w: 1, h: 1 } });
  expect(manipulateAsync).toHaveBeenCalledWith(selection.sourceUri, [{ resize: { height: 1600 } }], { compress: 0.72, format: 'jpeg' });
});
