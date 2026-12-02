const { execFileSync } = require('node:child_process');
const { mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const root = path.resolve(__dirname, '..');
const source =
  process.env.WALLET_DISPOSABLE_DATABASE_URL || process.env.DATABASE_URL;
const url = new URL(source);
if (
  process.env.WALLET_DISPOSABLE_DATABASE_URL &&
  url.pathname !== '/fixgo_wallet_disposable'
)
  throw Error('Only fixgo_wallet_disposable is allowed.');
if (!['127.0.0.1', 'localhost'].includes(url.hostname))
  throw Error('Disposable test requires local PostgreSQL.');
url.pathname = '/fixgo_wallet_disposable';
const target = url.toString();
const env = {
  ...process.env,
  DATABASE_URL: target,
  WALLET_DISPOSABLE_DATABASE_URL: target,
};
const prisma = require.resolve('prisma/build/index.js');
const run = (args, opts = {}) =>
  execFileSync(process.execPath, args, {
    cwd: root,
    env,
    stdio: 'inherit',
    ...opts,
  });
const sql = (file) =>
  run([prisma, 'db', 'execute', '--url', target, '--file', file]);
try {
  const temp = mkdtempSync(path.join(tmpdir(), 'fixgo-wallet-test-'));
  writeFileSync(
    path.join(temp, 'reset.sql'),
    'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;',
  );
  sql(path.join(temp, 'reset.sql'));
  writeFileSync(
    path.join(temp, 'baseline.prisma'),
    execFileSync('git', ['show', 'HEAD:server/prisma/schema.prisma'], {
      cwd: root,
    }),
  );
  run([
    prisma,
    'migrate',
    'diff',
    '--from-empty',
    '--to-schema-datamodel',
    path.join(temp, 'baseline.prisma'),
    '--script',
    '--output',
    path.join(temp, 'baseline.sql'),
  ]);
  sql(path.join(temp, 'baseline.sql'));
  sql(
    path.join(
      root,
      'prisma/migrations/20261202000000_worker_operating_wallet/migration.sql',
    ),
  );
  sql(path.join(root, 'prisma/migrations/20261202010000_wallet_minimum_policy/migration.sql'));
  run([
    prisma,
    'migrate',
    'diff',
    '--from-url',
    target,
    '--to-schema-datamodel',
    'prisma/schema.prisma',
    '--exit-code',
  ]);
  run([
    require.resolve('jest/bin/jest'),
    '--config',
    'test/worker-wallet/jest.config.cjs',
    '--runInBand',
  ]);
  console.log(
    'PASS: previous committed schema → additive wallet migration → schema parity → real PostgreSQL wallet scenarios.',
  );
} catch (_) {
  console.error(
    'Wallet disposable verification failed; see the preceding test output.',
  );
  process.exitCode = 1;
}
