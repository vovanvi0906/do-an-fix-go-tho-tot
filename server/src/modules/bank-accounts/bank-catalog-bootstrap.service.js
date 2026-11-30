import { Injectable, Dependencies, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { seedVietnamBanks } from './seed-vietnam-banks';

@Injectable()
@Dependencies(PrismaService)
export class BankCatalogBootstrap {
  constructor(db) {
    this.db = db;
    this.logger = new Logger(BankCatalogBootstrap.name);
  }
  async onModuleInit() {
    try {
      const result = await seedVietnamBanks(this.db);
      if (result.count)
        this.logger.log(`Đã bổ sung ${result.count} ngân hàng vào danh mục.`);
    } catch {
      this.logger.warn(
        'Chưa nạp được danh mục ngân hàng. Kiểm tra kết nối DB/migration hoặc chạy npm run banks:seed.',
      );
    }
  }
}
