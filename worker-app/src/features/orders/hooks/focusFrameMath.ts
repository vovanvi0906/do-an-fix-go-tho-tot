export type FocusBox = { x: number; y: number; w: number; h: number };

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
