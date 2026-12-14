import { EVIDENCE_MAX_EDGE, EVIDENCE_JPEG_QUALITY } from './evidencePhotoSettings';

function loadImageManipulator() {
  try {
    // Older development APKs may not include this native dependency yet.
    // Load only when needed so opening an order remains available.
    return require('expo-image-manipulator');
  } catch (error) {
    if (!error.message?.includes('ExpoImageManipulator')) throw error;
    throw new Error('Bản ứng dụng hiện tại thiếu bộ xử lý ảnh. Vui lòng build và cài lại ứng dụng thợ.');
  }
}

// The frame is normalized against the contained image, excluding letterbox space.
export async function cropEvidencePhoto(sourceUri, selection) {
  const { box, size } = selection || {};
  if (selection?.sourceUri !== sourceUri ||
      ![size?.width, size?.height, box?.x, box?.y, box?.w, box?.h].every(Number.isFinite) ||
      size.width < 1 || size.height < 1 || box.x < 0 || box.y < 0 || box.w <= 0 || box.h <= 0 ||
      box.x + box.w > 1.000001 || box.y + box.h > 1.000001) {
    throw new Error('Chưa xác định được vùng ảnh. Vui lòng chờ ảnh tải xong hoặc chụp lại.');
  }
  const fullImage = box.x === 0 && box.y === 0 && box.w === 1 && box.h === 1;
  if (fullImage && Math.max(size.width, size.height) <= EVIDENCE_MAX_EDGE) return sourceUri;
  const originX = Math.min(size.width - 1, Math.max(0, Math.round(box.x * size.width)));
  const originY = Math.min(size.height - 1, Math.max(0, Math.round(box.y * size.height)));
  const width = Math.max(1, Math.min(size.width - originX, Math.round(box.w * size.width)));
  const height = Math.max(1, Math.min(size.height - originY, Math.round(box.h * size.height)));
  const actions = fullImage ? [] : [{ crop: { originX, originY, width, height } }];
  if (Math.max(width, height) > EVIDENCE_MAX_EDGE)
    actions.push({ resize: width >= height ? { width: EVIDENCE_MAX_EDGE } : { height: EVIDENCE_MAX_EDGE } });
  // Crop and resize in one native pass, with a single JPEG encode.
  const { manipulateAsync, SaveFormat } = loadImageManipulator();
  const result = await manipulateAsync(sourceUri, actions, {
    compress: EVIDENCE_JPEG_QUALITY, format: SaveFormat.JPEG,
  });
  if (!result?.uri) throw new Error('Chưa cắt được ảnh. Vui lòng thử lại.');
  return result.uri;
}
