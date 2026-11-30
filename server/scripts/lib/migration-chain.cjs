// Ordered migration chain on top of a git baseline schema. The early migrations (init…) cannot
// rebuild the schema (the project used `db push`), so the baseline is the schema committed right
// after the last pre-existing migration, and every later migration is applied in timestamp order.
const { readdirSync } = require('node:fs');
const path = require('node:path');

const BASELINE = Object.freeze({ ref: '941982c', lastMigration: '20261115000000_face_self_enrollment' });

function postBaselineMigrations(root) {
  const dir = path.join(root, 'prisma/migrations');
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{14}_/.test(d.name) && d.name > BASELINE.lastMigration)
    .map((d) => d.name)
    .sort()
    .map((name) => ({ name, file: path.join(dir, name, 'migration.sql') }));
}

module.exports = { BASELINE, postBaselineMigrations };
