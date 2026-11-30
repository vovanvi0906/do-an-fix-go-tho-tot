// TC-32 live: Worker đăng ký → Admin duyệt → Worker nhận thông báo → nhận đơn thuộc dịch vụ (full AppModule).
// Usage: SVC_DISPOSABLE_DATABASE_URL=... SVC_E2E_BASE=http://localhost:3100 node test/worker-services/live.e2e.cjs
require('dotenv').config({ quiet: true });
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { JwtService } = require('@nestjs/jwt');
const { io } = require('socket.io-client');
const { assertSvcDisposable } = require('./disposable.cjs');

const base = process.env.SVC_E2E_BASE || 'http://localhost:3100';
const db = new PrismaClient({ datasourceUrl: assertSvcDisposable(process.env.SVC_DISPOSABLE_DATABASE_URL) });
const jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
const tok = (u) => jwt.sign({ sub: u.id, role: u.role }, { expiresIn: '10m' });
async function api(method, path, user, body) {
  const res = await fetch(`${base}/api${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok(user)}` }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
const connect = (u) => new Promise((ok, fail) => { const s = io(`${base}/orders`, { auth: { token: tok(u) }, transports: ['websocket'] }); s.on('connect', () => ok(s)); s.on('connect_error', fail); });
const next = (s, type) => new Promise((ok, fail) => {
  const t = setTimeout(() => fail(new Error(`timeout ${type}`)), 5000);
  const h = (e) => { if (e.type === type) { clearTimeout(t); s.off('worker-service:updated', h); ok(e); } };
  s.on('worker-service:updated', h);
});

(async () => {
  const tag = Date.now();
  const cat = await db.serviceCategory.create({ data: { name: `E2E Điện lạnh ${tag}` } });
  const svc = await db.service.create({ data: { name: `E2E Sửa chữa máy lạnh ${tag}`, categoryId: cat.id, basePrice: 250000 } });
  const old = await db.service.create({ data: { name: `E2E Vệ sinh ${tag}`, categoryId: cat.id, basePrice: 150000 } });
  const wu = await db.user.create({ data: { role: 'WORKER', status: 'ACTIVE', name: `Thợ E2E ${tag}` } });
  const wp = await db.workerProfile.create({ data: { userId: wu.id, approvalStatus: 'APPROVED', isOnline: true, currentLat: 10.8, currentLng: 106.7 } });
  await db.workerService.create({ data: { workerId: wp.id, serviceId: old.id, approvalStatus: 'APPROVED' } });
  const admin = await db.user.create({ data: { role: 'ADMIN', status: 'ACTIVE', name: `Admin E2E ${tag}` } });
  const cust = await db.user.create({ data: { role: 'CUSTOMER', status: 'ACTIVE' } });
  const ws = await connect(wu);

  assert.equal((await api('PUT', '/workers/me/services', wu, { serviceIds: [svc.id] })).status, 409);
  const req = await api('POST', '/workers/me/service-requests', wu, { serviceIds: [svc.id] });
  assert.equal(req.status, 201); assert.equal(req.body.status, 'PENDING');
  console.log('✓ Thợ APPROVED đăng ký thêm → PENDING (PUT thay-thế-toàn-bộ bị chặn 409)');

  const order = await db.order.create({ data: { customerId: cust.id, categoryId: cat.id, serviceId: svc.id, status: 'SEARCHING_WORKER', addressText: 'E2E', lat: 10.8, lng: 106.7, estimatedPrice: 250000 } });
  const early = await api('POST', `/orders/${order.id}/accept`, wu);
  assert.equal(early.status, 400); assert.match(JSON.stringify(early.body), /WORKER_SERVICE_NOT_ELIGIBLE/);
  console.log('✓ Dịch vụ PENDING: nhận đơn bị từ chối (WORKER_SERVICE_NOT_ELIGIBLE)');

  const list = await api('GET', '/admin/worker-service-requests', admin);
  const row = list.body.data.find((r) => r.serviceId === svc.id);
  const evt = next(ws, 'WORKER_SERVICE_APPROVED');
  assert.equal((await api('PATCH', `/admin/worker-service-requests/${row.id}/approve`, admin, { expectedVersion: row.version })).status, 200);
  assert.match((await evt).serviceName, /Sửa chữa máy lạnh/);
  const mine = await api('GET', '/workers/me/services', wu);
  assert.equal(mine.body.summary.ACTIVE, 2);
  assert.equal((await db.workerProfile.findUnique({ where: { id: wp.id } })).approvalStatus, 'APPROVED');
  console.log('✓ Admin duyệt → Thợ nhận socket WORKER_SERVICE_APPROVED, 2 dịch vụ hoạt động, hồ sơ vẫn APPROVED');
  const events = await api('GET', '/workers/me/service-events', wu);
  assert.equal(events.status, 200); assert.equal(events.body.items[0].type, 'APPROVED');
  assert.match(events.body.items[0].serviceName, /Sửa chữa máy lạnh/);
  console.log('✓ Tab Thông báo: GET /workers/me/service-events trả kết quả duyệt (bền vững từ audit)');

  const accepted = await api('POST', `/orders/${order.id}/accept`, wu);
  assert.ok([200, 201].includes(accepted.status), JSON.stringify(accepted.body));
  assert.equal((await db.order.findUnique({ where: { id: order.id } })).workerId, wp.id);
  console.log('✓ Sau khi duyệt: thợ nhận được đơn thuộc dịch vụ (MATCHED)');
  ws.close();
  await db.$disconnect();
  console.log('PASS live E2E Worker → Admin → Worker → Order acceptance');
})().catch(async (e) => { console.error('FAIL live E2E:', e.message); await db.$disconnect(); process.exit(1); });
