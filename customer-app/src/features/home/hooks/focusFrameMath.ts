import type { FocusBox } from '../../../services/api/aiService';

export type FocusCorner = 'tl' | 'tr' | 'bl' | 'br';
export const DEFAULT_FOCUS_BOX: FocusBox = { x: 0.14, y: 0.14, w: 0.72, h: 0.72 };
const MIN_SIZE = 0.16;

export const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

export function computeImageRect(
  container: { width: number; height: number },
  imgSize: { width: number; height: number } | null,
) {
  if (!container.width || !container.height) return { left: 0, top: 0, width: 300, height: 420 };
  if (!imgSize?.width || !imgSize?.height) return { left: 0, top: 0, ...container };
  const scale = Math.min(container.width / imgSize.width, container.height / imgSize.height);
  const width = imgSize.width * scale;
  const height = imgSize.height * scale;
  return { left: (container.width - width) / 2, top: (container.height - height) / 2, width, height };
}

export function moveFocusBox(start: FocusBox, dxNorm: number, dyNorm: number): FocusBox {
  return {
    ...start,
    x: clamp(start.x + dxNorm, 0, 1 - start.w),
    y: clamp(start.y + dyNorm, 0, 1 - start.h),
  };
}

export function resizeFocusCorner(
  corner: FocusCorner,
  start: FocusBox,
  dxNorm: number,
  dyNorm: number,
): FocusBox {
  const right = start.x + start.w;
  const bottom = start.y + start.h;
  let x = start.x;
  let y = start.y;
  let r = right;
  let b = bottom;

  if (corner === 'tl' || corner === 'bl') x = clamp(start.x + dxNorm, 0, right - MIN_SIZE);
  if (corner === 'tr' || corner === 'br') r = clamp(right + dxNorm, start.x + MIN_SIZE, 1);
  if (corner === 'tl' || corner === 'tr') y = clamp(start.y + dyNorm, 0, bottom - MIN_SIZE);
  if (corner === 'bl' || corner === 'br') b = clamp(bottom + dyNorm, start.y + MIN_SIZE, 1);

  return { x, y, w: r - x, h: b - y };
}

export function computeCroppedFrameStyle(
  focusBox: FocusBox | null | undefined,
  imgSize: { width: number; height: number } | null | undefined,
  maxFrameSize: number,
) {
  if (!focusBox || (focusBox.w >= 0.99 && focusBox.h >= 0.99)) {
    return { frameW: maxFrameSize, frameH: maxFrameSize, imageStyle: { width: maxFrameSize, height: maxFrameSize, left: 0, top: 0 } };
  }
  const natW = imgSize?.width || 1;
  const natH = imgSize?.height || 1;
  const cropAspect = (focusBox.w * natW) / (focusBox.h * natH);
  const frameW = cropAspect >= 1 ? maxFrameSize : Math.max(150, Math.round(maxFrameSize * cropAspect));
  const frameH = cropAspect >= 1 ? Math.max(150, Math.round(maxFrameSize / cropAspect)) : maxFrameSize;
  const fullW = frameW / focusBox.w;
  const fullH = frameH / focusBox.h;
  return {
    frameW,
    frameH,
    imageStyle: {
      position: 'absolute' as const,
      width: fullW,
      height: fullH,
      left: -(focusBox.x * fullW),
      top: -(focusBox.y * fullH),
    },
  };
}
