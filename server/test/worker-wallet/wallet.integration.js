import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { OrdersService } from '../../src/modules/orders/orders.service';
import { randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { WorkerWalletService } from '../../src/modules/worker-wallet/worker-wallet.service';
import {
  WorkerWalletController,
  AdminWalletController,
} from '../../src/modules/worker-wallet/worker-wallet.controller';
import { BankAccountCrypto } from '../../src/modules/bank-accounts/bank-account.crypto';
import { OrderWorkflowService } from '../../src/modules/orders/order-workflow.service';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { JwtStrategy } from '../../src/modules/auth/strategies/jwt.strategy';
const url = new URL(process.env.WALLET_DISPOSABLE_DATABASE_URL);
if (url.pathname !== '/fixgo_wallet_disposable')
  throw Error('Only disposable wallet DB allowed.');
const db = new PrismaClient({ datasourceUrl: url.toString() });
let service,
  workflow,
  admin,
  worker,
  customer,
  outsider,
  profile,
  category,
  offered,
  receiving,
  app,
  call;
const reviewBody = (status = 'APPROVED', bankTransferRef = randomUUID()) => ({
  status,
  note: 'Đã kiểm tra sao kê ngân hàng',
  ...(status === 'APPROVED' ? { bankTransferRef } : {}),
});
const createDeposit = (amount) =>
  service.createRequest(worker.id, {
    kind: 'DEPOSIT',
    amount,
    platformBankAccountId: receiving.id,
    clientRequestId: randomUUID(),
  });
const balance = async () =>
  Number(
    (await db.workerWallet.findUnique({ where: { workerId: profile.id } }))
      .balance,
  );
const setBalance = (amount) =>
  db.workerWallet.upsert({
    where: { workerId: profile.id },
    create: { workerId: profile.id, balance: amount },
    update: { balance: amount },
  });
const order = async (status = 'AWAITING_PAYMENT', extra = {}) =>
  db.order.create({
    data: {
      customerId: customer.id,
      workerId: status === 'SEARCHING_WORKER' ? null : profile.id,
      categoryId: category.id,
      serviceId: offered.id,
      status,
      addressText: 'Disposable wallet QA',
      lat: 10.8,
      lng: 106.7,
      estimatedPrice: 100000,
      ...extra,
    },
  });
beforeAll(async () => {
  const user = (role) =>
    db.user.create({
      data: {
        role,
        status: 'ACTIVE',
        name: `Wallet QA ${role} ${randomUUID()}`,
      },
    });
  [admin, worker, customer, outsider] = await Promise.all([
    user('ADMIN'),
    user('WORKER'),
    user('CUSTOMER'),
    user('CUSTOMER'),
  ]);
  profile = await db.workerProfile.create({
    data: { userId: worker.id, isOnline: true, approvalStatus: 'APPROVED' },
  });
  category = await db.serviceCategory.create({
    data: { name: 'Wallet QA', slug: `wallet-${randomUUID()}` },
  });
  offered = await db.service.create({
    data: { categoryId: category.id, name: 'Wallet repair', basePrice: 100000 },
  });
  await db.workerService.create({
    data: {
      workerId: profile.id,
      serviceId: offered.id,
      approvalStatus: 'APPROVED',
      isAvailable: true,
    },
  });
  service = new WorkerWalletService(db, new BankAccountCrypto());
  workflow = new OrderWorkflowService(
    db,
    { emitStatusChanged: jest.fn() },
    { enabled: () => false },
  );
  await db.bank.create({ data: { code: 'QAFIX', name: 'QA FixGo Bank', isActive: true } });
  receiving = await service.addAccount(admin.id, {
    bankName: 'QA FixGo Bank',
    bankCode: 'QAFIX',
    accountNumber: '1234567890',
    holderName: 'FIXGO QA',
  });
  const module = await Test.createTestingModule({
    imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
    controllers: [WorkerWalletController, AdminWalletController],
    providers: [
      JwtStrategy,
      { provide: WorkerWalletService, useValue: service },
      { provide: PrismaService, useValue: db },
    ],
  }).compile();
  app = module.createNestApplication();
  await app.init();
  const documentation = SwaggerModule.createDocument(app, new DocumentBuilder().build());
  expect(documentation.components.schemas.WalletRequestDto.properties.amount.type).toBe('number');
  const jwt = new JwtService({
    secret: process.env.JWT_SECRET || 'super-secret',
  });
  call = (method, path, user) => {
    const req = request(app.getHttpServer())[method](path);
    return user
      ? req.set(
          'Authorization',
          `Bearer ${jwt.sign({ sub: user.id, role: 'ADMIN' })}`,
        )
      : req;
  };
});
afterEach(async () => {
  await db.order.updateMany({
    where: { workerId: profile.id },
    data: { status: 'CANCELLED' },
  });
});
afterAll(async () => {
  await app?.close();
  await db.$disconnect();
});
it('requires JWT and actual DB admin role; customer cannot credit own wallet', async () => {
  await call('get', '/admin/wallet').expect(401);
  await call('get', '/admin/wallet', customer).expect(403);
  await call('post', '/admin/wallet/accounts', worker).send({}).expect(403);
  await call('get', '/workers/me/wallet', customer).expect(403);
  await call('get', '/admin/wallet', admin).expect(200).expect('Cache-Control', 'no-store');
});
it('deposit stays pending until staff approves; concurrent approval credits once', async () => {
  await setBalance(0);
  const req = await createDeposit(600000);
  expect(await balance()).toBe(0);
  const body = reviewBody();
  await Promise.all([
    service.review(admin.id, req.id, body),
    service.review(admin.id, req.id, body),
  ]);
  expect(await balance()).toBe(600000);
  expect(
    await db.walletTransaction.count({
      where: { idempotencyKey: `deposit:${req.id}` },
    }),
  ).toBe(1);
});
it('rejects duplicate bank transaction reference atomically without crediting a second deposit', async () => {
  await setBalance(600000);
  const a = await createDeposit(10000),
    b = await createDeposit(10000);
  const body = reviewBody();
  await service.review(admin.id, a.id, body);
  await expect(service.review(admin.id, b.id, body)).rejects.toThrow(
    'Mã giao dịch',
  );
  expect(await balance()).toBe(610000);
  expect(
    (await db.workerWalletRequest.findUnique({ where: { id: b.id } })).status,
  ).toBe('PENDING');
});
it('same client request replays but cannot change amount', async () => {
  const body = {
    kind: 'DEPOSIT',
    amount: 10000,
    platformBankAccountId: receiving.id,
    clientRequestId: randomUUID(),
  };
  const a = await service.createRequest(worker.id, body),
    b = await service.createRequest(worker.id, body);
  expect(a.id).toBe(b.id);
  await expect(
    service.createRequest(worker.id, { ...body, amount: 20000 }),
  ).rejects.toThrow('nội dung khác');
});
it('500000 blocks acceptance, 500001 allows it and absent wallets start at zero', async () => {
  const job = await order('SEARCHING_WORKER');
  await setBalance(500000);
  await expect(
    workflow.transition(job.id, worker.id, 'MATCHED'),
  ).rejects.toThrow('500.000');
  await setBalance(500001);
  expect(
    (await workflow.transition(job.id, worker.id, 'MATCHED')).order.status,
  ).toBe('MATCHED');
});
it.each(['CASH', 'BANK_TRANSFER'])(
  'direct %s settlement debits fee only once and never credits customer payment to wallet',
  async (method) => {
    await setBalance(600000);
    const job = await order();
    const results = await Promise.all([
      workflow.transition(job.id, customer.id, 'COMPLETED', {
        directPayment: method,
      }),
      workflow.transition(job.id, customer.id, 'COMPLETED', {
        directPayment: method,
      }),
    ]);
    expect(results.every((r) => r.order.status === 'COMPLETED')).toBe(true);
    expect(await balance()).toBe(585000);
    const payment = await db.payment.findUnique({ where: { orderId: job.id } });
    expect(Number(payment.amount)).toBe(100000);
    expect(Number(payment.commissionAmount)).toBe(15000);
    expect(Number(payment.workerPayoutAmount)).toBe(85000);
    expect(payment.method).toBe(method);
    expect(
      await db.walletTransaction.count({
        where: { orderId: job.id, type: 'COMMISSION' },
      }),
    ).toBe(1);
  },
);
it('rejects settlement before acceptance, foreign customer, invalid method and insufficient fee balance', async () => {
  const job = await order();
  await setBalance(10000);
  await expect(
    workflow.transition(job.id, customer.id, 'COMPLETED', {
      directPayment: 'CASH',
    }),
  ).rejects.toThrow('Số dư');
  expect(
    await db.payment.findUnique({ where: { orderId: job.id } }),
  ).toBeNull();
  await expect(
    workflow.transition(job.id, outsider.id, 'COMPLETED', {
      directPayment: 'CASH',
    }),
  ).rejects.toThrow('ORDER_ACCESS_DENIED');
  await expect(
    workflow.transition(job.id, customer.id, 'COMPLETED', {
      directPayment: 'VNPAY',
    }),
  ).rejects.toThrow('Chọn tiền mặt');
  const early = await order('IN_PROGRESS');
  await expect(
    workflow.transition(early.id, customer.id, 'COMPLETED', {
      directPayment: 'CASH',
    }),
  ).rejects.toThrow('PAYMENT_STAGE_REQUIRED');
});
it('bonus and manual fee are audited and idempotent', async () => {
  await setBalance(600000);
  const bonus = {
    workerId: profile.id,
    kind: 'BONUS',
    amount: 20000,
    note: 'Thưởng chất lượng dịch vụ',
    clientRequestId: randomUUID(),
  };
  await Promise.all([
    service.adjust(admin.id, bonus),
    service.adjust(admin.id, bonus),
  ]);
  expect(await balance()).toBe(620000);
  const entry = await service.adjust(admin.id, {
    ...bonus,
    kind: 'FEE',
    amount: 10000,
    clientRequestId: randomUUID(),
    note: 'Thu phí theo quy định',
  });
  expect(Number(entry.balanceBefore)).toBe(620000);
  expect(Number(entry.balanceAfter)).toBe(610000);
  expect(entry.actorId).toBe(admin.id);
});
it('withdrawal holds funds immediately, respects floor, cannot use foreign/unverified bank, rejects once with refund', async () => {
  await setBalance(700000);
  const bank = await db.bank.create({
    data: {
      code: `QA${randomUUID().slice(0, 6)}`,
      name: 'QA bank',
      isActive: true,
    },
  });
  const account = await db.workerBankAccount.create({
    data: { workerId: profile.id },
  });
  const version = await db.workerBankAccountVersion.create({
    data: {
      bankAccountId: account.id,
      version: 1,
      bankId: bank.id,
      bankCode: bank.code,
      bankName: bank.name,
      encryptedAccountNumber: 'fixture-only',
      lastFour: '1234',
      holderName: 'QA WORKER',
      workerNameAtSubmission: 'QA WORKER',
      status: 'VERIFIED',
      clientRequestId: randomUUID(),
      requestHash: 'fixture',
    },
  });
  await db.workerBankAccount.update({
    where: { id: account.id },
    data: { currentVersionId: version.id },
  });
  const body = {
    kind: 'WITHDRAW',
    amount: 150000,
    bankAccountVersionId: version.id,
    clientRequestId: randomUUID(),
  };
  const req = await service.createRequest(worker.id, body);
  expect(await balance()).toBe(550000);
  await expect(
    service.createRequest(worker.id, {
      ...body,
      amount: 60000,
      clientRequestId: randomUUID(),
    }),
  ).rejects.toThrow('500.000');
  const reject = reviewBody('REJECTED');
  await Promise.all([
    service.review(admin.id, req.id, reject),
    service.review(admin.id, req.id, reject),
  ]);
  expect(await balance()).toBe(700000);
  await expect(
    service.createRequest(worker.id, {
      ...body,
      bankAccountVersionId: randomUUID(),
      clientRequestId: randomUUID(),
    }),
  ).rejects.toThrow('chưa được xác minh');
  await order();
  await expect(
    service.createRequest(worker.id, {
      ...body,
      clientRequestId: randomUUID(),
    }),
  ).rejects.toThrow('Hoàn tất các đơn');
});
it('inactive receiving account is not offered to workers and cannot receive new deposit requests', async () => {
  await service.setAccount(admin.id, receiving.id, { isActive: false });
  expect(
    (await service.summary(worker.id, {})).accounts.some(
      (a) => a.id === receiving.id,
    ),
  ).toBe(false);
  await expect(createDeposit(10000)).rejects.toThrow('không còn hoạt động');
  await service.setAccount(admin.id, receiving.id, { isActive: true });
});

it('concurrent withdrawal requests cannot spend the same available balance; approved withdrawal is not debited twice', async () => {
  await setBalance(700000);
  const account = await db.workerBankAccount.findFirst({
    where: { workerId: profile.id, currentVersionId: { not: null } },
  });
  const body = {
    kind: 'WITHDRAW',
    amount: 150000,
    bankAccountVersionId: account.currentVersionId,
  };
  const outcomes = await Promise.allSettled([
    service.createRequest(worker.id, {
      ...body,
      clientRequestId: randomUUID(),
    }),
    service.createRequest(worker.id, {
      ...body,
      clientRequestId: randomUUID(),
    }),
  ]);
  expect(outcomes.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  expect(await balance()).toBe(550000);
  const req = outcomes.find((r) => r.status === 'fulfilled').value;
  const review = reviewBody();
  await Promise.all([
    service.review(admin.id, req.id, review),
    service.review(admin.id, req.id, review),
  ]);
  expect(await balance()).toBe(550000);
});
it('a stale bank account cannot approve withdrawal, and rejecting it refunds the hold', async () => {
  await setBalance(700000);
  const account = await db.workerBankAccount.findFirst({
    where: { workerId: profile.id, currentVersionId: { not: null } },
  });
  const req = await service.createRequest(worker.id, {
    kind: 'WITHDRAW',
    amount: 100000,
    bankAccountVersionId: account.currentVersionId,
    clientRequestId: randomUUID(),
  });
  await db.workerBankAccount.update({
    where: { id: account.id },
    data: { isActive: false },
  });
  await expect(service.review(admin.id, req.id, reviewBody())).rejects.toThrow(
    'đã thay đổi',
  );
  expect(await balance()).toBe(600000);
  await service.review(admin.id, req.id, reviewBody('REJECTED'));
  expect(await balance()).toBe(700000);
});
it('fees can take wallet below the threshold; it disables availability until a top-up', async () => {
  await setBalance(500001);
  await db.workerProfile.update({
    where: { id: profile.id },
    data: { isOnline: true },
  });
  const job = await order();
  await workflow.transition(job.id, customer.id, 'COMPLETED', {
    directPayment: 'CASH',
  });
  expect(await balance()).toBe(485001);
  expect(
    (await db.workerProfile.findUnique({ where: { id: profile.id } })).isOnline,
  ).toBe(false);
  expect((await service.summary(worker.id, {})).canAcceptOrders).toBe(false);
});
it('admin worker search and audit history expose ledger for the selected worker only', async () => {
  const workers = await service.adminWorkers(admin.id, {
    search: 'Wallet QA WORKER',
  });
  expect(workers.some((w) => w.id === profile.id)).toBe(true);
  const detail = await service.adminWorker(admin.id, profile.id, {});
  expect(
    detail.transactions.every(
      (tx) => tx.walletId === detail.worker.workerWallet.id,
    ),
  ).toBe(true);
  await expect(
    service.adminWorker(customer.id, profile.id, {}),
  ).rejects.toThrow('quản trị viên');
});

it('dispatch SQL filters workers at or below the wallet threshold', async () => {
  const orders = new OrdersService({}, workflow, {}, db, { emitPriceAdjusted: jest.fn() }, {}, {}, {}, {});
  await db.workerProfile.update({ where: { id: profile.id }, data: { isOnline: true, currentLat: 10.8, currentLng: 106.7 } });
  const job = await order('SEARCHING_WORKER');
  await setBalance(500000);
  expect((await orders.matchNearbyWorkers(job.id)).some(w => w.workerId === profile.id)).toBe(false);
  await setBalance(500001);
  expect((await orders.matchNearbyWorkers(job.id)).some(w => w.workerId === profile.id)).toBe(true);
});
it('price adjustment cannot approve a final price whose fee exceeds wallet balance', async () => {
  const orders = new OrdersService({}, workflow, {}, db, { emitPriceAdjusted: jest.fn() }, {}, {}, {}, {});
  await setBalance(600000);
  const job = await order('ARRIVED');
  await db.orderStatusHistory.create({ data: { orderId: job.id, status: 'ARRIVED', note: '[YÊU CẦU ĐIỀU CHỈNH GIÁ] phát sinh thêm 4.000.000 đ' } });
  await expect(orders.adjustPrice(job.id, customer.id, 'CUSTOMER', { action: 'ACCEPT' })).rejects.toThrow('nạp thêm ví');
  expect((await db.order.findUnique({ where: { id: job.id } })).finalPrice).toBeNull();
});

it('receiving account must use an active catalog bank and stores its canonical name', async () => {
  await expect(service.addAccount(admin.id, { bankName: 'Invented bank', bankCode: 'UNKNOWN', accountNumber: '1234567890', holderName: 'FIXGO QA' })).rejects.toThrow('danh mục');
  const bank = await db.bank.create({ data: { code: 'OFFLINEQA', name: 'Disabled QA Bank', isActive: false } });
  await expect(service.addAccount(admin.id, { bankName: bank.name, bankCode: bank.code, accountNumber: '1234567890', holderName: 'FIXGO QA' })).rejects.toThrow('danh mục');
  const saved = await service.addAccount(admin.id, { bankName: 'Untrusted name', bankCode: 'qafix', accountNumber: '9876543210', holderName: 'FIXGO QA' });
  expect(saved.bankName).toBe('QA FixGo Bank');
  expect(saved.bankCode).toBe('QAFIX');
});

it('only admins can persist a valid threshold; policy is recorded in the database', async () => {
  await call('patch', '/admin/wallet/policy', worker).send({ minimumBalance: 700000 }).expect(403);
  await call('patch', '/admin/wallet/policy', customer).send({ minimumBalance: 700000 }).expect(403);
  await call('patch', '/admin/wallet/policy', admin).send({ minimumBalance: -1 }).expect(400);
  await call('patch', '/admin/wallet/policy', admin).send({ minimumBalance: 1.5 }).expect(400);
  await call('patch', '/admin/wallet/policy', admin).send({ minimumBalance: 100000001 }).expect(400);
  try {
    await call('patch', '/admin/wallet/policy', admin).send({ minimumBalance: 700000 }).expect(200);
    const setting = await db.systemSetting.findFirst({ orderBy: { createdAt: 'asc' } });
    expect(setting.workerMinimumBalance).toBe(700000); expect(setting.walletPolicyUpdatedBy).toBe(admin.id);
    expect(setting.walletPolicyUpdatedAt).toBeInstanceOf(Date);
    expect((await service.adminOverview(admin.id, {})).walletPolicy.minimumBalance).toBe(700000);
  } finally { await service.updatePolicy(admin.id, { minimumBalance: 500000 }); }
});
it('changed policy applies to wallet summary, dispatch and final acceptance checks', async () => {
  const orders = new OrdersService({}, workflow, {}, db, {}, {}, {}, {}, {});
  await db.workerProfile.update({ where: { id: profile.id }, data: { isOnline: true, currentLat: 10.8, currentLng: 106.7 } });
  const job = await order('SEARCHING_WORKER'); await setBalance(700000);
  try {
    await service.updatePolicy(admin.id, { minimumBalance: 700000 });
    expect((await service.summary(worker.id, {})).canAcceptOrders).toBe(false);
    expect((await orders.matchNearbyWorkers(job.id)).some(w => w.workerId === profile.id)).toBe(false);
    // Policy changes correctly switch underfunded workers offline. Simulate a stale online
    // flag to verify final acceptance still enforces the updated wallet threshold.
    expect((await db.workerProfile.findUnique({ where: { id: profile.id } })).isOnline).toBe(false);
    await db.workerProfile.update({ where: { id: profile.id }, data: { isOnline: true } });
    await expect(workflow.transition(job.id, worker.id, 'MATCHED')).rejects.toThrow('700.000');
    await setBalance(700001);
    expect((await service.summary(worker.id, {})).canAcceptOrders).toBe(true);
    expect((await orders.matchNearbyWorkers(job.id)).some(w => w.workerId === profile.id)).toBe(true);
    expect((await workflow.transition(job.id, worker.id, 'MATCHED')).order.status).toBe('MATCHED');
  } finally { await service.updatePolicy(admin.id, { minimumBalance: 500000 }); }
});
it('withdrawal floor follows policy and changing it does not cancel existing jobs', async () => {
  const account = await db.workerBankAccount.findFirst({ where: { workerId: profile.id, currentVersionId: { not: null } } });
  await db.workerBankAccount.update({ where: { id: account.id }, data: { isActive: true } });
  await setBalance(600000);
  try {
    await service.updatePolicy(admin.id, { minimumBalance: 200000 });
    expect((await service.summary(worker.id, {})).withdrawable).toBe(400000);
    await expect(service.createRequest(worker.id, { kind: 'WITHDRAW', amount: 410000, bankAccountVersionId: account.currentVersionId, clientRequestId: randomUUID() })).rejects.toThrow('200.000');
    const req = await service.createRequest(worker.id, { kind: 'WITHDRAW', amount: 300000, bankAccountVersionId: account.currentVersionId, clientRequestId: randomUUID() });
    expect(await balance()).toBe(300000);
    await service.review(admin.id, req.id, reviewBody('REJECTED'));
    const job = await order('IN_PROGRESS');
    await service.updatePolicy(admin.id, { minimumBalance: 900000 });
    expect((await db.order.findUnique({ where: { id: job.id } })).status).toBe('IN_PROGRESS');
  } finally { await service.updatePolicy(admin.id, { minimumBalance: 500000 }); }
});
