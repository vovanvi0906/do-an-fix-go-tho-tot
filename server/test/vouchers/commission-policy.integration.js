import { PrismaClient } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import { AdminFinanceController } from '../../src/modules/admin-operations/admin-finance.controller';
import { AdminCommissionsService } from '../../src/modules/admin-operations/admin-commissions.service';
import { AdminFinanceService } from '../../src/modules/admin-operations/admin-finance.service';
import { AdminFinanceReconcileService } from '../../src/modules/admin-operations/admin-finance-reconcile.service';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../../src/modules/auth/guards/jwt-auth.guard';
import { OrdersService } from '../../src/modules/orders/orders.service';
import { OrderWorkflowService } from '../../src/modules/orders/order-workflow.service';
import { AdminService } from '../../src/modules/admin/admin.service';
const url = process.env.VOUCHER_DISPOSABLE_DATABASE_URL;
if (!url || !/^\/fixgo_voucher_qa_\d+_[a-f0-9]+$/.test(new URL(url).pathname)) throw Error('Disposable financial QA database required.');
const db = new PrismaClient({ datasources: { db: { url } } });
let app, customer, worker, service, orders;
const rate = value => request(app.getHttpServer()).patch('/admin/commissions/policy').set('x-role', 'ADMIN').send({ defaultCommissionRate: value });
const book = () => orders.createOrder(customer.id, { serviceId: service.id, lat: 10, lng: 106, commissionPercent: 1 });
const pay = async order => {
  await db.order.update({ where: { id: order.id }, data: { workerId: worker.id, status: 'AWAITING_PAYMENT' } });
  await orders.orderWorkflowService.transition(order.id, customer.id, 'COMPLETED', { directPayment: 'CASH' });
  return db.payment.findUnique({ where: { orderId: order.id } });
};
beforeAll(async () => {
  customer = await db.user.create({ data: { name: 'Commission QA customer' } });
  const workerUser = await db.user.create({ data: { role: 'WORKER' } });
  worker = await db.workerProfile.create({ data: { userId: workerUser.id } });
  await db.workerWallet.create({ data: { workerId: worker.id, balance: 1000000 } });
  const category = await db.serviceCategory.create({ data: { name: 'Commission QA' } });
  service = await db.service.create({ data: { name: 'Commission QA service', categoryId: category.id, basePrice: 200000 } });
  const gateway = { emitStatusChanged() {}, emitWalletUpdated() {}, broadcastNewOrderToWorkers() {} };
  orders = Object.create(OrdersService.prototype);
  Object.assign(orders, { prisma: db, orderWorkflowService: new OrderWorkflowService(db, gateway),
    orderQueueService: { scheduleRadiusExpansion: async () => {} }, ordersGateway: gateway, matchNearbyWorkers: async () => [] });
  const module = await Test.createTestingModule({ controllers: [AdminFinanceController], providers: [AdminCommissionsService,
    { provide: PrismaService, useValue: db }, { provide: AdminFinanceService, useValue: {} }, { provide: AdminFinanceReconcileService, useValue: {} }] })
    .overrideGuard(JwtAuthGuard).useValue({ canActivate(context) {
      const req = context.switchToHttp().getRequest();
      if (!req.headers['x-role']) throw new UnauthorizedException();
      req.user = { id: customer.id, role: req.headers['x-role'] }; return true;
    } }).compile();
  app = module.createNestApplication();
  SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Commission QA').setVersion('1').build());
  await app.init();
});
afterAll(async () => { await app?.close(); await db.systemSetting.deleteMany({}); await db.$disconnect(); });
it('requires admin rights and validates rates before writing any configuration', async () => {
  await request(app.getHttpServer()).patch('/admin/commissions/policy').send({ defaultCommissionRate: 20 }).expect(401);
  await request(app.getHttpServer()).patch('/admin/commissions/policy').set('x-role', 'CUSTOMER').send({ defaultCommissionRate: 20 }).expect(403);
  for (const value of [-1, 101, 1.234, '20']) await rate(value).expect(400);
  await request(app.getHttpServer()).patch('/admin/commissions/policy').set('x-role', 'ADMIN').send({ defaultCommissionRate: 20, commissionPercent: 1 }).expect(400);
});
it('applies configured rates to new orders and keeps older order snapshots through settlement', async () => {
  await rate(15).expect(200);
  const old = await book();
  await rate(22.5).expect(200);
  const fresh = await book();
  expect(Number(old.commissionPercent)).toBe(15);
  expect(Number(fresh.commissionPercent)).toBe(22.5);
  expect(Number(fresh.commissionRate)).toBe(0.225);
  const summary = await request(app.getHttpServer()).get('/admin/commissions/summary').set('x-role', 'ADMIN').expect(200);
  expect(summary.body.policy).toMatchObject({ configuredRate: 22.5, effectiveOrderRate: 22.5 });
  await rate(0).expect(200);
  const zero = await book();
  expect(Number(zero.commissionPercent)).toBe(0);
  expect(Number((await pay(old)).commissionAmount)).toBe(30000);
  expect(Number((await pay(fresh)).commissionAmount)).toBe(45000);
  const free = await pay(zero);
  expect(Number(free.commissionAmount)).toBe(0);
  expect(Number(free.workerPayoutAmount)).toBe(200000);
});
it('supports 100% and rejects stale policy writes without changing the saved percentage', async () => {
  await rate(100).expect(200);
  const order = await book();
  const paid = await pay(order);
  expect(Number(paid.commissionAmount)).toBe(200000);
  expect(Number(paid.workerPayoutAmount)).toBe(0);
  await request(app.getHttpServer()).patch('/admin/commissions/policy').set('x-role', 'ADMIN')
    .send({ defaultCommissionRate: 10, expectedUpdatedAt: '2000-01-01T00:00:00.000Z' }).expect(409);
  expect(Number((await db.systemSetting.findFirst()).defaultCommissionRate)).toBe(100);
});
it('uses the same zero-percent policy when saved from the general settings page', async () => {
  const admin = Object.create(AdminService.prototype); admin.prisma = db;
  await admin.updateSystemSettings({ defaultCommissionRate: 0 });
  expect(Number((await book()).commissionPercent)).toBe(0);
  await expect(admin.updateSystemSettings({ defaultCommissionRate: -10 })).rejects.toThrow();
  await expect(admin.updateSystemSettings({ defaultCommissionRate: '' })).rejects.toThrow();
});
