import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { VouchersController, AdminVouchersController } from './vouchers.controller';
import { VouchersService } from './vouchers.service';
@Module({ imports: [PrismaModule], controllers: [VouchersController, AdminVouchersController], providers: [VouchersService] })
export class VouchersModule {}
