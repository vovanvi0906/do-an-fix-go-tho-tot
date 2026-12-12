import { PrismaClient } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { UnauthorizedException } from '@nestjs/common';
import request from 'supertest';
import { AdminVouchersController, VouchersController } from '../../src/modules/vouchers/vouchers.controller';
import { VouchersService } from '../../src/modules/vouchers/vouchers.service';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../../src/modules/auth/guards/jwt-auth.guard';
import { OrdersService } from '../../src/modules/orders/orders.service';
import { OrderWorkflowService } from '../../src/modules/orders/order-workflow.service';

const url = process.env.VOUCHER_DISPOSABLE_DATABASE_URL;
if (!url || !/^\/fixgo_voucher_qa_\d+_[a-f0-9]+$/.test(new URL(url).pathname)) throw Error('Disposable voucher database required.');
const db = new PrismaClient({ datasources: { db: { url } } });
let app, customer, other, worker, category, service, orders, management;
const body = code => ({ code, title: 'Ưu đãi kiểm thử', discountType: 'PERCENTAGE', discountValue: 30,
  minOrderValue: 100000, maxDiscount: 50000, startDate: '2020-01-01T00:00:00.000Z', endDate: '2099-01-01T00:00:00.000Z',
  perUserLimit: 1, usageLimit: 20, firstOrderOnly: false, isActive: true });
const create = (who, code) => orders.createOrder(who.id, { serviceId: service.id, voucherCode: code, lat: 10, lng: 106, addressText: 'QA', estimatedPrice: 1 });
beforeAll(async () => {
  [customer, other] = await Promise.all([db.user.create({ data: { name: 'QA customer' } }), db.user.create({ data: { name: 'QA other' } })]);
  const user = await db.user.create({ data: { role: 'WORKER' } });
  worker = await db.workerProfile.create({ data: { userId: user.id } });
  await db.workerWallet.create({ data: { workerId: worker.id, balance: 1000000 } });
  category = await db.serviceCategory.create({ data: { name: 'QA category' } });
  service = await db.service.create({ data: { categoryId: category.id, name: 'QA service', basePrice: 200000 } });
  const gateway = { emitStatusChanged: jest.fn(), broadcastStatusUpdate: jest.fn(), broadcastNewOrderToWorkers: jest.fn(), emitToUser: jest.fn(), server: { to: () => ({ emit() {} }) } };
  orders = Object.create(OrdersService.prototype);
  Object.assign(orders, { prisma: db, orderWorkflowService: new OrderWorkflowService(db, gateway),
    orderQueueService: { scheduleRadiusExpansion: jest.fn() }, ordersGateway: gateway, matchNearbyWorkers: async () => [] });
  management = new VouchersService(db);
  const module = await Test.createTestingModule({ controllers: [AdminVouchersController, VouchersController],
    providers: [VouchersService, { provide: PrismaService, useValue: db }] })
    .overrideGuard(JwtAuthGuard).useValue({ canActivate(context) {
      const req = context.switchToHttp().getRequest();
      if (!req.headers['x-role']) throw new UnauthorizedException();
      req.user = { id: customer.id, role: req.headers['x-role'] }; return true;
    } }).compile();
  app = module.createNestApplication();
  SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Voucher QA').setVersion('1').build());
  await app.init();
});
afterAll(async () => { await app?.close(); await db.$disconnect(); });
it('protects admin writes and customer previews with role guards and DTO validation', async () => {
  await request(app.getHttpServer()).get('/admin/vouchers').expect(401);
  await request(app.getHttpServer()).post('/admin/vouchers').set('x-role', 'CUSTOMER').send(body('QA_HTTP')).expect(403);
  await request(app.getHttpServer()).post('/admin/vouchers').set('x-role', 'ADMIN').send({ ...body('QA_HTTP'), usedCount: 100 }).expect(400);
  const response = await request(app.getHttpServer()).post('/admin/vouchers').set('x-role', 'ADMIN').send(body('QA_HTTP')).expect(201);
  expect(response.body.data.usedCount).toBe(0);
  await request(app.getHttpServer()).post('/vouchers/preview').set('x-role', 'WORKER').send({ code: 'QA_HTTP', serviceId: service.id }).expect(403);
  const preview = await request(app.getHttpServer()).post('/vouchers/preview').set('x-role', 'CUSTOMER').send({ code: 'qa_http', serviceId: service.id }).expect(201);
  expect(preview.body.data).toMatchObject({ originalAmount: 200000, discountAmount: 50000, payableAmount: 150000, fundedBy: 'FIXGO' });
  expect((await db.voucher.findUnique({ where: { code: 'QA_HTTP' } })).usedCount).toBe(0);
});
it('uses server prices, reserves once per customer, and refunds quota on cancellation', async () => {
  await management.save(null, body('QA_BOOK'));
  const order = await create(customer, ' qa_book ');
  expect(Number(order.estimatedPrice)).toBe(200000);
  expect(Number(order.totalPrice)).toBe(150000);
  expect(Number(order.voucherDiscount)).toBe(50000);
  await expect(create(customer, 'QA_BOOK')).rejects.toThrow('Bạn đã dùng hết');
  await orders.orderWorkflowService.cancel(order.id, 'Khách hủy để thử lại mã', customer.id);
  await orders.orderWorkflowService.cancel(order.id, 'Khách hủy để thử lại mã', customer.id);
  expect((await db.voucher.findUnique({ where: { code: 'QA_BOOK' } })).usedCount).toBe(0);
  await expect(create(customer, 'QA_BOOK')).resolves.toHaveProperty('id');
});
it('does not oversell the last global voucher when two customers submit concurrently', async () => {
  await management.save(null, { ...body('QA_LAST'), usageLimit: 1 });
  const outcomes = await Promise.allSettled([create(customer, 'QA_LAST'), create(other, 'QA_LAST')]);
  expect(outcomes.filter(r => r.status === 'fulfilled')).toHaveLength(1);
  expect((await db.voucher.findUnique({ where: { code: 'QA_LAST' } })).usedCount).toBe(1);
});
it('serializes per-customer quota across simultaneous bookings', async () => {
  await management.save(null, body('QA_DOUBLE'));
  const outcomes = await Promise.allSettled([create(customer, 'QA_DOUBLE'), create(customer, 'QA_DOUBLE')]);
  expect(outcomes.filter(r => r.status === 'fulfilled')).toHaveLength(1);
});
it('rolls back voucher reservation if a later order write fails', async () => {
  await management.save(null, body('QA_ROLLBACK'));
  const before = await db.order.count();
  await expect(orders.createOrder(customer.id, { serviceId: service.id, voucherCode: 'QA_ROLLBACK', lat: 10, lng: 106, imageUrl: { invalid: true } })).rejects.toThrow();
  expect((await db.voucher.findUnique({ where: { code: 'QA_ROLLBACK' } })).usedCount).toBe(0);
  expect(await db.order.count()).toBe(before);
});
it('allows only one first-order voucher when the same new customer tries two different codes', async () => {
  const fresh = await db.user.create({ data: { name: 'QA first order' } });
  await management.save(null, { ...body('QA_FIRST_A'), firstOrderOnly: true });
  await management.save(null, { ...body('QA_FIRST_B'), firstOrderOnly: true });
  const outcomes = await Promise.allSettled([create(fresh, 'QA_FIRST_A'), create(fresh, 'QA_FIRST_B')]);
  expect(outcomes.filter(r => r.status === 'fulfilled')).toHaveLength(1);
});
it('rejects expired, disabled, wrong-category, minimum value and non-first-order vouchers without reserving a use', async () => {
  const cases = [
    ['QA_EXPIRED', { startDate: '2019-01-01T00:00:00.000Z', endDate: '2020-01-01T00:00:00.000Z' }],
    ['QA_DISABLED', { isActive: false }], ['QA_MINIMUM', { minOrderValue: 200001 }], ['QA_FIRST', { firstOrderOnly: true }],
  ];
  const otherCategory = await db.serviceCategory.create({ data: { name: 'QA other category' } });
  cases.push(['QA_CATEGORY', { categoryId: otherCategory.id }]);
  for (const [code, change] of cases) {
    await management.save(null, { ...body(code), ...change });
    await expect(create(customer, code)).rejects.toThrow();
    expect((await db.voucher.findUnique({ where: { code } })).usedCount).toBe(0);
  }
});
it('keeps worker earnings intact and posts the platform subsidy exactly once on direct settlement', async () => {
  await management.save(null, body('QA_SETTLE'));
  const created = await create(customer, 'QA_SETTLE');
  const order = await db.order.update({ where: { id: created.id }, data: { workerId: worker.id, status: 'AWAITING_PAYMENT' } });
  await orders.orderWorkflowService.transition(order.id, customer.id, 'COMPLETED', { directPayment: 'CASH' });
  await orders.orderWorkflowService.transition(order.id, customer.id, 'COMPLETED', { directPayment: 'CASH' });
  expect((await db.order.findUnique({ where: { id: order.id } })).status).toBe('COMPLETED');
  const payment = await db.payment.findUnique({ where: { orderId: order.id } });
  const record = await db.commissionRecord.findUnique({ where: { orderId: order.id } });
  expect(Number(payment.amount)).toBe(150000);
  expect(Number(payment.workerPayoutAmount)).toBe(170000);
  expect(Number(record.grossAmount)).toBe(200000);
  expect(Number(record.commissionAmount)).toBe(30000);
  expect((await db.walletTransaction.findMany({ where: { orderId: order.id, type: 'BONUS' } }))).toHaveLength(1);
  expect(Number((await db.workerWallet.findUnique({ where: { workerId: worker.id } })).balance)).toBe(1020000);
  expect(Number(payment.amount) + 50000 - Number(payment.commissionAmount)).toBe(Number(payment.workerPayoutAmount));
});
it('handles fully covered orders and keeps the reserved discount after admin changes the campaign', async () => {
  const campaign = await management.save(null, { ...body('QA_FULL'), discountValue: 100, maxDiscount: null });
  const created = await create(customer, 'QA_FULL');
  await management.save(campaign.id, { ...body('QA_FULL'), discountValue: 10 });
  const before = Number((await db.workerWallet.findUnique({ where: { workerId: worker.id } })).balance);
  await db.order.update({ where: { id: created.id }, data: { workerId: worker.id, status: 'AWAITING_PAYMENT' } });
  await orders.orderWorkflowService.transition(created.id, customer.id, 'COMPLETED', { directPayment: 'BANK_TRANSFER' });
  expect(Number((await db.payment.findUnique({ where: { orderId: created.id } })).amount)).toBe(0);
  expect(Number((await db.workerWallet.findUnique({ where: { workerId: worker.id } })).balance)).toBe(before + 170000);
});
it('lists current customer-eligible vouchers and omits expired or exhausted personal quotas', async () => {
  const response = await request(app.getHttpServer()).get('/vouchers').set('x-role', 'CUSTOMER').expect(200);
  const codes = response.body.data.map(row => row.code);
  expect(codes).toContain('QA_HTTP');
  expect(codes).not.toContain('QA_EXPIRED');
  expect(codes).not.toContain('QA_DISABLED');
  expect(codes).not.toContain('QA_SETTLE');
  const admin = await request(app.getHttpServer()).get('/admin/vouchers?search=QA_HTTP').set('x-role', 'ADMIN').expect(200);
  expect(admin.body.data.items).toHaveLength(1);
});
