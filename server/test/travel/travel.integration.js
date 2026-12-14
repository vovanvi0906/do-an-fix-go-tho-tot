import { PrismaClient } from '@prisma/client';
import { OrderTravelService } from '../../src/modules/orders/order-travel.service';
import { assertArrival } from '../../src/modules/orders/travel-domain';
const db = new PrismaClient();
const travel = new OrderTravelService(db);
let customer, stranger, user, worker, order;
beforeAll(async () => {
  customer = await db.user.create({ data: { role: 'CUSTOMER' } });
  stranger = await db.user.create({ data: { role: 'CUSTOMER' } });
  user = await db.user.create({ data: { role: 'WORKER' } });
  worker = await db.workerProfile.create({ data: { userId: user.id } });
  const category = await db.serviceCategory.create({
    data: { name: 'QA travel' },
  });
  order = await db.order.create({
    data: {
      customerId: customer.id,
      workerId: worker.id,
      categoryId: category.id,
      status: 'WORKER_EN_ROUTE',
      lat: 10.8,
      lng: 106.7,
      addressText: 'QA pin',
      estimatedPrice: 100000,
    },
  });
});
afterAll(() => db.$disconnect());
it('persists points, rejects duplicates and older data, and isolates order access', async () => {
  const capturedAt = Date.now();
  const first = await travel.record(user.id, order.id, {
    lat: 10.8,
    lng: 106.7,
    accuracy: 20,
    capturedAt,
  });
  expect(first.accepted).toBe(true);
  expect(
    (
      await travel.record(user.id, order.id, {
        lat: 10.9,
        lng: 106.7,
        accuracy: 20,
        capturedAt: capturedAt - 1,
      })
    ).reason,
  ).toBe('OUT_OF_ORDER');
  const snap = await travel.snapshot(customer.id, order.id);
  expect(snap.history).toHaveLength(1);
  expect(snap.latest.lat).toBe(10.8);
  await expect(travel.snapshot(stranger.id, order.id)).rejects.toThrow(
    'ORDER_ACCESS_DENIED',
  );
  await expect(
    travel.record(customer.id, order.id, {
      lat: 10.8,
      lng: 106.7,
      accuracy: 20,
      capturedAt,
    }),
  ).rejects.toThrow('WORKER_REQUIRED');
  await expect(assertArrival(db, order)).resolves.toBeUndefined();
});
it('serializes concurrent updates and stops collection after arrival/cancellation', async () => {
  await db.orderTravelLocation.updateMany({
    where: { orderId: order.id },
    data: { receivedAt: new Date(Date.now() - 10000) },
  });
  const now = Date.now() + 1;
  const results = await Promise.all([
    travel.record(user.id, order.id, {
      lat: 10.8001,
      lng: 106.7,
      accuracy: 10,
      capturedAt: now,
    }),
    travel.record(user.id, order.id, {
      lat: 10.8002,
      lng: 106.7,
      accuracy: 10,
      capturedAt: now,
    }),
  ]);
  expect(results.filter((r) => r.accepted)).toHaveLength(1);
  expect(
    await db.orderTravelLocation.count({ where: { orderId: order.id } }),
  ).toBe(2);
  await db.order.update({
    where: { id: order.id },
    data: { status: 'ARRIVED' },
  });
  await expect(
    travel.record(user.id, order.id, {
      lat: 10.8,
      lng: 106.7,
      accuracy: 10,
      capturedAt: Date.now() + 2,
    }),
  ).rejects.toThrow('GPS_STAGE_NOT_ALLOWED');
  await db.order.update({
    where: { id: order.id },
    data: { status: 'CANCELLED' },
  });
  await expect(
    travel.record(user.id, order.id, {
      lat: 10.8,
      lng: 106.7,
      accuracy: 10,
      capturedAt: Date.now() + 3,
    }),
  ).rejects.toThrow('GPS_STAGE_NOT_ALLOWED');
});
