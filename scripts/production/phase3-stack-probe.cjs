// Synthetic actors only in the session Docker bridge DB; trusted local CA, real TLS/WSS.
const path = require('node:path');
const fs = require('node:fs');
const modules = path.resolve(__dirname, '../../server/node_modules');
const { PrismaClient } = require(path.join(modules, '@prisma/client'));
const { JwtService } = require(path.join(modules, '@nestjs/jwt'));
const { io } = require(path.join(modules, 'socket.io-client'));
const database = new URL(process.env.FIXGO_QA_DATABASE_URL);
const base = process.env.FIXGO_QA_HTTPS_ORIGIN;
if (!/^fixgo-phase3-[a-f0-9]+$/.test(process.env.FIXGO_QA_DATABASE_PROJECT || '') ||
    !/^172\.\d+\.\d+\.\d+$/.test(database.hostname) || database.hostname !== process.env.FIXGO_QA_DATABASE_HOST ||
    database.port !== '5432' || database.pathname !== '/fixgo') throw Error('Session Docker bridge database required');
if (!/^https:\/\/localhost:\d+$/.test(base)) throw Error('Loopback HTTPS origin required');
const db = new PrismaClient({ datasourceUrl: database.toString() });
const jwt = new JwtService({ secret: process.env.FIXGO_QA_JWT_SECRET });
const ca = fs.readFileSync(process.env.FIXGO_QA_CA);
const report = { checks: [], load: {} };
function check(label, ok) { if (!ok) throw Error(label); report.checks.push({ label, status: 'PASS' }); }
function summary(rows) {
  const times = rows.map(r => r.ms).sort((a, b) => a - b);
  return { requests: rows.length, p50_ms: times[Math.ceil(times.length * .5) - 1], p95_ms: times[Math.ceil(times.length * .95) - 1],
    errors: rows.filter(r => !r.ok).length, error_rate: rows.filter(r => !r.ok).length / rows.length };
}
async function socketProbe(namespace, token, allowed, origin) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const socket = io(base + namespace, { auth: { token }, transports: ['websocket'], ca,
      rejectUnauthorized: true, reconnection: false, forceNew: true, timeout: 4000,
      ...(origin ? { extraHeaders: { Origin: origin } } : {}) });
    let finished = false;
    const timer = setTimeout(() => done(false), 5000);
    function done(connected) {
      if (finished) return;
      finished = true;
      clearTimeout(timer); socket.disconnect();
      if (connected !== allowed) reject(Error('Unexpected WSS authorization: ' + namespace));
      else resolve({ ms: performance.now() - start, ok: connected === allowed });
    }
    socket.once('connect', () => setTimeout(() => done(socket.connected), 200));
    socket.once('disconnect', () => done(false)); socket.once('connect_error', () => done(false));
  });
}
(async () => {
  try {
    const admin = await db.user.create({ data: { role: 'ADMIN', name: 'Synthetic Phase3 QA' } });
    const customer = await db.user.create({ data: { role: 'CUSTOMER', name: 'Synthetic Phase3 QA' } });
    const access = jwt.sign({ sub: admin.id }, { expiresIn: '5m' });
    const customerAccess = jwt.sign({ sub: customer.id }, { expiresIn: '5m' });
    const refresh = jwt.sign({ sub: admin.id, type: 'refresh' }, { expiresIn: '5m' });
    for (const [label, namespace, token, expected, origin] of [
      ['root rejects anonymous', '', '', false], ['root rejects customer', '', customerAccess, false],
      ['root rejects refresh', '', refresh, false], ['root allows active admin', '', access, true],
      ['reject unapproved Origin', '', access, false, 'https://evil.invalid'],
      ...['/orders', '/face-reviews', '/admin-notifications'].flatMap(ns => [[ns + ' allows admin', ns, access, true], [ns + ' rejects anonymous', ns, '', false]])]) {
      await socketProbe(namespace, token, expected, origin); check('WSS ' + label, true);
    }
    const profile = await fetch(base + '/api/users/profile', { headers: { Authorization: 'Bearer ' + customerAccess } });
    check('JWT authenticated profile over HTTPS', profile.status === 200);
    const rejected = await fetch(base + '/api/users/profile', { headers: { Authorization: 'Bearer ' + refresh } });
    check('Refresh token rejected by REST', rejected.status === 401);
    const allowed = await fetch(base + '/api/health', { headers: { Origin: 'https://admin.fixgo.test' } });
    const denied = await fetch(base + '/api/health', { headers: { Origin: 'https://evil.invalid' } });
    check('CORS exact allowed origin', allowed.headers.get('access-control-allow-origin') === 'https://admin.fixgo.test' && !denied.headers.has('access-control-allow-origin'));
    const nearby = await fetch(base + '/api/workers/nearby?lat=10.8&lng=106.7&radius=5');
    check('PostGIS nearby request with no eligible workers', nearby.status === 200);
    const worker = await db.user.create({ data: { role: 'WORKER', name: 'Synthetic Phase3 QA' } });
    const profileWorker = await db.workerProfile.create({ data: { userId: worker.id, fullName: 'Synthetic Phase3 QA', idCardNumber: '000000000000' } });
    await db.workerWallet.create({ data: { workerId: profileWorker.id, balance: 0 } });
    const workerAccess = jwt.sign({ sub: worker.id }, { expiresIn: '5m' });
    const wallet = await fetch(base + '/api/workers/me/wallet', { headers: { Authorization: 'Bearer ' + workerAccess } });
    const walletBody = await wallet.json();
    check('Worker wallet empty balance cannot accept orders', wallet.status === 200 && walletBody.data?.canAcceptOrders === false);
    const target = await db.serviceTarget.findFirst();
    const service = await db.service.create({ data: { categoryId: target.categoryId, targetId: target.id, name: 'Synthetic QA service', basePrice: 100000 } });
    const created = await fetch(base + '/api/orders', { method: 'POST', headers: { Authorization: 'Bearer ' + customerAccess, 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoryId: target.categoryId, targetId: target.id, serviceId: service.id, lat: 10.8, lng: 106.7, addressText: 'Synthetic QA' }) });
    check('Customer creates order through real backend/DB/queue', created.status === 201);
    const orders = await fetch(base + '/api/orders', { headers: { Authorization: 'Bearer ' + customerAccess } });
    check('Customer lists own orders', orders.status === 200);
    report.business_limits = { full_order_lifecycle: 'BLOCKED_PAD', customer_acceptance: 'NOT_RUN', payment_provider: 'NOT_RUN', wallet_settlement: 'NOT_RUN',
      reason: 'No approved PAD corpus/proof or external test credentials; no forced workflow transitions.' };
    // The production decoder intentionally rejects data URLs/private image hosts.
    // Use the vendor's public demo fixture through the unchanged HTTPS allowlist.
    const imageUrl = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
    const ai = await fetch(base + '/api/ai/analyze-incident', { method: 'POST', headers: { Authorization: 'Bearer ' + customerAccess, 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl, description: 'Synthetic Phase3 QA' }) });
    const aiResponse = await ai.json();
    const aiBody = aiResponse.data || aiResponse;
    report.ai_result = { http: ai.status, recognitionStatus: aiBody.recognitionStatus, engine: aiBody.engine, fixture: 'Cloudinary public demo sample (read-only, no credentials)' };
    check('Backend to actual AI inference over Docker network', ai.status === 201 && aiBody.engine === 'model' && ['RECOGNIZED', 'AMBIGUOUS', 'UNKNOWN'].includes(aiBody.recognitionStatus));
    const invalid = new FormData();
    invalid.append('image', new Blob(['invalid fixture'], { type: 'image/jpeg' }), 'invalid.jpg');
    const upload = await fetch(base + '/api/orders/diagnose-upload', { method: 'POST', body: invalid });
    check('Invalid image upload rejected before provider call', upload.status === 400);
    report.provider_upload = { status: 'NOT_RUN', reason: 'No approved Cloudinary test credentials; successful provider upload cannot be certified.' };
    const restRows = [];
    for (let batch = 0; batch < 10; batch++) {
      restRows.push(...await Promise.all(Array.from({ length: 4 }, async () => {
        const t = performance.now(); const r = await fetch(base + '/api/health'); await r.text();
        return { ms: performance.now() - t, ok: r.status === 200 };
      })));
    }
    report.load.rest = { concurrency: 4, ...summary(restRows) };
    const socketRows = [];
    for (let batch = 0; batch < 2; batch++) socketRows.push(...await Promise.all(Array.from({ length: 5 }, () => socketProbe('/orders', access, true))));
    report.load.wss = { concurrency: 5, ...summary(socketRows), latency_includes_stability_wait_ms: 200 };
    console.log(JSON.stringify(report));
  } finally { await db.$disconnect(); }
})().catch(error => { console.log(JSON.stringify(report)); console.error('Phase3 proxy probe failed: ' + error.message.replace(/(?:postgresql|redis):\/\/\S+/g, '[private URL]')); process.exitCode = 1; });
