// Enough detail for work-area evidence while bounding decode, crop and upload costs.
export const EVIDENCE_MAX_EDGE = 1600;
export const EVIDENCE_JPEG_QUALITY = 0.72;

export function chooseEvidencePictureSize(sizes = []) {
  const valid = sizes.map(value => {
    const match = /^(\d+)x(\d+)$/.exec(value);
    if (!match) return null;
    const width = Number(match[1]), height = Number(match[2]);
    return width > 0 && height > 0 ? { value, edge: Math.max(width, height), pixels: width * height } : null;
  }).filter(Boolean);
  // Prefer the closest supported size at or below the target; keep small
  // thumbnails out when a more detailed camera size is available.
  const bounded = valid.filter(size => size.edge <= EVIDENCE_MAX_EDGE);
  if (bounded.some(size => size.edge >= 1280))
    return bounded.sort((a, b) => b.edge - a.edge || b.pixels - a.pixels)[0].value;
  const larger = valid.filter(size => size.edge > EVIDENCE_MAX_EDGE);
  if (larger.length) return larger.sort((a, b) => a.edge - b.edge || b.pixels - a.pixels)[0].value;
  return bounded.sort((a, b) => b.edge - a.edge || b.pixels - a.pixels)[0]?.value;
}
