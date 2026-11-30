// Worker service approval: migration/backfill + integration tests on an explicit disposable DB only.
// Usage: SVC_DISPOSABLE_DATABASE_URL=postgresql://…/fixgo_worker_services_disposable npm run test:worker-services:disposable
const { execFileSync } = require('node:child_process');
const { mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { assertSvcDisposable } = require('../test/worker-services/disposable.cjs');

const root = path.resolve(__dirname, '..');
const url = assertSvcDisposable(process.env.SVC_DISPOSABLE_DATABASE_URL);
const env = { ...process.env, DATABASE_URL: url, SVC_DISPOSABLE_DATABASE_URL: url };
const prisma = require.resolve('prisma/build/index.js');
const run = (args, opts = {}) => execFileSync(process.execPath, args, { cwd: root, env, stdio: 'inherit', ...opts });
const sql = (file) => run([prisma, 'db', 'execute', '--url', url, '--file', file], { stdio: ['ignore', 'ignore', 'inherit'] });
const migration = path.join(root, 'prisma/migrations/20261130020000_worker_service_approval/migration.sql');
const rollback = path.join(root, 'prisma/rollback/worker_service_approval.sql');

const LEGACY = `
INSERT INTO users (id, role, status, "updatedAt") VALUES ('legacy-u-ok','WORKER','ACTIVE',now()), ('legacy-u-draft','WORKER','ACTIVE',now());
INSERT INTO worker_profiles (id, "userId", "approvalStatus", "updatedAt") VALUES ('legacy-w-ok','legacy-u-ok','APPROVED',now()), ('legacy-w-draft','legacy-u-draft','DRAFT',now());
INSERT INTO service_categories (id, name, "updatedAt") VALUES ('legacy-cat','Legacy',now());
INSERT INTO services (id, "categoryId", name, "basePrice", "updatedAt") VALUES ('legacy-s1','legacy-cat','S1',100000,now()), ('legacy-s2','legacy-cat','S2',100000,now());
INSERT INTO worker_services (id, "workerId", "serviceId", "isAvailable", "createdAt", "updatedAt") VALUES
 ('legacy-ws-ok1','legacy-w-ok','legacy-s1',true,'2026-01-02T03:04:05Z',now()),
 ('legacy-ws-ok2','legacy-w-ok','legacy-s2',false,'2026-01-03T03:04:05Z',now()),
 ('legacy-ws-draft','legacy-w-draft','legacy-s1',true,'2026-01-04T03:04:05Z',now());`;

(async () => {
  const temp = mkdtempSync(path.join(tmpdir(), 'fixgo-svc-'));
  const file = (name, content) => { const p = path.join(temp, name); writeFileSync(p, content); return p; };
  let db = new PrismaClient({ datasourceUrl: url });
  assert.equal((await db.$queryRaw`SELECT current_database() AS name`)[0].name, 'fixgo_worker_services_disposable');
  await db.$disconnect();
  sql(file('reset.sql', 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;'));
  run([prisma, 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', 'prisma/schema.prisma', '--script', '--output', path.join(temp, 'full.sql')], { stdio: 'ignore' });
  sql(path.join(temp, 'full.sql'));
  sql(rollback); // → schema as it was before this feature
  sql(file('legacy.sql', LEGACY));
  sql(migration);
  db = new PrismaClient({ datasourceUrl: url });
  const rows = Object.fromEntries((await db.workerService.findMany({ where: { id: { startsWith: 'legacy-' } } })).map((r) => [r.id, r]));
  assert.equal(rows['legacy-ws-ok1'].approvalStatus, 'APPROVED', 'approved profile keeps dispatch scope');
  assert.equal(rows['legacy-ws-ok2'].approvalStatus, 'APPROVED');
  assert.equal(rows['legacy-ws-ok2'].isAvailable, false, 'isAvailable preserved');
  assert.equal(rows['legacy-ws-draft'].approvalStatus, 'PENDING', 'unreviewed application stays PENDING');
  assert.equal(rows['legacy-ws-ok1'].requestedAt.toISOString(), '2026-01-02T03:04:05.000Z');
  assert.equal(rows['legacy-ws-ok1'].reviewedAt, null, 'unknown review time is not invented');
  await db.$disconnect();
  console.log('✓ Backfill: APPROVED profiles → APPROVED, others → PENDING, requestedAt = createdAt');
  run([prisma, 'migrate', 'diff', '--from-url', url, '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code'], { stdio: 'ignore' });
  console.log('✓ No drift between migrated DB and schema.prisma');
  // `db push` scenario: columns exist but the backfill never ran → the repair script must fix
  // exactly the legacy rows and leave a genuine new PENDING request (it has an audit) untouched.
  db = new PrismaClient({ datasourceUrl: url });
  await db.$executeRawUnsafe(`UPDATE worker_services SET "approvalStatus"='PENDING' WHERE id IN ('legacy-ws-ok1','legacy-ws-ok2')`);
  await db.$executeRawUnsafe(`INSERT INTO services (id, "categoryId", name, "basePrice", "updatedAt") VALUES ('legacy-s3','legacy-cat','S3',100000,now())`);
  await db.workerService.create({ data: { id: 'legacy-ws-new', workerId: 'legacy-w-ok', serviceId: 'legacy-s3', approvalStatus: 'PENDING' } });
  await db.workerServiceAudit.create({ data: { workerServiceId: 'legacy-ws-new', workerId: 'legacy-w-ok', serviceId: 'legacy-s3', action: 'REQUESTED' } });
  await db.$disconnect();
  const repair = (args) => execFileSync(process.execPath, [path.join(root, 'scripts/repair-worker-service-backfill.cjs'), ...args], { cwd: root, env: { ...env, BACKFILL_DATABASE_URL: url } }).toString();
  assert.match(repair([]), /^2 legacy/m, 'dry-run reports exactly the 2 legacy rows');
  assert.match(repair(['--apply']), /Repaired 2 row/);
  assert.match(repair(['--apply']), /^0 legacy/m, 'repair is idempotent');
  db = new PrismaClient({ datasourceUrl: url });
  const after = Object.fromEntries((await db.workerService.findMany({ where: { id: { startsWith: 'legacy-' } } })).map((r) => [r.id, r.approvalStatus]));
  assert.deepEqual(after, { 'legacy-ws-ok1': 'APPROVED', 'legacy-ws-ok2': 'APPROVED', 'legacy-ws-draft': 'PENDING', 'legacy-ws-new': 'PENDING' });
  await db.$disconnect();
  console.log('✓ db-push repair: fixes only legacy rows, keeps real PENDING requests, idempotent');
  run([require.resolve('jest/bin/jest'), '--config', 'test/worker-services/jest.config.cjs', '--runInBand']);
  db = new PrismaClient({ datasourceUrl: url });
  const before = await db.workerService.count();
  await db.$disconnect();
  sql(rollback);
  db = new PrismaClient({ datasourceUrl: url });
  const [{ count }] = await db.$queryRaw`SELECT count(*)::int AS count FROM worker_services`;
  const cols = await db.$queryRaw`SELECT column_name FROM information_schema.columns WHERE table_name='worker_services' AND column_name='approvalStatus'`;
  assert.equal(count, before, 'rollback keeps every worker_services row');
  assert.equal(cols.length, 0);
  await db.$disconnect();
  sql(migration);
  console.log('PASS: legacy backfill → no drift → integration tests → rollback (rows kept) → reapply.');
})().catch((error) => { console.error('FAIL worker-services disposable validation:', error.message); process.exitCode = 1; });
