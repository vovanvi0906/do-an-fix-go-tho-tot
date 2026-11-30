const catalog = require('./vietnam-banks.catalog');

// Insert missing reference data only. Never overwrite IDs, admin labels/rules or disabled banks.
async function seedVietnamBanks(db) {
  return db.bank.createMany({
    data: catalog.banks.map(({ code, name }) => ({
      code,
      name,
      isActive: true,
      accountLengths: [],
    })),
    skipDuplicates: true,
  });
}
const metadata = new Map(catalog.banks.map((bank) => [bank.code, bank]));
function bankDisplayMetadata(bank) {
  const entry = metadata.get(bank.code);
  return {
    ...bank,
    shortName: entry?.shortName || bank.name,
    aliases: entry?.aliases || [],
  };
}
module.exports = { seedVietnamBanks, bankDisplayMetadata };
