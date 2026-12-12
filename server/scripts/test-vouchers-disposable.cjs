const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const root = path.resolve(__dirname, '..');
const base = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('Voucher QA requires local PostgreSQL.');
const name = `fixgo_voucher_qa_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
const admin = new PrismaClient();
(async () => {
  let created = false;
  try {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`); created = true;
    base.pathname = '/' + name;
    const env = { ...process.env, DATABASE_URL: base.toString(), VOUCHER_DISPOSABLE_DATABASE_URL: base.toString() };
    const run = args => execFileSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
    run([require.resolve('prisma/build/index.js'), 'db', 'push', '--skip-generate']);
    run([require.resolve('jest/bin/jest'), '--config', 'test/vouchers/jest.config.cjs', '--runInBand']);
  } finally {
    if (created) await admin.$executeRawUnsafe(`DROP DATABASE "${name}" WITH (FORCE)`);
    await admin.$disconnect();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
