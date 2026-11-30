// Support Ticket migration + integration test on an explicit disposable DB only.
// Usage: SUPPORT_DISPOSABLE_DATABASE_URL=postgresql://.../fixgo_support_disposable npm run test:support:disposable
const { execFileSync } = require('node:child_process');
const { mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { assertSupportDisposable } = require('../test/support/disposable.cjs');

const root = path.resolve(__dirname, '..');
const url = assertSupportDisposable(process.env.SUPPORT_DISPOSABLE_DATABASE_URL);
const env = { ...process.env, DATABASE_URL: url, SUPPORT_DISPOSABLE_DATABASE_URL: url };
const prisma = require.resolve('prisma/build/index.js');
const run = (args, opts = {}) => execFileSync(process.execPath, args, { cwd: root, env, stdio: 'inherit', ...opts });
const sql = (file) => run([prisma, 'db', 'execute', '--url', url, '--file', file]);
const BASELINE_REF = '941982c'; // last commit before the support module
const migration = path.join(root, 'prisma/migrations/20261130000000_support_tickets/migration.sql');
const rollback = path.join(root, 'prisma/rollback/support_tickets.sql');

(async () => {
  const temp = mkdtempSync(path.join(tmpdir(), 'fixgo-support-'));
  let db = new PrismaClient({ datasourceUrl: url });
  assert.equal((await db.$queryRaw`SELECT current_database() AS name`)[0].name, 'fixgo_support_disposable');
  await db.$disconnect();
  writeFileSync(path.join(temp, 'reset.sql'), 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  sql(path.join(temp, 'reset.sql'));
  writeFileSync(path.join(temp, 'baseline.prisma'), execFileSync('git', ['show', `${BASELINE_REF}:server/prisma/schema.prisma`], { cwd: root }));
  run([prisma, 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', path.join(temp, 'baseline.prisma'), '--script', '--output', path.join(temp, 'baseline.sql')]);
  sql(path.join(temp, 'baseline.sql'));
  sql(migration);
  // Migration must make the DB match the current schema exactly (no drift).
  const drift = execFileSync(process.execPath, [prisma, 'migrate', 'diff', '--from-url', url, '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(String(drift), /No difference|empty/i);
  run([require.resolve('jest/bin/jest'), '--config', 'test/support/jest.config.cjs', '--runInBand']);
  db = new PrismaClient({ datasourceUrl: url });
  const orders = await db.order.count();
  await db.$disconnect();
  sql(rollback);
  db = new PrismaClient({ datasourceUrl: url });
  const left = await db.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'support_%'`;
  assert.equal(left.length, 0, 'Rollback must remove only support_* tables');
  assert.equal(await db.order.count(), orders, 'Rollback must not touch orders');
  await db.$disconnect();
  sql(migration);
  console.log('PASS: baseline → migration (no drift) → integration tests → rollback (orders intact) → reapply.');
})().catch((error) => {
  console.error('FAIL support disposable validation:', error.message);
  process.exitCode = 1;
});
