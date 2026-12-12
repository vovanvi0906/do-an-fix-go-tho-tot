import { JwtService } from '@nestjs/jwt';
import { FaceReviewGateway, FACE_REVIEW_EVENT } from './face-review.gateway';
function setup(actor = { role: 'ADMIN', status: 'ACTIVE' }) {
  const emit = jest.fn(), server = { use: jest.fn(), to: jest.fn(() => ({ emit })) };
  const subscriber = { subscribe: jest.fn(async () => {}), on: jest.fn(), quit: jest.fn(async () => {}) };
  const redis = { getClient: () => ({ duplicate: () => subscriber, publish: jest.fn(async () => 1) }) };
  const gateway = new FaceReviewGateway({ user: { findUnique: jest.fn(async () => actor) } }, redis);
  gateway.server = server; gateway.afterInit(server);
  return { gateway, emit, server, subscriber };
}
const token = payload => new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' }).sign({ sub: 'test-admin', ...payload }, { expiresIn: '1h' });
it.each([{ role: 'WORKER', status: 'ACTIVE' }, { role: 'ADMIN', status: 'BLOCKED' }, null])('rejects unauthorized socket actor %j', async actor => {
  const { gateway, server } = setup(actor), next = jest.fn();
  await server.use.mock.calls[0][0]({ handshake: { auth: { token: token({}) } } }, next);
  expect(next).toHaveBeenCalledWith(expect.any(Error)); await gateway.onModuleDestroy();
});
it('accepts active admins and rejects refresh tokens', async () => {
  const { gateway, server } = setup(), next = jest.fn();
  const client = { handshake: { auth: { token: token({}) } } };
  await server.use.mock.calls[0][0](client, next); expect(next).toHaveBeenCalledWith(); expect(client.data.expiresAt).toBeGreaterThan(Date.now());
  next.mockClear(); client.handshake.auth.token = token({ type: 'refresh' });
  await server.use.mock.calls[0][0](client, next); expect(next).toHaveBeenCalledWith(expect.any(Error));
  await gateway.onModuleDestroy();
});
it('emits metadata only to the admin room and does not echo its own Redis message', async () => {
  const { gateway, server, emit, subscriber } = setup();
  gateway.broadcast({ workerId: 'w', action: 'SUBMITTED', eventId: 'event', at: 'now', image: 'secret', embedding: [1] });
  expect(server.to).toHaveBeenCalledWith('admin_face_reviews');
  expect(emit).toHaveBeenCalledWith(FACE_REVIEW_EVENT, { workerId: 'w', action: 'SUBMITTED', eventId: 'event', at: 'now' });
  emit.mockClear(); gateway.changed('w', 'WITHDRAWN'); expect(emit).toHaveBeenCalledTimes(1);
  const message = subscriber.on.mock.calls.find(([event]) => event === 'message')[1];
  message('face:review:changed', JSON.stringify({ workerId: 'w', action: 'WITHDRAWN', eventId: 'e', origin: gateway.instanceId }));
  expect(emit).toHaveBeenCalledTimes(1);
  await gateway.onModuleDestroy();
});
