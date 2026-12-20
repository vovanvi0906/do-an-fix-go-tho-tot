import { boot } from './harness';
import { OrdersService } from '../../src/modules/orders/orders.service';
import { OrderWorkflowService } from '../../src/modules/orders/order-workflow.service';
import { WorkersService } from '../../src/modules/workers/workers.service';
import { AdminService } from '../../src/modules/admin/admin.service';

// Real matching SQL, real accept transaction and the real initial-application code paths.
describe('Dispatch eligibility + initial application regression', () => {
  let h, orders, workflow, workers, admin;
  const quiet = new Proxy({}, { get: () => () => {} });
  beforeAll(async () => {
    h = await boot(`dsp-${Date.now()}`);
    orders = Object.assign(Object.create(OrdersService.prototype), { prisma: h.db });
    workflow = new OrderWorkflowService(h.db, quiet, { enabled: () => false });
    workers = Object.assign(Object.create(WorkersService.prototype), { prisma: h.db, adminGateway: null, faceCore: { enabled: () => false } });
    admin = Object.assign(Object.create(AdminService.prototype), { prisma: h.db, adminGateway: null });
  });
  afterAll(async () => { await h?.app.close(); await h?.db.$disconnect(); });
  const order = (serviceId) => h.db.order.create({ data: {
    customerId: h.customer.id, categoryId: h.cat.id, serviceId, status: 'SEARCHING_WORKER',
    addressText: 'Disposable fixture', lat: 10.8005, lng: 106.7005, estimatedPrice: 200000 } });
  const matched = async (o) => (await orders.matchNearbyWorkers(o.id, 5)).map((w) => w.workerId);
  const setRow = (worker, serviceId, data) => h.db.workerService.updateMany({ where: { workerId: worker.profile.id, serviceId }, data });

  it('does not dispatch an approved service until the worker wallet meets the current policy', async () => {
    const user = await h.db.user.create({ data: { role: 'WORKER' } });
    const profile = await h.db.workerProfile.create({ data: { userId: user.id, approvalStatus: 'APPROVED', isOnline: true, currentLat: 10.8, currentLng: 106.7 } });
    await h.db.workerService.create({ data: { workerId: profile.id, serviceId: h.s.clean.id, approvalStatus: 'APPROVED' } });
    await h.db.workerWallet.create({ data: { workerId: profile.id, balance: 0 } });
    const pending = await order(h.s.clean.id);
    expect(await matched(pending)).not.toContain(profile.id);
    await h.db.workerWallet.update({ where: { workerId: profile.id }, data: { balance: 1000000 } });
    expect(await matched(pending)).toContain(profile.id);
  });

  it('TC-21: an ACTIVE approved service is dispatched and can be accepted', async () => {
    const o = await order(h.s.clean.id);
    expect(await matched(o)).toEqual(expect.arrayContaining([h.wa.profile.id, h.wb.profile.id]));
    const res = await workflow.transition(o.id, h.wa.id, 'MATCHED');
    expect(res.order.workerId).toBe(h.wa.profile.id);
  });

  it('dispatches an approved service even when legacy category IDs no longer exist', async () => {
    await h.db.workerProfile.update({ where: { id: h.wb.profile.id }, data: { serviceCategoryIds: ['deleted-legacy-category'] } });
    const o = await order(h.s.clean.id);
    expect(await matched(o)).toContain(h.wb.profile.id);
    // A stale category never grants access to another, unapproved service.
    const notRegistered = await order(h.s.maintain.id);
    expect(await matched(notRegistered)).not.toContain(h.wb.profile.id);
  });

  it('TC-18/19/20: PENDING, REJECTED and INACTIVE services are neither dispatched nor acceptable', async () => {
    await h.db.workerService.create({ data: { workerId: h.wb.profile.id, serviceId: h.s.fix.id, approvalStatus: 'PENDING' } });
    const pendingOrder = await order(h.s.fix.id);
    expect(await matched(pendingOrder)).not.toContain(h.wb.profile.id);
    await expect(workflow.transition(pendingOrder.id, h.wb.id, 'MATCHED')).rejects.toThrow('WORKER_SERVICE_NOT_ELIGIBLE');
    await setRow(h.wb, h.s.fix.id, { approvalStatus: 'REJECTED' });
    expect(await matched(pendingOrder)).not.toContain(h.wb.profile.id);
    await setRow(h.wb, h.s.fix.id, { approvalStatus: 'APPROVED', isAvailable: false });
    expect(await matched(pendingOrder)).not.toContain(h.wb.profile.id);
    await expect(workflow.transition(pendingOrder.id, h.wb.id, 'MATCHED')).rejects.toThrow('WORKER_SERVICE_NOT_ELIGIBLE');
    await setRow(h.wb, h.s.fix.id, { isAvailable: true });
    expect(await matched(pendingOrder)).toContain(h.wb.profile.id);
  });

  it('a service disabled by the platform after dispatch cannot be accepted', async () => {
    const o = await order(h.s.fix.id);
    expect(await matched(o)).toContain(h.wb.profile.id);
    await h.db.service.update({ where: { id: h.s.fix.id }, data: { isActive: false } });
    await expect(workflow.transition(o.id, h.wb.id, 'MATCHED')).rejects.toThrow('WORKER_SERVICE_NOT_ELIGIBLE');
    await h.db.service.update({ where: { id: h.s.fix.id }, data: { isActive: true } });
  });

  it('TC-22/23: pausing services keeps accepted jobs untouched; go-online then requires an active service', async () => {
    const accepted = await h.db.order.findFirst({ where: { workerId: h.wa.profile.id } });
    const rows = await h.db.workerService.findMany({ where: { workerId: h.wa.profile.id } });
    for (const r of rows) await h.call('patch', `/workers/me/services/${r.id}/availability`, h.wa).send({ isAvailable: false }).expect(200);
    const after = await h.db.order.findUnique({ where: { id: accepted.id } });
    expect(after).toMatchObject({ status: 'MATCHED', workerId: h.wa.profile.id });
    expect((await h.db.workerProfile.findUnique({ where: { id: h.wa.profile.id } })).isOnline).toBe(true); // not toggled
    await expect(workers.updateAvailability(h.wa.id, { isOnline: true, lat: 10.8, lng: 106.7 })).rejects.toThrow(/chưa có dịch vụ nào đang hoạt động/);
  });

  it('TC-01/02: DRAFT and REJECTED applications still save services (as PENDING) via the legacy PUT', async () => {
    await workers.updateServices(h.wd.id, { serviceIds: [h.s.clean.id, h.s.fix.id] });
    await workers.updateServices(h.wr.id, { serviceIds: [h.s.clean.id] });
    const draft = await h.db.workerService.findMany({ where: { workerId: h.wd.profile.id } });
    expect(draft.map((r) => r.approvalStatus)).toEqual(['PENDING', 'PENDING']);
    await expect(workers.updateServices(h.wa.id, { serviceIds: [] })).rejects.toThrow(/Dịch vụ của tôi/);
    expect(await h.db.workerService.count({ where: { workerId: h.wa.profile.id } })).toBeGreaterThan(0);
  });

  it('profile approval approves the application services, but never a separate request of an APPROVED partner', async () => {
    await admin.approveWorker(h.wd.profile.id, h.admin1.id);
    const rows = await h.db.workerService.findMany({ where: { workerId: h.wd.profile.id } });
    expect(rows.every((r) => r.approvalStatus === 'APPROVED' && r.reviewedById === h.admin1.id)).toBe(true);
    expect(await h.db.workerServiceAudit.count({ where: { workerId: h.wd.profile.id, action: 'PROFILE_APPROVED' } })).toBe(2);
    await h.call('post', '/workers/me/service-requests', h.wd).send({ serviceIds: [h.s.maintain.id] }).expect(201);
    await admin.approveWorker(h.wd.profile.id, h.admin1.id); // re-approval of an APPROVED profile
    const extra = await h.db.workerService.findFirst({ where: { workerId: h.wd.profile.id, serviceId: h.s.maintain.id } });
    expect(extra.approvalStatus).toBe('PENDING');
  });
});
