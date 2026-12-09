/* global __dirname, console, process */
/** Read only catalog export; never writes to the business database. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({
  path: path.resolve(__dirname, '../.env'),
  quiet: true,
});
async function readCatalog(prisma) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    const categories = await tx.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
    const targets = await tx.serviceTarget.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: { id: 'asc' },
    });
    const services = await tx.service.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: { id: 'asc' },
    });
    const readOnly = await tx.$queryRawUnsafe('SHOW transaction_read_only');
    return { categories, targets, services, readOnly };
  });
}
async function snapshot(output) {
  const prisma = new PrismaClient();
  try {
    const data = await readCatalog(prisma);
    const payload = JSON.parse(JSON.stringify(data));
    const sha256 = crypto
      .createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex');
    const result = {
      schema: 'fixgo.detector.catalog.v1',
      version: sha256,
      capturedAt: new Date().toISOString(),
      payload,
    };
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(result, null, 2), { flag: 'wx' });
    console.log(
      JSON.stringify({
        version: sha256,
        categories: payload.categories.length,
        targets: payload.targets.length,
        services: payload.services.length,
        readOnly: payload.readOnly,
      }),
    );
  } finally {
    await prisma.$disconnect();
  }
}
if (require.main === module)
  snapshot(process.argv[2] || 'catalog-snapshot.json').catch((e) => {
    console.error(
      JSON.stringify({ code: e.code || 'CATALOG_SNAPSHOT_FAILED' }),
    );
    process.exitCode = 1;
  });
module.exports = { snapshot };
