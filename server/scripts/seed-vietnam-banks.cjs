require('dotenv').config({ quiet: true });
const { PrismaClient } = require('@prisma/client');
const { seedVietnamBanks } = require('../src/modules/bank-accounts/seed-vietnam-banks');
const db = new PrismaClient();
seedVietnamBanks(db)
  .then(result => console.log(`Đã thêm ${result.count} ngân hàng còn thiếu. Giữ nguyên dữ liệu và cấu hình đã có.`))
  .catch(() => { console.error('Không nạp được danh mục ngân hàng. Kiểm tra cấu hình DB và bảng banks.'); process.exitCode = 1; })
  .finally(() => db.$disconnect());
