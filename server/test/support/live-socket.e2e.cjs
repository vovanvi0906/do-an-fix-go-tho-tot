// Live E2E against a running server instance wired to the disposable DB:
// Worker gửi → Admin tiếp nhận → Admin phản hồi → Worker nhận socket event → Admin giải quyết → Worker xem & đóng.
// Usage: SUPPORT_DISPOSABLE_DATABASE_URL=... SUPPORT_E2E_BASE=http://localhost:3100 node test/support/live-socket.e2e.cjs
require('dotenv').config({ quiet: true });
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { JwtService } = require('@nestjs/jwt');
const { io } = require('socket.io-client');
const { assertSupportDisposable } = require('./disposable.cjs');

const base = process.env.SUPPORT_E2E_BASE || 'http://localhost:3100';
const db = new PrismaClient({ datasourceUrl: assertSupportDisposable(process.env.SUPPORT_DISPOSABLE_DATABASE_URL) });
const jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
const token = (u) => jwt.sign({ sub: u.id, role: u.role }, { expiresIn: '10m' });
const rid = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
async function api(method, path, user, body) {
  const res = await fetch(`${base}/api${path}`, {
    method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(user)}` }, body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}
const connect = (user) => new Promise((resolve, reject) => {
  const s = io(`${base}/orders`, { auth: { token: token(user) }, transports: ['websocket'] });
  s.on('connect', () => resolve(s));
  s.on('connect_error', reject);
});
const nextEvent = (socket, type, ms = 5000) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`timeout waiting ${type}`)), ms);
  const handler = (e) => { if (e.type === type) { clearTimeout(timer); socket.off('support:ticket_updated', handler); resolve(e); } };
  socket.on('support:ticket_updated', handler);
});

(async () => {
  const tag = Date.now();
  const worker = await db.user.create({ data: { role: 'WORKER', status: 'ACTIVE', name: `Thợ E2E ${tag}` } });
  const other = await db.user.create({ data: { role: 'WORKER', status: 'ACTIVE', name: `Thợ khác ${tag}` } });
  const admin = await db.user.create({ data: { role: 'ADMIN', status: 'ACTIVE', name: `Admin E2E ${tag}` } });
  await db.workerProfile.create({ data: { userId: worker.id, approvalStatus: 'APPROVED' } });
  const [ws, os, as] = await Promise.all([connect(worker), connect(other), connect(admin)]);
  await new Promise((r) => as.emit('admin:join', {}, r));
  const otherEvents = [];
  os.on('support:ticket_updated', (e) => otherEvents.push(e));

  const createdEvt = nextEvent(as, 'SUPPORT_TICKET_CREATED');
  const created = await api('POST', '/support/tickets', worker, { category: 'PAYMENT', subject: 'E2E thu nhập chưa ghi nhận', description: 'Kiểm thử luồng E2E thật qua HTTP và Socket.IO.', clientRequestId: rid() });
  assert.equal(created.status, 201); assert.equal(created.body.ticket.status, 'OPEN');
  const id = created.body.ticket.id;
  assert.equal((await createdEvt).ticketId, id);
  console.log('✓ Worker tạo ticket', created.body.ticket.ticketCode, '→ Admin nhận SUPPORT_TICKET_CREATED');

  const statusEvt = nextEvent(ws, 'SUPPORT_TICKET_STATUS_UPDATED');
  const accepted = await api('PATCH', `/admin/support/tickets/${id}/status`, admin, { status: 'IN_PROGRESS', expectedVersion: 0 });
  assert.equal(accepted.status, 200); assert.equal((await statusEvt).status, 'IN_PROGRESS');
  console.log('✓ Admin tiếp nhận → Worker nhận SUPPORT_TICKET_STATUS_UPDATED (IN_PROGRESS)');

  const replyEvt = nextEvent(ws, 'SUPPORT_TICKET_REPLIED');
  const reply = await api('POST', `/admin/support/tickets/${id}/messages`, admin, { body: 'FixGo đang đối soát giúp bạn.', clientRequestId: rid() });
  assert.equal(reply.status, 201); await replyEvt;
  const detail = await api('GET', `/support/tickets/${id}`, worker);
  assert.equal(detail.body.messages.at(-1).sender.displayName, 'FixGo Hỗ trợ');
  console.log('✓ Admin phản hồi → Worker nhận SUPPORT_TICKET_REPLIED và xem được phản hồi');

  const resolvedEvt = nextEvent(ws, 'SUPPORT_TICKET_STATUS_UPDATED');
  const resolved = await api('PATCH', `/admin/support/tickets/${id}/status`, admin, { status: 'RESOLVED', note: 'Thu nhập đã được ghi nhận sau đối soát.', expectedVersion: 1 });
  assert.equal(resolved.status, 200); assert.equal((await resolvedEvt).status, 'RESOLVED');
  const closed = await api('POST', `/support/tickets/${id}/close`, worker);
  assert.equal(closed.body.ticket.status, 'CLOSED');
  console.log('✓ Admin giải quyết → Worker xem kết quả và đóng yêu cầu');

  assert.equal((await api('GET', `/support/tickets/${id}`, other)).status, 404);
  assert.equal((await api('GET', '/admin/support/tickets', worker)).status, 403);
  assert.equal(otherEvents.length, 0, 'Other worker must never receive these events');
  console.log('✓ Thợ khác: 404 + không nhận event; Worker gọi API admin: 403');
  [ws, os, as].forEach((s) => s.close());
  await db.$disconnect();
  console.log('PASS live E2E Worker → Backend → Admin → Worker');
})().catch(async (e) => { console.error('FAIL live E2E:', e.message); await db.$disconnect(); process.exit(1); });
