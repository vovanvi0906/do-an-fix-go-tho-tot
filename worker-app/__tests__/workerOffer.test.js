import { workerOfferRemaining } from '../src/features/orders/utils/workerOffer';

const now = Date.parse('2026-12-16T12:57:00Z');
it('rejects stale, future and undated offers', () => {
  expect(workerOfferRemaining({ createdAt: '2026-12-02T07:14:35Z' }, now)).toBe(0);
  expect(workerOfferRemaining({ createdAt: '2026-12-16T13:00:00Z' }, now)).toBe(0);
  expect(workerOfferRemaining({}, now)).toBe(0);
});
it('honors expiry without restarting a full countdown', () => {
  const offer = { createdAt: '2026-12-16T12:56:00Z', expiresAt: '2026-12-16T12:57:08Z', countdownSeconds: 30 };
  expect(workerOfferRemaining(offer, now)).toBe(8);
  expect(workerOfferRemaining(offer, now + 8000)).toBe(0);
});
it('offers scheduled orders before the appointment and expires at its time', () => {
  const offer = { createdAt: '2026-12-02T07:14:35Z', scheduledAt: '2026-12-16T13:00:00Z' };
  expect(workerOfferRemaining(offer, now)).toBe(30);
  expect(workerOfferRemaining({ ...offer, scheduledAt: '2026-12-16T12:56:00Z' }, now)).toBe(0);
});
