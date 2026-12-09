import { syncServerClock, serverNow } from '../src/utils/serverClock';
import { isCurrentFaceProof } from '../src/features/face-verification/services/proof';
const deviceTime = Date.parse('2026-12-04T09:44:08.000Z');
const serverTime = deviceTime + 1500;
const proof = { id: 'proof', purpose: 'ORDER', orderId: 'order-1', templateVersion: 1, consumedAt: null,
  issuedAt: new Date(deviceTime + 1000).toISOString(), expiresAt: new Date(serverTime + 300000).toISOString() };
afterEach(() => syncServerClock(new Date(deviceTime).toISOString(), deviceTime));
it('accepts a newly issued proof immediately when the phone is behind the server', () => {
  expect(isCurrentFaceProof(proof, 'ORDER', 'order-1', deviceTime)).toBe(false);
  syncServerClock(new Date(serverTime).toISOString(), deviceTime);
  expect(isCurrentFaceProof(proof, 'ORDER', 'order-1', deviceTime)).toBe(true);
  expect(serverNow(deviceTime + 1000)).toBe(serverTime + 1000);
});
it('still rejects expired, future, consumed and wrong-order proofs after clock sync', () => {
  syncServerClock(new Date(serverTime).toISOString(), deviceTime);
  expect(isCurrentFaceProof(proof, 'ORDER', 'other', deviceTime)).toBe(false);
  expect(isCurrentFaceProof({ ...proof, consumedAt: new Date(serverTime).toISOString() }, 'ORDER', 'order-1', deviceTime)).toBe(false);
  expect(isCurrentFaceProof({ ...proof, issuedAt: new Date(serverTime + 1000).toISOString() }, 'ORDER', 'order-1', deviceTime)).toBe(false);
  expect(isCurrentFaceProof(proof, 'ORDER', 'order-1', deviceTime + 300000)).toBe(false);
});
