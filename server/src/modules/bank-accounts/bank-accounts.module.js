import { BankCatalogBootstrap } from './bank-catalog-bootstrap.service';
import { OrdersModule } from '../orders/orders.module';
import { CloudinarySupportStorage } from '../support/services/support-attachment.storage';
import {
  BankAccountEvidenceService,
  BANK_EVIDENCE_STORAGE,
} from './bank-account-evidence.service';
import { BankAccountNotifier } from './bank-account.notifier';
import { BankEarningsService } from './bank-earnings.service';
import { BankPrivacyInterceptor } from './bank-privacy.interceptor';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module';
import { AuthModule } from '../auth/auth.module';
import {
  WorkerBankAccountController,
  BanksController,
  AdminBankAccountsController,
  WorkerEarningsController,
} from './bank-accounts.controller';
import { BankAccountsService } from './bank-accounts.service';
import { BankAccountOtpService } from './bank-account-otp.service';
import { BankAccountCrypto } from './bank-account.crypto';
@Module({
  imports: [PrismaModule, AuthModule, OrdersModule],
  controllers: [
    WorkerEarningsController,
    WorkerBankAccountController,
    BanksController,
    AdminBankAccountsController,
  ],
  providers: [
    BankCatalogBootstrap,
    BankPrivacyInterceptor,
    BankAccountEvidenceService,
    BankEarningsService,
    BankAccountNotifier,
    { provide: BANK_EVIDENCE_STORAGE, useClass: CloudinarySupportStorage },
    BankAccountsService,
    BankAccountCrypto,
    BankAccountOtpService,
  ],
})
export class BankAccountsModule {}
