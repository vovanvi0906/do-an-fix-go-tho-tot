import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import request from 'supertest';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { RedisService } from '../../src/infrastructure/redis/redis.service';
import { JwtStrategy } from '../../src/modules/auth/strategies/jwt.strategy';
import { JwtAuthGuard } from '../../src/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../src/modules/auth/guards/roles.guard';
import { OtpService } from '../../src/modules/auth/otp.service';
import { EsmsService } from '../../src/modules/auth/esms.service';
import { BankAccountsService } from '../../src/modules/bank-accounts/bank-accounts.service';
import { BankAccountCrypto } from '../../src/modules/bank-accounts/bank-account.crypto';
import { BankAccountOtpService } from '../../src/modules/bank-accounts/bank-account-otp.service';
import {
  BankAccountEvidenceService,
  BANK_EVIDENCE_STORAGE,
} from '../../src/modules/bank-accounts/bank-account-evidence.service';
import { BankAccountNotifier } from '../../src/modules/bank-accounts/bank-account.notifier';
import { BankEarningsService } from '../../src/modules/bank-accounts/bank-earnings.service';
import { BankPrivacyInterceptor } from '../../src/modules/bank-accounts/bank-privacy.interceptor';
import {
  WorkerBankAccountController,
  BanksController,
  AdminBankAccountsController,
  WorkerEarningsController,
} from '../../src/modules/bank-accounts/bank-accounts.controller';
const target = new URL(
  process.env.BANK_DISPOSABLE_DATABASE_URL || 'http://invalid',
);
if (
  !['localhost', '127.0.0.1'].includes(target.hostname) ||
  !/^\/fixgo_bank_disposable_[a-z0-9_]+$/.test(target.pathname)
)
  throw new Error('A new dedicated test DB required.');
const code = '314159',
  base = '/workers/me/bank-accounts',
  admin = '/admin/banking';
const sms = { sendOtpSms: jest.fn(async () => ({})) },
  notifier = { emit: jest.fn() };
const storage = {
  upload: jest.fn(async () => ({})),
  remove: jest.fn(async () => {}),
  signedUrl: jest.fn(() => 'https://evidence.invalid/short-lived-test-url'),
};
let app,
  db,
  redis,
  users = {},
  tokens = {},
  bankId,
  firstId,
  secondId;
const auth = (who) => ({ Authorization: `Bearer ${tokens[who]}` });
const get = async () =>
  (await request(app.getHttpServer()).get(base).set(auth('worker')).expect(200))
    .body.data;
const account = async (id) =>
  (await get()).accounts.find((item) => item.id === id);
const input = (number) => ({
  bankId,
  accountNumber: number || '001234567890',
  holderName: 'DANG VAN AN',
  expectedRevision: 0,
});
async function evidence(who = 'worker') {
  return db.bankAccountEvidence.create({
    data: {
      workerId: users[who].workerProfile.id,
      storageKey: `fixture/${randomUUID()}`,
      fileType: 'image/png',
      fileSize: 100,
      expiresAt: new Date(Date.now() + 86400000),
    },
  });
}
async function challenge(body, action = false, who = 'worker') {
  await redis.del(`bank-otp:cooldown:${users[who].id}`);
  await redis.del(`bank-otp:hourly:${users[who].id}`);
  const res = await request(app.getHttpServer())
    .post(`${base}/${action ? 'action-otp' : 'otp'}`)
    .set(auth(who))
    .send(body)
    .expect(201);
  return {
    ...body,
    challengeId: res.body.data.challengeId,
    code,
    clientRequestId: randomUUID(),
  };
}
const submit = (body) =>
  request(app.getHttpServer()).post(base).set(auth('worker')).send(body);
const actionSubmit = (body) =>
  request(app.getHttpServer())
    .post(`${base}/actions`)
    .set(auth('worker'))
    .send(body);
const review = (id, body) =>
  request(app.getHttpServer())
    .post(`${admin}/versions/${id}/review`)
    .set(auth('admin'))
    .send(body);
const verify = async (id) => {
  const row = await account(id);
  await review(row.latest.id, {
    decision: 'VERIFIED',
    expectedRevision: row.revision,
    ownershipConfirmed: true,
    evidenceReviewNote: 'Đã đối chiếu bằng chứng sở hữu trong môi trường test.',
  }).expect(201);
};
beforeAll(async () => {
  process.env.DATABASE_URL = process.env.BANK_DISPOSABLE_DATABASE_URL;
  process.env.BANK_ACCOUNT_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString(
    'base64',
  );
  const secret = 'bank-integration-test-only-secret-at-least-32';
  process.env.JWT_SECRET = secret;
  const module = await Test.createTestingModule({
    imports: [
      PassportModule.register({ defaultStrategy: 'jwt' }),
      JwtModule.register({ secret }),
    ],
    controllers: [
      WorkerBankAccountController,
      BanksController,
      AdminBankAccountsController,
      WorkerEarningsController,
    ],
    providers: [
      PrismaService,
      RedisService,
      JwtStrategy,
      JwtAuthGuard,
      RolesGuard,
      BankPrivacyInterceptor,
      BankAccountsService,
      BankAccountCrypto,
      BankAccountOtpService,
      BankAccountEvidenceService,
      BankEarningsService,
      { provide: OtpService, useValue: { generateOtp: () => code } },
      { provide: EsmsService, useValue: sms },
      { provide: BankAccountNotifier, useValue: notifier },
      { provide: BANK_EVIDENCE_STORAGE, useValue: storage },
    ],
  }).compile();
  app = module.createNestApplication();
  await app.init();
  db = module.get(PrismaService);
  redis = module.get(RedisService).getClient();
  for (const [i, who] of ['worker', 'other', 'admin', 'customer'].entries()) {
    users[who] = await db.user.create({
      data: {
        role: who === 'other' ? 'WORKER' : who.toUpperCase(),
        name: 'Đặng Văn An',
        phone: `090000000${i}`,
        ...(['worker', 'other'].includes(who)
          ? { workerProfile: { create: { fullName: 'Đặng Văn An' } } }
          : {}),
      },
      include: { workerProfile: true },
    });
    tokens[who] = module.get(JwtService).sign({ sub: users[who].id });
  }
});
afterAll(async () => {
  if (app) await app.close();
});
test('Swagger, authentication, worker/admin roles, and catalog validation', async () => {
  expect(
    SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('Test').build(),
    ).paths[base],
  ).toBeTruthy();
  await request(app.getHttpServer()).get(base).expect(401);
  await request(app.getHttpServer())
    .get(base)
    .set(auth('customer'))
    .expect(403);
  await request(app.getHttpServer())
    .get(`${admin}/reviews`)
    .set(auth('worker'))
    .expect(403);
  const result = await request(app.getHttpServer())
    .post(`${admin}/banks`)
    .set(auth('admin'))
    .send({
      code: 'TESTBANK',
      name: 'Ngân hàng fixture',
      isActive: true,
      accountLengths: [12],
    })
    .expect(201);
  bankId = result.body.data.id;
  expect((await get()).accounts).toEqual([]);
  await request(app.getHttpServer())
    .post(`${base}/otp`)
    .set(auth('worker'))
    .send({ ...input(), userId: users.other.id })
    .expect(400);
});
test('private evidence validates bytes, ownership, expiry and no public storage key', async () => {
  await request(app.getHttpServer())
    .post(`${base}/evidence`)
    .set(auth('worker'))
    .attach('evidence', Buffer.from('not an image'), {
      filename: 'fake.png',
      contentType: 'image/png',
    })
    .expect(400);
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64',
  );
  const uploaded = await request(app.getHttpServer())
    .post(`${base}/evidence`)
    .set(auth('worker'))
    .attach('evidence', png, {
      filename: 'proof.png',
      contentType: 'image/png',
    })
    .expect(201);
  expect(uploaded.body.data.storageKey).toBeUndefined();
  await request(app.getHttpServer())
    .get(`${base}/evidence/${uploaded.body.data.id}`)
    .set(auth('other'))
    .expect(404);
  const proof = await evidence();
  await db.bankAccountEvidence.update({
    where: { id: proof.id },
    data: { expiresAt: new Date(0) },
  });
  await request(app.getHttpServer())
    .get(`${base}/evidence/${proof.id}`)
    .set(auth('worker'))
    .expect(410);
});
test('OTP purpose, owner, payload, cooldown, expiry, max attempts are enforced', async () => {
  const proof = await evidence();
  const body = { ...input(), evidenceId: proof.id };
  const otp = await challenge(body);
  expect(sms.sendOtpSms).toHaveBeenLastCalledWith(
    users.worker.phone,
    code,
    'bank-account-change',
  );
  expect(await redis.get(`otp:phone:${users.worker.phone}`)).toBeNull();
  expect(
    await redis.get(`bank-otp:challenge:${otp.challengeId}`),
  ).not.toContain(body.accountNumber);
  await request(app.getHttpServer())
    .post(`${base}/otp`)
    .set(auth('worker'))
    .send(body)
    .expect(400);
  await request(app.getHttpServer())
    .post(base)
    .set(auth('other'))
    .send(otp)
    .expect(400);
  await submit({ ...otp, accountNumber: '991234567890' }).expect(400);
  for (let i = 0; i < 5; i++)
    await submit({ ...otp, code: '000000' }).expect(400);
  await submit(otp).expect(400);
  const expired = await challenge(body);
  await redis.del(`bank-otp:challenge:${expired.challengeId}`);
  await submit(expired).expect(400);
});
test('atomic idempotency, leading zero preservation, masking, encryption and post-commit dedupe', async () => {
  const proof = await evidence(),
    otp = await challenge({ ...input(), evidenceId: proof.id });
  notifier.emit.mockClear();
  const results = await Promise.all([submit(otp), submit(otp)]);
  expect(results.map((row) => row.status)).toEqual([201, 201]);
  const state = await get();
  expect(state.accounts).toHaveLength(1);
  firstId = state.accounts[0].id;
  const row = state.accounts[0].latest;
  expect(JSON.stringify(state)).not.toContain(otp.accountNumber);
  const stored = await db.workerBankAccountVersion.findUnique({
    where: { id: row.id },
  });
  expect(stored.encryptedAccountNumber).not.toContain(otp.accountNumber);
  const emitted = notifier.emit.mock.calls.flatMap((call) => call[1]);
  expect(emitted).toHaveLength(1);
  expect(emitted[0].eventId).toBeTruthy();
  const revealed = await request(app.getHttpServer())
    .post(`${admin}/versions/${row.id}/reveal`)
    .set(auth('admin'))
    .expect(201);
  expect(revealed.body.data.accountNumber).toBe('001234567890');
  await request(app.getHttpServer())
    .post(`${admin}/versions/${row.id}/reveal`)
    .set(auth('worker'))
    .expect(403);
  expect(
    (await request(app.getHttpServer()).get(base).set(auth('worker'))).headers[
      'cache-control'
    ],
  ).toBe('no-store');
});
test('manual verification rejects absent evidence or missing review notes; concurrent approvals conflict', async () => {
  const row = await account(firstId);
  await review(row.latest.id, {
    decision: 'VERIFIED',
    ownershipConfirmed: true,
    expectedRevision: row.revision,
  }).expect(400);
  const payload = {
    decision: 'VERIFIED',
    ownershipConfirmed: true,
    expectedRevision: row.revision,
    evidenceReviewNote: 'Đã đối chiếu ảnh bằng chứng trong fixture.',
  };
  const proof = await db.bankAccountEvidence.findUnique({
    where: { versionId: row.latest.id },
  });
  await db.bankAccountEvidence.update({
    where: { id: proof.id },
    data: { versionId: null },
  });
  await review(row.latest.id, payload).expect(400);
  await db.bankAccountEvidence.update({
    where: { id: proof.id },
    data: { versionId: row.latest.id },
  });
  const result = await Promise.all([
    review(row.latest.id, payload),
    review(row.latest.id, payload),
  ]);
  expect(result.map((row) => row.status).sort()).toEqual([201, 409]);
  expect((await account(firstId)).current.verificationMethod).toBe(
    'MANUAL_EVIDENCE_REVIEW',
  );
  const detail = await request(app.getHttpServer())
    .get(`${admin}/versions/${row.latest.id}`)
    .set(auth('admin'))
    .expect(200);
  await request(app.getHttpServer())
    .get(`${admin}/evidence/${detail.body.data.version.evidenceId}`)
    .set(auth('admin'))
    .expect(200);
});
test('duplicate bank identity and max-active limit are serialized under concurrent additions', async () => {
  const proof = await evidence();
  await request(app.getHttpServer())
    .post(`${base}/otp`)
    .set(auth('worker'))
    .send({ ...input(), evidenceId: proof.id })
    .expect(409);
  await submit(
    await challenge({ ...input('112345678901'), evidenceId: proof.id }),
  ).expect(201);
  secondId = (await get()).accounts.find((row) => row.id !== firstId).id;
  const c = await challenge({
      ...input('223456789012'),
      evidenceId: (await evidence()).id,
    }),
    d = await challenge({
      ...input('334567890123'),
      evidenceId: (await evidence()).id,
    });
  const results = await Promise.all([submit(c), submit(d)]);
  expect(results.map((row) => row.status).sort()).toEqual([201, 409]);
  expect((await get()).accounts.filter((row) => row.isActive)).toHaveLength(3);
});
test('unverified default rejected, verified default is unique, default deactivation leaves none', async () => {
  const pending = await account(secondId);
  await request(app.getHttpServer())
    .post(`${base}/action-otp`)
    .set(auth('worker'))
    .send({
      accountId: secondId,
      action: 'DEFAULT',
      expectedRevision: pending.revision,
    })
    .expect(400);
  await verify(secondId);
  const first = await account(firstId),
    second = await account(secondId);
  const a = await challenge(
      {
        accountId: firstId,
        action: 'DEFAULT',
        expectedRevision: first.revision,
      },
      true,
    ),
    b = await challenge(
      {
        accountId: secondId,
        action: 'DEFAULT',
        expectedRevision: second.revision,
      },
      true,
    );
  const results = await Promise.all([actionSubmit(a), actionSubmit(b)]);
  expect(
    results.filter((row) => row.status === 201).length,
  ).toBeGreaterThanOrEqual(1);
  const defaults = (await get()).accounts.filter((row) => row.isDefault);
  expect(defaults).toHaveLength(1);
  const selected = defaults[0];
  await actionSubmit(
    await challenge(
      {
        accountId: selected.id,
        action: 'DEACTIVATE',
        expectedRevision: selected.revision,
      },
      true,
    ),
  ).expect(201);
  expect((await get()).accounts.filter((row) => row.isDefault)).toHaveLength(0);
  expect((await account(selected.id)).isActive).toBe(false);
  const otherId = selected.id === firstId ? secondId : firstId;
  await request(app.getHttpServer())
    .get(`${base}/${otherId}`)
    .set(auth('other'))
    .expect(404);
});
test('new version and rejection keep previous verified payload; stale review cannot mutate history', async () => {
  const active = (await get()).accounts.find(
    (row) => row.isActive && row.current,
  );
  const oldId = active.current.id;
  const otp = await challenge({
    ...input('445678901234'),
    accountId: active.id,
    expectedRevision: active.revision,
    evidenceId: (await evidence()).id,
  });
  await submit(otp).expect(201);
  const next = await account(active.id);
  expect(next.current.id).toBe(oldId);
  await review(next.latest.id, {
    decision: 'REJECTED',
    expectedRevision: next.revision,
  }).expect(400);
  await review(next.latest.id, {
    decision: 'REJECTED',
    expectedRevision: next.revision,
    reason: 'Cần đối chiếu lại tên chủ tài khoản.',
  }).expect(201);
  expect((await account(active.id)).current.id).toBe(oldId);
  await review(next.latest.id, {
    decision: 'VERIFIED',
    ownershipConfirmed: true,
    evidenceReviewNote: 'Đã đối chiếu bằng chứng.',
    expectedRevision: next.revision,
  }).expect(409);
});
test('durable bank notifications are owner-scoped and never contain full account numbers', async () => {
  const own = await request(app.getHttpServer())
    .get(`${base}/events`)
    .set(auth('worker'))
    .expect(200);
  const other = await request(app.getHttpServer())
    .get(`${base}/events`)
    .set(auth('other'))
    .expect(200);
  expect(own.body.data.items.length).toBeGreaterThan(0);
  expect(other.body.data.items).toHaveLength(0);
  expect(JSON.stringify(own.body)).not.toContain('001234567890');
});
test('earnings sums all matching recorded payments across pages; no payout or wallet mutation', async () => {
  const category = await db.serviceCategory.create({
    data: { name: 'Fixture category' },
  });
  for (let i = 0; i < 55; i++)
    await db.order.create({
      data: {
        customerId: users.customer.id,
        workerId: users.worker.workerProfile.id,
        categoryId: category.id,
        status: 'COMPLETED',
        addressText: 'Fixture',
        lat: 0,
        lng: 0,
        estimatedPrice: '100000',
        payment: {
          create: {
            amount: '100000',
            commissionAmount: '15000',
            workerPayoutAmount: '85000',
            status: 'PAID',
            paidAt: new Date('2026-11-20T00:00:00Z'),
            method: i % 2 ? 'CASH' : 'RECORDED_TEST',
          },
        },
      },
    });
  const result = await request(app.getHttpServer())
    .get('/workers/me/earnings')
    .set(auth('worker'))
    .query({ from: '2026-11-01', to: '2026-12-01', page: 2 })
    .expect(200);
  expect(result.body.data.summary.net).toBe('4675000');
  expect(result.body.data.pagination.total).toBe(55);
  expect(result.body.data.data).toHaveLength(20);
  expect(result.body.data.payoutSupported).toBe(false);
  expect(await db.walletTransaction.count()).toBe(0);
});

test('self-declared account saves and updates without proof, OTP or phone; retries remain idempotent', async () => {
  await db.user.update({ where: { id: users.other.id }, data: { phone: null } });
  const body = { ...input('667890123456'), clientRequestId: randomUUID() };
  const save = value => request(app.getHttpServer()).post(base).set(auth('other')).send(value);
  const first = await save(body).expect(201);
  const saved = first.body.data.accounts[0];
  expect(saved.latest.status).toBe('PENDING');
  expect(saved.latest.verificationMethod).toBeNull();
  expect(saved.current).toBeNull();
  expect(JSON.stringify(first.body)).not.toContain(body.accountNumber);
  await save(body).expect(201);
  expect(await db.workerBankAccountVersion.count({ where: { bankAccountId: saved.id } })).toBe(1);
  const updated = await save({ ...body, accountId: saved.id, accountNumber: '778901234567', expectedRevision: saved.revision, clientRequestId: randomUUID() }).expect(201);
  expect(updated.body.data.accounts[0].latest.status).toBe('PENDING');
  expect(updated.body.data.accounts[0].latest.verificationMethod).toBeNull();
  expect(await db.workerBankAccountVersion.count({ where: { bankAccountId: saved.id } })).toBe(2);
});
