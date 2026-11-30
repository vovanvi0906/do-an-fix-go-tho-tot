// Support Ticket migration + integration test on an explicit disposable DB only.
// Usage: SUPPORT_DISPOSABLE_DATABASE_URL=postgresql://.../fixgo_support_disposable npm run test:support:disposable
const { execFileSync } = require('node:child_process');
const { mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { assertSupportDisposable } = require('../test/support/disposable.cjs');
const { BASELINE, postBaselineMigrations } = require('./lib/migration-chain.cjs');

const root = path.resolve(__dirname, '..');
const url = assertSupportDisposable(process.env.SUPPORT_DISPOSABLE_DATABASE_URL);
const env = { ...process.env, DATABASE_URL: url, SUPPORT_DISPOSABLE_DATABASE_URL: url };
const prisma = require.resolve('prisma/build/index.js');
const run = (args, opts = {}) => execFileSync(process.execPath, args, { cwd: root, env, stdio: 'inherit', ...opts });
const sql = (file) => run([prisma, 'db', 'execute', '--url', url, '--file', file]);
const migration = path.join(root, 'prisma/migrations/20261130000000_support_tickets/migration.sql');
const rollback = path.join(root, 'prisma/rollback/support_tickets.sql');

(async () => {
  const temp = mkdtempSync(path.join(tmpdir(), 'fixgo-support-'));
  let db = new PrismaClient({ datasourceUrl: url });
  assert.equal((await db.$queryRaw`SELECT current_database() AS name`)[0].name, 'fixgo_support_disposable');
  await db.$disconnect();
  writeFileSync(path.join(temp, 'reset.sql'), 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  sql(path.join(temp, 'reset.sql'));
  writeFileSync(path.join(temp, 'baseline.prisma'), execFileSync('git', ['show', `${BASELINE.ref}:server/prisma/schema.prisma`], { cwd: root }));
  run([prisma, 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', path.join(temp, 'baseline.prisma'), '--script', '--output', path.join(temp, 'baseline.sql')]);
  sql(path.join(temp, 'baseline.sql'));
  // Apply EVERY post-baseline migration in order (support, bank accounts, worker services, …):
  // the chain must rebuild schema.prisma exactly from a clean baseline. Drift is never ignored.
  const chain = postBaselineMigrations(root);
  assert.ok(chain.some((m) => m.file === migration), 'support migration must be part of the chain');
  chain.forEach((m) => { sql(m.file); console.log(`✓ applied ${m.name}`); });
  const noDrift = () => run([prisma, 'migrate', 'diff', '--from-url', url, '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code'], { stdio: ['ignore', 'pipe', 'inherit'] });
  noDrift();
  console.log('✓ migration chain == schema.prisma (no drift)');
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
  noDrift(); // reapplying support after its rollback must converge to the same schema
  console.log('PASS: baseline → full migration chain (no drift) → integration tests → support rollback (orders intact) → reapply (no drift).');
})().catch((error) => {
  console.error('FAIL support disposable validation:', error.message);
  process.exitCode = 1;
});
