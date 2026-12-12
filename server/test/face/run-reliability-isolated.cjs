// Current-schema Face integration, ONLY in an owned ephemeral PostgreSQL container.
// Never reads .env, never accepts DATABASE_URL or an external test URL.
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { randomUUID } = require('node:crypto');
const root = resolve(__dirname, '../..');
const container = `fixgo-face-reliability-${randomUUID()}`;
let owned = false;
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', ...options });
  if (result.status !== 0) throw new Error(`${command} failed: ${((result.stdout || '') + (result.stderr || '')).slice(-12000)}`);
  return result.stdout;
}
function sql(input) {
  return run('docker', ['exec', '-i', container, 'psql', '-U', 'face_test', '-d', 'fixgo_face_test', '-v', 'ON_ERROR_STOP=1'], { input });
}
try {
  run('docker', ['run', '-d', '--rm', '--name', container, '-e', 'POSTGRES_DB=fixgo_face_test', '-e', 'POSTGRES_USER=face_test', '-e', 'POSTGRES_PASSWORD=synthetic-face-only', '-p', '127.0.0.1::5432', 'postgis/postgis:16-3.4']);
  owned = true;
  const port = run('docker', ['port', container, '5432']).trim().split(':').pop();
  if (!/^\d+$/.test(port)) throw new Error('OWNED_CONTAINER_PORT_REQUIRED');
  const url = `postgresql://face_test:synthetic-face-only@127.0.0.1:${port}/fixgo_face_test?schema=public`;
  const env = { ...process.env, DATABASE_URL: url, FACE_TEST_DATABASE_URL: url, FACE_CORE_ENABLED: 'false' };
  let ready = false;
  for (let i = 0; i < 60; i++) {
    // The image uses a temporary socket-only server while installing PostGIS.
    // Wait for TCP so DDL cannot race its initdb extension installation.
    if (spawnSync('docker', ['exec', container, 'pg_isready', '-h', '127.0.0.1', '-U', 'face_test', '-d', 'fixgo_face_test']).status === 0) { ready = true; break; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
  if (!ready) throw new Error('DISPOSABLE_POSTGRES_NOT_READY');
  let schema = run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', 'prisma/schema.prisma', '--script'], { env });
  schema = schema.replace(/CREATE TABLE "spatial_ref_sys" \([\s\S]*?\);/g, '');
  sql(schema);
  // Use unchanged migration SQL for custom invariants Prisma cannot express.
  // Current schema already has composite FKs, nullable review IDs and all app tables.
  const v2 = readFileSync(join(root, 'prisma/migrations/20261113190000_face_core_v2/migration.sql'), 'utf8');
  const hard = readFileSync(join(root, 'prisma/migrations/20261113200000_face_binding_hardening/migration.sql'), 'utf8');
  const markerA = '-- Face Core invariants not expressible by Prisma.';
  const markerB = '-- MATCH SIMPLE would otherwise skip nullable template bindings';
  if (!v2.includes(markerA) || !hard.includes(markerB)) throw new Error('CUSTOM_INVARIANT_MARKER_MISSING');
  sql('BEGIN;\n' + v2.slice(v2.indexOf(markerA)) + '\n' + hard.slice(hard.indexOf(markerB)));
  sql(readFileSync(join(root, 'prisma/migrations/20261115000000_face_self_enrollment/migration.sql'), 'utf8'));
  sql(readFileSync(join(root, 'prisma/migrations/20261206000000_supervised_face_enrollment/migration.sql'), 'utf8'));
  sql('DROP TABLE biometric_enrollment_evidence;'); // Recreate through the actual additive migration.
  sql(readFileSync(join(root, 'prisma/migrations/20261209000000_remote_face_review/migration.sql'), 'utf8'));
  sql('DROP TABLE worker_notifications; ALTER TABLE worker_profiles DROP COLUMN "approvalRejectionReason";');
  sql(`INSERT INTO users(id,role,status,"updatedAt") VALUES('inbox-backfill-user','WORKER','ACTIVE',now());
    INSERT INTO worker_profiles(id,"userId","approvalStatus","updatedAt") VALUES('inbox-backfill-worker','inbox-backfill-user','APPROVED',now());`);
  sql(readFileSync(join(root, 'prisma/migrations/20261209010000_worker_notifications/migration.sql'), 'utf8'));
  sql(readFileSync(join(root, 'prisma/migrations/20261209020000_worker_payment_notifications/migration.sql'), 'utf8'));
  if (!sql(`SELECT type FROM worker_notifications WHERE "workerId"='inbox-backfill-worker';`).includes('PROFILE_STATUS_SYNC')) throw new Error('INBOX_BACKFILL_MISSING');
  run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'diff', '--from-url', url, '--to-schema-datamodel', 'prisma/schema.prisma', '--script', '--exit-code'], { env });
  const triggers = sql("SELECT tgname FROM pg_trigger WHERE NOT tgisinternal AND tgname LIKE 'biometric_%';");
  for (const name of ['biometric_template_immutable', 'biometric_review_authority', 'biometric_template_authority', 'biometric_session_immutable', 'biometric_proof_guard', 'biometric_state_monotonic', 'biometric_session_authority', 'biometric_supervised_proof']) {
    if (!triggers.includes(name)) throw new Error('MISSING_DB_GUARD:' + name);
  }
  console.log('Owned disposable DB: current Prisma schema + unchanged Face constraints/triggers verified. No migration-history or project-DB claim.');
  run(process.execPath, ['node_modules/jest/bin/jest.js', '--config', 'test/face/jest.supervised.config.cjs', '--runInBand', '--no-cache'], { env, stdio: 'inherit' });
} finally {
  if (owned) run('docker', ['rm', '-f', container]);
}
