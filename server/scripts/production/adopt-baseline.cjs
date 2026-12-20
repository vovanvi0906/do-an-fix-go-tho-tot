// Reviewed history adoption only. No business DML, db push, reset, or changes to legacy checksums.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { execFileSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');
const BASELINE = '20261220000000_verified_baseline';
const flags = process.argv.slice(2);
const rollback = flags.includes('--restore-legacy-history-reviewed');
if (!rollback && !flags.includes('--approve-history-archive')) throw Error('Explicit reviewed history adoption flag required');
const schemaIndex = flags.indexOf('--schema');
const schema = schemaIndex >= 0 && flags[schemaIndex + 1];
if (!schema || !fs.existsSync(schema)) throw Error('Existing prepared production schema path required');
const migrations = path.join(path.dirname(schema), 'migrations');
const legacy = JSON.parse(fs.readFileSync(path.join(migrations, 'legacy-checksums.json'), 'utf8'));
const expected = JSON.parse(fs.readFileSync(path.join(migrations, 'custom-objects.json'), 'utf8'));
const roundtripFile = path.join(migrations, 'custom-objects-roundtrip.json');
const roundtrip = fs.existsSync(roundtripFile) ? JSON.parse(fs.readFileSync(roundtripFile, 'utf8')) : null;
const query = fs.readFileSync(path.join(migrations, 'custom-objects.sql'), 'utf8');
const baselineHash = createHash('sha256').update(fs.readFileSync(path.join(migrations, BASELINE, 'migration.sql'))).digest('hex');
let control;
try { control = new URL(process.env.DATABASE_URL); } catch { throw Error('Valid DATABASE_URL required; value withheld'); }
control.searchParams.set('connection_limit', '1');
const db = new PrismaClient({ datasourceUrl: control.toString() });
const exists = async table => Boolean((await db.$queryRaw`SELECT to_regclass(${table})::text AS name`)[0].name);
const history = async archived => db.$queryRawUnsafe(`SELECT migration_name,checksum,finished_at,rolled_back_at FROM ${archived ? 'fixgo_migration_archive' : 'public'}._prisma_migrations ORDER BY migration_name`);
function verifyLegacy(rows) {
  if (rows.length !== Object.keys(legacy).length || rows.some(r => !r.finished_at || r.rolled_back_at || legacy[r.migration_name] !== r.checksum)) throw Error('Legacy history mismatch');
}
function verifyBaseline(rows) {
  const record = rows.find(r => r.migration_name === BASELINE);
  if (!record || record.checksum !== baselineHash || !record.finished_at || record.rolled_back_at) throw Error('Baseline history mismatch');
}
function cli(args) {
  // Child output is private: do not print error.message/command arguments containing DATABASE_URL.
  return execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], { env: process.env, stdio: 'pipe' });
}
async function main() {
  await db.$queryRaw`SELECT pg_advisory_lock(238560)::text AS locked`;
  const publicHistory = await exists('public._prisma_migrations');
  const archivedHistory = await exists('fixgo_migration_archive._prisma_migrations');
  const rows = publicHistory ? await history(false) : [];
  if (archivedHistory) verifyLegacy(await history(true));
  if (rollback) {
    if (!archivedHistory) { verifyLegacy(rows); return { state: 'legacy_history_already_restored' }; }
    if (rows.length) {
      verifyBaseline(rows);
      if (rows.length !== 1) throw Error('Refusing history rollback after forward migrations');
    }
    cli(['migrate', 'diff', '--from-url', process.env.DATABASE_URL, '--to-schema-datamodel', schema, '--exit-code']);
    await db.$transaction(async tx => {
      if (publicHistory) {
        await tx.$executeRawUnsafe('ALTER TABLE public._prisma_migrations RENAME CONSTRAINT _prisma_migrations_pkey TO baseline_attempt_history_pkey');
        await tx.$executeRawUnsafe('ALTER TABLE public._prisma_migrations RENAME TO baseline_attempt_history');
        await tx.$executeRawUnsafe('ALTER TABLE public.baseline_attempt_history SET SCHEMA fixgo_migration_archive');
      }
      await tx.$executeRawUnsafe('ALTER TABLE fixgo_migration_archive._prisma_migrations SET SCHEMA public');
    });
    verifyLegacy(await history(false));
    return { state: 'legacy_history_restored', records: rows.length, businessDataChanged: false };
  }
  if (rows.some(r => r.migration_name === BASELINE)) {
    verifyBaseline(rows);
    if (rows.some(r => !r.finished_at || r.rolled_back_at)) throw Error('Failed migration requires separate review');
    return { state: 'baseline_already_adopted', archivedRecords: archivedHistory ? Object.keys(legacy).length : 0 };
  }
  if (publicHistory) verifyLegacy(rows);
  if (publicHistory && archivedHistory) throw Error('Both legacy histories exist; manual review required');
  if (!publicHistory && !archivedHistory) throw Error('Empty databases must use migrate deploy instead of history adoption');
  cli(['migrate', 'diff', '--from-url', process.env.DATABASE_URL, '--to-schema-datamodel', schema, '--exit-code']);
  const actual = (await db.$queryRawUnsafe(query))[0].objects;
  if (!isDeepStrictEqual(actual, expected) && !isDeepStrictEqual(actual, roundtrip)) throw Error('Baseline custom objects, constraints, indexes or extensions mismatch');
  if (!archivedHistory) {
    await db.$transaction(async tx => {
      await tx.$executeRawUnsafe('CREATE SCHEMA IF NOT EXISTS fixgo_migration_archive');
      await tx.$executeRawUnsafe('ALTER TABLE public._prisma_migrations SET SCHEMA fixgo_migration_archive');
    });
  }
  if (process.env.FIXGO_BASELINE_QA_FAIL_AFTER_ARCHIVE === 'true') {
    if (process.env.NODE_ENV !== 'test' || !['localhost','127.0.0.1'].includes(control.hostname)) throw Error('QA failure injection forbidden here');
    throw Error('Synthetic QA interruption after committed history archive');
  }
  cli(['migrate', 'resolve', '--applied', BASELINE, '--schema', schema]);
  verifyBaseline(await history(false));
  verifyLegacy(await history(true));
  return { state: 'baseline_adopted', archivedRecords: Object.keys(legacy).length, businessDataChanged: false };
}
main().then(result => console.log(JSON.stringify(result))).catch(error => {
  console.error('Baseline history operation stopped; values withheld. Keep backup and rerun the reviewed operation only after checking state.');
  if (process.env.NODE_ENV === 'test' && ['127.0.0.1','localhost'].includes(control.hostname)) {
    const diagnostic = String(error.stderr || error.message || 'unknown').replace(/postgres(?:ql)?:\/\/[^\s/@:]+:[^\s/@]+@/g, 'postgresql://REDACTED@');
    console.error(diagnostic);
  }
  process.exitCode = 1;
}).finally(async () => {
  try { await db.$queryRaw`SELECT pg_advisory_unlock(238560) AS unlocked`; } catch {}
  await db.$disconnect();
});
