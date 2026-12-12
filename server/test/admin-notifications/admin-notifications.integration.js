import { PrismaClient } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import { io } from 'socket.io-client';
import { AdminNotificationsModule } from '../../src/modules/admin-notifications/admin-notifications.module';
import { AdminNotificationsService } from '../../src/modules/admin-notifications/admin-notifications.service';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { JwtStrategy } from '../../src/modules/auth/strategies/jwt.strategy';
import { OrdersService } from '../../src/modules/orders/orders.service';
import { OrderWorkflowService } from '../../src/modules/orders/order-workflow.service';
const url = process.env.ADMIN_INBOX_DISPOSABLE_URL;
if (!url || !/^\/fixgo_admin_inbox_qa_\d+_[a-f0-9]+$/.test(new URL(url).pathname)) throw Error('Disposable admin inbox database required.');
const db = new PrismaClient({ datasources: { db: { url } } });
let app, inbox, a, b, customer, worker, settings, address;
const sockets = [];
const jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
const token = (user, extra = {}) => jwt.sign({ sub: user.id, ...extra }, { expiresIn: '1h' });
const get = user => request(app.getHttpServer()).get('/admin/notifications').auth(token(user), { type: 'bearer' });
const category = () => db.serviceCategory.create({ data: { name: 'QA category' } });
const sections = async () => (await db.adminNotification.findMany()).map(row => row.section).sort();
const waitEvent = (socket, event) => new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(Error('Missing socket event ' + event)), 6000);
  socket.once(event, data => { clearTimeout(timeout); resolve(data); });
});
beforeAll(async () => {
  [a, b, customer] = await Promise.all([
    db.user.create({ data: { role: 'ADMIN', name: 'Admin A' } }), db.user.create({ data: { role: 'ADMIN', name: 'Admin B' } }),
    db.user.create({ data: { name: 'QA customer' } }),
  ]);
  const wu = await db.user.create({ data: { role: 'WORKER' } });
  worker = await db.workerProfile.create({ data: { userId: wu.id } });
  settings = await db.systemSetting.create({ data: {} });
  const module = await Test.createTestingModule({ imports: [AdminNotificationsModule, PassportModule.register({ defaultStrategy: 'jwt' })], providers: [JwtStrategy] })
    .overrideProvider(PrismaService).useValue(db).compile();
  app = module.createNestApplication();
  SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Admin inbox QA').setVersion('1').build());
  await app.listen(0, '127.0.0.1');
  address = `http://127.0.0.1:${app.getHttpServer().address().port}/admin-notifications`;
  inbox = module.get(AdminNotificationsService);
});
beforeEach(async () => {
  await db.systemSetting.update({ where: { id: settings.id }, data: { defaultCommissionRate: 15, workerMinimumBalance: 500000 } });
  await db.adminNotificationRead.deleteMany(); await db.adminNotification.deleteMany();
});
afterEach(() => { sockets.splice(0).forEach(socket => socket.disconnect()); });
afterAll(async () => { await app?.close(); await db.$disconnect(); });
it('requires a current active admin, ignoring forged role claims in a customer token', async () => {
  await request(app.getHttpServer()).get('/admin/notifications').expect(401);
  await get(customer).expect(403);
  await request(app.getHttpServer()).get('/admin/notifications').auth(token(customer, { role: 'ADMIN' }), { type: 'bearer' }).expect(403);
  await get(a).expect(200);
  await request(app.getHttpServer()).post('/admin/notifications/seen').auth(token(a), { type: 'bearer' }).send({ throughSequence: '1', section: 'ai-management' }).expect(400);
});
it('captures committed inserts, updates and deletes, deduplicating rows in a section within one transaction', async () => {
  const cat = await db.$transaction(async tx => {
    const row = await tx.serviceCategory.create({ data: { name: 'QA transaction' } });
    await tx.service.createMany({ data: [{ categoryId: row.id, name: 'A', basePrice: 100000 }, { categoryId: row.id, name: 'B', basePrice: 200000 }] });
    return row;
  });
  expect(await sections()).toEqual(['categories', 'services']);
  const services = await db.service.findMany({ where: { categoryId: cat.id } });
  await db.service.update({ where: { id: services[0].id }, data: { basePrice: 120000 } });
  await db.service.delete({ where: { id: services[1].id } });
  expect(await db.adminNotification.count({ where: { section: 'services' } })).toBe(3);
  const response = await get(a).expect(200);
  expect(response.body.data.bySection).toMatchObject({ categories: 1, services: 3 });
  expect(typeof response.body.data.items[0].sequence).toBe('string');
});
it('does not notify rolled-back mutations or timestamp/GPS-only updates', async () => {
  await expect(db.$transaction(async tx => { await tx.serviceCategory.create({ data: { name: 'Rollback' } }); throw Error('rollback'); })).rejects.toThrow('rollback');
  await db.workerProfile.update({ where: { id: worker.id }, data: { currentLat: 10, currentLng: 106, faceVerifiedAt: new Date() } });
  expect(await db.adminNotification.count()).toBe(0);
  await db.workerProfile.update({ where: { id: worker.id }, data: { fullName: 'Worker updated' } });
  expect(await sections()).toEqual(['workers']);
});
it('keeps read state separate for every admin and clears only the requested section', async () => {
  await category(); await db.user.update({ where: { id: customer.id }, data: { name: 'Customer update' } });
  const feed = await inbox.list(a.id);
  await inbox.markSeen(a.id, { section: 'categories', throughSequence: feed.throughSequence });
  expect((await inbox.list(a.id)).bySection).toEqual({ users: 1 });
  expect((await inbox.list(b.id)).unreadCount).toBe(2);
  const event = await db.adminNotification.findFirst({ where: { section: 'categories' } });
  await inbox.markOne(b.id, event.id); await inbox.markOne(b.id, event.id);
  expect((await inbox.list(b.id)).unreadCount).toBe(1);
  await inbox.markSeen(a.id, { throughSequence: feed.throughSequence });
  expect((await inbox.list(a.id)).unreadCount).toBe(0);
  expect((await inbox.list(b.id)).unreadCount).toBe(1);
});
it('does not clear a new event that arrives after the displayed snapshot', async () => {
  await category(); const first = await inbox.list(a.id);
  await category();
  await inbox.markSeen(a.id, { section: 'categories', throughSequence: first.throughSequence });
  expect((await inbox.list(a.id)).bySection.categories).toBe(1);
});
it('keeps late-committing events unread even if their sequence is below an acknowledged watermark', async () => {
  let release, signal;
  const pause = new Promise(resolve => { release = resolve; });
  const written = new Promise(resolve => { signal = resolve; });
  const slow = db.$transaction(async tx => {
    await tx.serviceCategory.create({ data: { name: 'Slow transaction' } });
    const event = await tx.adminNotification.findFirst({ orderBy: { sequence: 'desc' } });
    signal(event); await pause;
  }, { timeout: 10000 });
  const old = await written;
  try {
    await category(); const newer = await inbox.list(a.id);
    expect(BigInt(newer.throughSequence)).toBeGreaterThan(old.sequence);
    await inbox.markSeen(a.id, { throughSequence: newer.throughSequence });
  } finally { release(); await slow; }
  expect((await inbox.list(a.id)).unreadCount).toBe(1);
});
it('captures orders with their history once, and financial changes in the appropriate sections', async () => {
  const cat = await category(); await db.adminNotification.deleteMany();
  const order = await db.$transaction(async tx => {
    const row = await tx.order.create({ data: { customerId: customer.id, categoryId: cat.id, addressText: 'QA', lat: 10, lng: 106, estimatedPrice: 200000 } });
    await tx.orderStatusHistory.create({ data: { orderId: row.id, status: 'SEARCHING_WORKER' } });
    return row;
  });
  expect(await sections()).toEqual(['orders']);
  expect((await db.adminNotification.findFirst()).title).toBe('Có đơn hàng mới');
  await db.payment.create({ data: { orderId: order.id, amount: 200000 } });
  expect(await sections()).toEqual(['orders', 'payments', 'reports']);
  await db.systemSetting.update({ where: { id: settings.id }, data: { defaultCommissionRate: 22.5 } });
  expect(await sections()).toEqual(['commissions', 'orders', 'payments', 'reports', 'settings']);
});
it('routes disputes to their own section and captures vouchers and feedback', async () => {
  const ticket = await db.supportTicket.create({ data: { ticketCode: 'QA-SUPPORT', requesterId: customer.id, requesterRole: 'CUSTOMER', category: 'DISPUTE', subject: 'QA dispute', description: 'QA', clientRequestId: 'qa-dispute' } });
  expect(await sections()).toEqual(['disputes']);
  await db.supportMessage.create({ data: { ticketId: ticket.id, senderId: customer.id, senderRole: 'CUSTOMER', body: 'Update', clientRequestId: 'qa-message' } });
  expect(await sections()).toEqual(['disputes', 'disputes']);
  await db.voucher.create({ data: { code: 'QA-NOTIFY', title: 'QA', discountValue: 10, endDate: new Date('2099-01-01') } });
  await db.feedback.create({ data: { feedbackCode: 'QA-FB', userId: customer.id, category: 'OTHER', title: 'QA feedback', content: 'QA' } });
  expect(await sections()).toEqual(['disputes', 'disputes', 'feedback', 'vouchers']);
});
it('paginates notifications without duplicate rows', async () => {
  await Promise.all(Array.from({ length: 23 }, () => category()));
  const first = await inbox.list(a.id, { limit: '20' });
  const next = await inbox.list(a.id, { before: first.nextBefore, limit: '20' });
  expect(first.items).toHaveLength(20); expect(first.hasMore).toBe(true);
  expect(next.items).toHaveLength(3); expect(next.hasMore).toBe(false);
  expect(new Set([...first.items, ...next.items].map(row => row.id)).size).toBe(23);
});
it('pushes real committed changes to an authenticated admin socket', async () => {
  const socket = io(address, { auth: { token: token(a) }, transports: ['websocket'], reconnection: false, autoConnect: false }); sockets.push(socket);
  const ready = waitEvent(socket, 'admin:ready'); socket.connect(); await ready;
  const changed = waitEvent(socket, 'admin:changes'); await category();
  expect((await changed).throughSequence).toMatch(/^\d+$/);
});
it('rejects customer sockets and refresh tokens from the admin notification namespace', async () => {
  for (const auth of [{ token: token(customer, { role: 'ADMIN' }) }, { token: token(a, { type: 'refresh' }) },
    { token: jwt.sign({ sub: a.id, exp: Math.floor(Date.now() / 1000) - 1 }) }, {}]) {
    const socket = io(address, { auth, transports: ['websocket'], reconnection: false, autoConnect: false }); sockets.push(socket);
    let ready = false; socket.on('admin:ready', () => { ready = true; });
    const disconnected = waitEvent(socket, 'disconnect'); socket.connect(); await disconnected;
    expect(ready).toBe(false);
  }
});
it('disconnects a previously authorized socket after admin rights are revoked', async () => {
  const socket = io(address, { auth: { token: token(a) }, transports: ['websocket'], reconnection: false, autoConnect: false }); sockets.push(socket);
  const ready = waitEvent(socket, 'admin:ready'); socket.connect(); await ready;
  const disconnected = waitEvent(socket, 'disconnect');
  try {
    await db.user.update({ where: { id: a.id }, data: { role: 'CUSTOMER' } });
    await disconnected;
    await get(a).expect(403);
  } finally { await db.user.update({ where: { id: a.id }, data: { role: 'ADMIN' } }); }
});
it('preserves order cancellation, voucher reimbursement and idempotent settlement with all notification triggers enabled', async () => {
  const cat = await category();
  const service = await db.service.create({ data: { categoryId: cat.id, name: 'Financial regression', basePrice: 200000 } });
  await db.workerWallet.create({ data: { workerId: worker.id, balance: 1000000 } });
  await db.voucher.create({ data: { code: 'QA-ORDER', title: 'Order QA', discountValue: 30, maxDiscount: 50000, endDate: new Date('2099-01-01') } });
  const gateway = { broadcastNewOrderToWorkers() {}, emitStatusChanged() {}, emitWalletUpdated() {} };
  const orders = Object.create(OrdersService.prototype);
  Object.assign(orders, { prisma: db, orderWorkflowService: new OrderWorkflowService(db, gateway),
    ordersGateway: gateway, orderQueueService: { scheduleRadiusExpansion: async () => {} }, matchNearbyWorkers: async () => [] });
  const book = () => orders.createOrder(customer.id, { serviceId: service.id, lat: 10, lng: 106, voucherCode: 'QA-ORDER' });
  const cancelled = await book();
  await orders.orderWorkflowService.cancel(cancelled.id, 'QA cancellation', customer.id);
  expect((await db.voucher.findUnique({ where: { code: 'QA-ORDER' } })).usedCount).toBe(0);
  const order = await book();
  await db.order.update({ where: { id: order.id }, data: { workerId: worker.id, status: 'AWAITING_PAYMENT' } });
  await orders.orderWorkflowService.transition(order.id, customer.id, 'COMPLETED', { directPayment: 'CASH' });
  const before = await db.adminNotification.count();
  await orders.orderWorkflowService.transition(order.id, customer.id, 'COMPLETED', { directPayment: 'CASH' });
  expect(await db.adminNotification.count()).toBe(before);
  const payment = await db.payment.findUnique({ where: { orderId: order.id } });
  expect(Number(payment.amount)).toBe(150000); expect(Number(payment.workerPayoutAmount)).toBe(170000);
  expect(Number((await db.workerWallet.findUnique({ where: { workerId: worker.id } })).balance)).toBe(1020000);
  expect(await sections()).toEqual(expect.arrayContaining(['orders', 'vouchers', 'payments', 'commissions', 'reports']));
});
