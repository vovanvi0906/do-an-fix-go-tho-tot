// Synthetic actors in the session-owned database only. Never runs against a development URL.
const path = require('node:path');
const modules = path.resolve(__dirname, '../../server/node_modules');
const { PrismaClient } = require(path.join(modules, '@prisma/client'));
const { JwtService } = require(path.join(modules, '@nestjs/jwt'));
const { io } = require(path.join(modules, 'socket.io-client'));
const database = new URL(process.env.FIXGO_QA_DATABASE_URL);
if (database.hostname !== '127.0.0.1' || database.port === '5432' || database.pathname !== '/fixgo') throw Error('Disposable QA database required');
const base = process.env.FIXGO_QA_BACKEND_ORIGIN;
if (!/^http:\/\/172\.[0-9.]+:3000$/.test(base)) throw Error('Disposable Docker bridge origin required');
const db = new PrismaClient({ datasourceUrl: database.toString() });
const jwt = new JwtService({ secret: process.env.FIXGO_QA_JWT_SECRET });
const checks = [];
async function connect(label, namespace, token, expected, origin) {
  return new Promise((resolve, reject) => {
    const socket = io(base + namespace, { auth: { token }, transports: ['websocket'],
      reconnection: false, forceNew: true, timeout: 3000,
      ...(origin ? { extraHeaders: { Origin: origin } } : {}) });
    let finished = false;
    const timer = setTimeout(() => done(false), 4000);
    function done(connected) {
      if (finished) return;
      finished = true;
      clearTimeout(timer); socket.disconnect();
      if (connected !== expected) reject(Error('Unexpected socket authorization: ' + label));
      else { checks.push({ label, status: 'PASS' }); resolve(); }
    }
    socket.once('connect', () => setTimeout(() => done(socket.connected), 150));
    socket.once('disconnect', () => done(false)); socket.once('connect_error', () => done(false));
  });
}
(async () => {
  try {
    const admin = await db.user.create({ data: { role: 'ADMIN', name: 'Synthetic deployment QA' } });
    const customer = await db.user.create({ data: { role: 'CUSTOMER', name: 'Synthetic deployment QA' } });
    const access = jwt.sign({ sub: admin.id }, { expiresIn: '2m' });
    const customerAccess = jwt.sign({ sub: customer.id }, { expiresIn: '2m' });
    const refresh = jwt.sign({ sub: admin.id, type: 'refresh' }, { expiresIn: '2m' });
    await connect('root rejects anonymous', '', '', false);
    await connect('root rejects customer', '', customerAccess, false);
    await connect('root rejects refresh', '', refresh, false);
    await connect('root allows active admin', '', 'Bearer ' + access, true);
    await connect('websocket rejects unapproved Origin', '', access, false, 'https://evil.invalid');
    for (const namespace of ['/orders', '/face-reviews', '/admin-notifications']) {
      await connect(namespace + ' allows admin', namespace, access, true);
      await connect(namespace + ' rejects anonymous', namespace, '', false);
    }
    const allowed = await fetch(base + '/api/health', { headers: { Origin: 'https://admin.fixgo.test' } });
    const denied = await fetch(base + '/api/health', { headers: { Origin: 'https://evil.invalid' } });
    if (allowed.headers.get('access-control-allow-origin') !== 'https://admin.fixgo.test' || denied.headers.has('access-control-allow-origin')) throw Error('REST CORS boundary failure');
    checks.push({ label: 'REST CORS exact origin', status: 'PASS' });
    console.log(JSON.stringify(checks));
  } finally { await db.$disconnect(); }
})().catch(error => { console.error(/^(Unexpected socket authorization:|REST CORS boundary failure)/.test(error.message) ? error.message : 'Disposable backend network probe failed; values withheld.'); process.exitCode = 1; });
