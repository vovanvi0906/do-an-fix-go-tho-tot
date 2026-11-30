// Idempotent repair for databases synced with `prisma db push` (which adds approvalStatus with
// default PENDING but never runs the migration backfill). Same rule as the migration backfill:
// legacy rows = PENDING, owned by an APPROVED profile, and with NO audit row at all (every request
// made through the new flow writes a REQUESTED/RESUBMITTED audit, so those are never touched).
// Dry-run by default. Usage: BACKFILL_DATABASE_URL=postgresql://... node scripts/repair-worker-service-backfill.cjs [--apply]
const { PrismaClient } = require('@prisma/client');

const url = process.env.BACKFILL_DATABASE_URL;
if (!url) throw new Error('BACKFILL_DATABASE_URL must be explicit (no DATABASE_URL fallback).');
const apply = process.argv.includes('--apply');
const LEGACY = `
  FROM "worker_services" ws JOIN "worker_profiles" wp ON wp."id" = ws."workerId"
  WHERE ws."approvalStatus" = 'PENDING' AND wp."approvalStatus" = 'APPROVED' AND ws."reviewedAt" IS NULL
    AND NOT EXISTS (SELECT 1 FROM "worker_service_audits" a WHERE a."workerServiceId" = ws."id")`;

(async () => {
  const db = new PrismaClient({ datasourceUrl: url });
  try {
    const [{ count }] = await db.$queryRawUnsafe(`SELECT count(*)::int AS count ${LEGACY}`);
    console.log(`${count} legacy worker_services row(s) of APPROVED profiles are still PENDING.`);
    if (!apply || !count) return console.log(apply ? 'Nothing to repair.' : 'Dry-run only. Re-run with --apply to repair.');
    const updated = await db.$executeRawUnsafe(
      `UPDATE "worker_services" SET "approvalStatus" = 'APPROVED', "requestedAt" = "createdAt"
       WHERE "id" IN (SELECT ws."id" ${LEGACY})`,
    );
    console.log(`Repaired ${updated} row(s). reviewedAt/reviewedById left NULL (no recorded review).`);
  } finally {
    await db.$disconnect();
  }
})().catch((error) => { console.error('FAIL repair:', error.message); process.exitCode = 1; });
