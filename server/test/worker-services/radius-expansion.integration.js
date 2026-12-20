import { PrismaClient } from '@prisma/client';
import { OrdersService } from '../../src/modules/orders/orders.service';
import { OrderQueueService } from '../../src/modules/orders/order-queue.service';
import { OrderGateway } from '../../src/modules/orders/orders.gateway';
import { assertSvcDisposable } from './disposable.cjs';

// SVC-FIX-01: the real queue job → real matching SQL → real gateway broadcast (fake socket server).
describe('Radius expansion dispatch', () => {
  let db, emitted, orders, queue, cat, svc, customer, w;
  const KM = 1 / 111; // ≈ 1 km in degrees of latitude
  const tag = `rad-${Date.now()}`;
  beforeAll(async () => {
    db = new PrismaClient({ datasourceUrl: assertSvcDisposable(process.env.SVC_DISPOSABLE_DATABASE_URL) });
    emitted = [];
    const gateway = Object.assign(Object.create(OrderGateway.prototype), {
      logger: { log() {} },
      server: { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) },
    });
    orders = Object.assign(Object.create(OrdersService.prototype), { prisma: db, ordersGateway: gateway });
    queue = Object.assign(Object.create(OrderQueueService.prototype), { prisma: db, queue: null, ordersGateway: gateway });
    queue.setExpansionHandler((id, from, to) => orders.expandSearch(id, from, to));
    cat = await db.serviceCategory.create({ data: { name: `Bán kính ${tag}` } });
    svc = await db.service.create({ data: { name: `Sửa máy lạnh ${tag}`, categoryId: cat.id, basePrice: 200000 } });
    customer = await db.user.create({ data: { role: 'CUSTOMER', status: 'ACTIVE' } });
    const worker = async (name, km, approvalStatus = 'APPROVED', isAvailable = true) => {
      const u = await db.user.create({ data: { role: 'WORKER', status: 'ACTIVE', name: `${name} ${tag}` } });
      const p = await db.workerProfile.create({ data: { userId: u.id, approvalStatus: 'APPROVED', isOnline: true, currentLat: 10.8 + km * KM, currentLng: 106.7 } });
      await db.workerService.create({ data: { workerId: p.id, serviceId: svc.id, approvalStatus, isAvailable } });
      await db.workerWallet.create({ data: { workerId: p.id, balance: 1000000 } });
      return p.id;
    };
    w = {
      ringActive: await worker('Vùng mở rộng', 6),
      ringPending: await worker('Chờ duyệt', 6, 'PENDING'),
      ringRejected: await worker('Từ chối', 6, 'REJECTED'),
      ringPaused: await worker('Ngừng nhận', 6.2, 'APPROVED', false),
      tooFar: await worker('Quá xa', 20),
    };
  });
  afterAll(async () => db?.$disconnect());
  beforeEach(() => { emitted.length = 0; });
  const order = (extra = {}) => db.order.create({ data: {
    customerId: customer.id, categoryId: cat.id, serviceId: svc.id, status: 'SEARCHING_WORKER',
    addressText: 'Disposable fixture', lat: 10.8, lng: 106.7, estimatedPrice: 200000, ...extra } });
  const run = (o, currentRadius = 5, attempt = 1) => queue.processJob({ data: { orderId: o.id, attempt, currentRadius } });
  const popups = () => emitted.filter((e) => e.event === 'order.new' && e.room.startsWith('worker:')).map((e) => e.room.slice(7));

  it('1-7: nobody in 5 km; the 5–7 km ring reaches only the approved, available worker', async () => {
    const o = await order();
    expect(await orders.matchNearbyWorkers(o.id, 5)).toEqual([]);
    await run(o);
    expect(popups()).toEqual([w.ringActive]);
    expect(popups()).not.toEqual(expect.arrayContaining([w.ringPending, w.ringRejected, w.ringPaused, w.tooFar]));
    const history = await db.orderStatusHistory.findMany({ where: { orderId: o.id } });
    expect(history.some((h) => h.note.includes('7km'))).toBe(true);
  });

  it('10: no duplicate popup for workers already inside the previous radius, no duplicate admin "order.created"', async () => {
    const o = await order();
    await run(o, 7, 2); // ring (7, 9]: the 6 km worker already got it at the previous step
    expect(popups()).toEqual([]);
    await run(o, 5, 1);
    expect(emitted.filter((e) => e.room === 'admin_orders_room')).toHaveLength(0);
  });

  it('8: an order already taken is not broadcast again', async () => {
    const o = await order({ status: 'MATCHED', workerId: w.ringActive });
    await run(o);
    expect(emitted).toEqual([]);
    expect(await db.orderStatusHistory.count({ where: { orderId: o.id } })).toBe(0);
  });

  it('9: a cancelled order does not expand', async () => {
    const o = await order({ status: 'CANCELLED' });
    await run(o);
    expect(emitted).toEqual([]);
  });

  it('race: an order accepted while matching is not broadcast', async () => {
    const o = await order();
    const realMatch = orders.matchNearbyWorkers.bind(orders);
    const racing = Object.assign(Object.create(OrdersService.prototype), orders, {
      matchNearbyWorkers: async (...args) => {
        const found = await realMatch(...args);
        await db.order.update({ where: { id: o.id }, data: { status: 'MATCHED', workerId: w.ringActive } });
        return found;
      },
    });
    const res = await racing.expandSearch(o.id, 5, 7);
    expect(res).toEqual({ notified: [], skipped: 'ORDER_NOT_SEARCHING' });
    expect(popups()).toEqual([]);
  });

  it('initial creation broadcast still notifies admins (unchanged default)', () => {
    orders.ordersGateway.broadcastNewOrderToWorkers([{ workerId: 'x' }], { id: 'o' });
    expect(emitted.map((e) => e.room)).toEqual(['worker:x', 'admin_orders_room', 'admin_orders_room', 'admin_orders_room']);
  });
});
