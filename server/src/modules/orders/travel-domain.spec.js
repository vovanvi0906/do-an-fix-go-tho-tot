import {
  validateTravelPoint,
  assertArrival,
  distanceMeters,
} from './travel-domain';
const order = { id: 'o', workerId: 'w', lat: 10.8, lng: 106.7 };
it('rejects inaccurate, invalid, future or stale samples', () => {
  const point = { lat: 10.8, lng: 106.7, accuracy: 20, capturedAt: Date.now() };
  expect(() => validateTravelPoint(point)).not.toThrow();
  for (const patch of [
    { lat: 91 },
    { lat: '10.8' },
    { accuracy: null },
    { accuracy: 101 },
    { capturedAt: Date.now() - 121000 },
    { capturedAt: Date.now() + 31000 },
  ])
    expect(() => validateTravelPoint({ ...point, ...patch })).toThrow();
});
it('requires fresh nearby GPS or an explicit, auditable arrival reason', async () => {
  const db = { orderTravelLocation: { findFirst: jest.fn() } };
  db.orderTravelLocation.findFirst.mockResolvedValue({
    ...order,
    accuracy: 20,
    capturedAt: new Date(),
  });
  await expect(assertArrival(db, order)).resolves.toBeUndefined();
  db.orderTravelLocation.findFirst.mockResolvedValue({
    lat: 10.9,
    lng: 106.7,
    accuracy: 20,
    capturedAt: new Date(),
  });
  await expect(assertArrival(db, order)).rejects.toThrow('200 m');
  await expect(
    assertArrival(db, order, '[ARRIVAL_OVERRIDE] Khách đón ở đầu hẻm'),
  ).resolves.toBeUndefined();
  await expect(assertArrival(db, order, 'Tôi đã tới')).rejects.toThrow();
  expect(distanceMeters(order, { ...order, lat: 10.9 })).toBeGreaterThan(10000);
});
