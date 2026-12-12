const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const root = path.resolve(__dirname, '..');
const target = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1'].includes(target.hostname)) throw Error('Admin inbox QA requires local PostgreSQL.');
const name = `fixgo_admin_inbox_qa_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
const admin = new PrismaClient();
(async () => {
  let created = false;
  const temp = mkdtempSync(path.join(tmpdir(), 'fixgo-admin-inbox-'));
  try {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`); created = true;
    target.pathname = '/' + name;
    const env = { ...process.env, DATABASE_URL: target.toString(), ADMIN_INBOX_DISPOSABLE_URL: target.toString() };
    const run = args => execFileSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
    const baseline = readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8')
      .replace(/\nmodel AdminNotification \{[\s\S]*?\n\}/g, '')
      .replace(/\nmodel AdminNotificationRead \{[\s\S]*?\n\}/g, '')
      .replace(/^\s+adminNotificationReads\s+AdminNotificationRead\[\]\s*\n/gm, '');
    const schema = path.join(temp, 'baseline.prisma'); writeFileSync(schema, baseline);
    run([require.resolve('prisma/build/index.js'), 'db', 'push', '--skip-generate', '--schema', schema]);
    run([require.resolve('prisma/build/index.js'), 'db', 'execute', '--schema', schema, '--file', 'prisma/migrations/20261210010000_admin_notifications/migration.sql']);
    run([require.resolve('jest/bin/jest'), '--config', 'test/admin-notifications/jest.config.cjs', '--runInBand']);
  } finally {
    if (created) await admin.$executeRawUnsafe(`DROP DATABASE "${name}" WITH (FORCE)`);
    await admin.$disconnect(); rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
