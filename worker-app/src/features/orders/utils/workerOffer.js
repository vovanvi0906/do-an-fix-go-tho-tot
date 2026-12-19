// Also reject stale payloads from a delayed socket or an older backend.
export function workerOfferRemaining(offer, now = Date.now()) {
  const start = Date.parse(offer?.createdAt);
  const expires = offer?.expiresAt ? Date.parse(offer.expiresAt) : offer?.scheduledAt ? Date.parse(offer.scheduledAt) : start + 24 * 60 * 60 * 1000;
  if (!Number.isFinite(start) || start > now || !Number.isFinite(expires) || expires <= now) return 0;
  return Math.min(30, offer.countdownSeconds || 30, Math.ceil((expires - now) / 1000));
}
