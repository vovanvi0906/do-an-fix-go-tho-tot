import { Module } from '@nestjs/common';
import { BankPrivacyInterceptor } from '../bank-accounts/bank-privacy.interceptor';
import { BankAccountCrypto } from '../bank-accounts/bank-account.crypto';
import { AdminModule } from '../admin/admin.module';
import { OrdersModule } from '../orders/orders.module';
import {
  WorkerWalletController,
  AdminWalletController,
} from './worker-wallet.controller';
import { WorkerWalletService } from './worker-wallet.service';

@Module({
  imports: [OrdersModule, AdminModule],
  controllers: [WorkerWalletController, AdminWalletController],
  providers: [WorkerWalletService, BankAccountCrypto, BankPrivacyInterceptor],
})
export class WorkerWalletModule {}
