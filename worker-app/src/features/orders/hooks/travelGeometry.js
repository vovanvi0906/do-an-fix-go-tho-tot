export function distanceBetween(a, b) {
  if (!a || !b) return Infinity;
  const r = Math.PI / 180;
  const q =
    Math.sin(((b.latitude - a.latitude) * r) / 2) ** 2 +
    Math.cos(a.latitude * r) *
      Math.cos(b.latitude * r) *
      Math.sin(((b.longitude - a.longitude) * r) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, q)));
}
export function distanceToRoute(point, coordinates) {
  if (!point || !coordinates?.length) return Infinity;
  const k = (Math.PI / 180) * 6371000,
    cosine = Math.cos((point.latitude * Math.PI) / 180);
  let best = Infinity;
  for (let i = 1; i < coordinates.length; i++) {
    const a = coordinates[i - 1],
      b = coordinates[i];
    const ax = (a[1] - point.longitude) * k * cosine,
      ay = (a[0] - point.latitude) * k;
    const bx = (b[1] - point.longitude) * k * cosine,
      by = (b[0] - point.latitude) * k;
    const dx = bx - ax,
      dy = by - ay,
      denom = dx * dx + dy * dy;
    const t = denom
      ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / denom))
      : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
