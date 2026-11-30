import { boot, statusOf } from './harness';

describe('Worker service registration (real PostgreSQL + HTTP + JWT)', () => {
  let h;
  beforeAll(async () => { h = await boot(`reg-${Date.now()}`); });
  afterAll(async () => { await h?.app.close(); await h?.db.$disconnect(); });
  const mine = (u) => h.call('get', '/workers/me/services', u).expect(200);
  const requestIds = (u, serviceIds) => h.call('post', '/workers/me/service-requests', u).send({ serviceIds });

  it('TC-16/17: requires a WORKER session for worker endpoints and ADMIN for review', async () => {
    await h.call('get', '/workers/me/services').expect(401);
    await h.call('get', '/workers/me/services', h.customer).expect(403);
    await h.call('get', '/workers/me/services', h.admin1).expect(403);
    await h.call('get', '/admin/worker-service-requests', h.wa).expect(403);
    await h.call('patch', '/admin/worker-service-requests/x/approve', h.wa).send({}).expect(403);
  });

  it('TC-03: shows real registered services with derived status and summary', async () => {
    const res = await mine(h.wa);
    expect(res.body).toMatchObject({ profileApprovalStatus: 'APPROVED', canRequest: true, summary: { ACTIVE: 1, PENDING: 0 } });
    expect(res.body.data[0]).toMatchObject({ serviceId: h.s.clean.id, status: 'ACTIVE', category: { id: h.cat.id }, target: { name: 'Máy lạnh' } });
  });

  it('TC-04/05: APPROVED worker adds services additively as PENDING; profile stays APPROVED', async () => {
    const res = await requestIds(h.wa, [h.s.fix.id, h.s.maintain.id]).expect(201);
    expect(res.body).toMatchObject({ requestedCount: 2, status: 'PENDING' });
    const after = await mine(h.wa);
    expect(statusOf(after, h.s.clean.id)).toBe('ACTIVE');
    expect(statusOf(after, h.s.fix.id)).toBe('PENDING');
    expect((await h.db.workerProfile.findUnique({ where: { id: h.wa.profile.id } })).approvalStatus).toBe('APPROVED');
    const audits = await h.db.workerServiceAudit.findMany({ where: { workerId: h.wa.profile.id } });
    expect(audits.map((a) => a.action).sort()).toEqual(['REQUESTED', 'REQUESTED']);
  });

  it('TC-06/07/08/09: rejects duplicates, unknown, disabled and non-offered services', async () => {
    expect((await requestIds(h.wa, [h.s.clean.id]).expect(409)).body.code).toBe('WORKER_SERVICE_DUPLICATE');
    await requestIds(h.wa, [h.s.fix.id]).expect(409);
    await requestIds(h.wa, ['00000000-0000-4000-8000-000000000000']).expect(400);
    await requestIds(h.wa, [h.s.disabled.id]).expect(400);
    await requestIds(h.wa, [h.s.oldTarget.id]).expect(400);
    await requestIds(h.wa, [h.s.noTarget.id, h.s.noTarget.id]).expect(400);
    await requestIds(h.wa, []).expect(400);
    await h.call('post', '/workers/me/service-requests', h.wa).send({ serviceIds: [h.s.noTarget.id], workerId: h.wb.profile.id }).expect(400);
    expect(await h.db.workerService.count({ where: { workerId: h.wa.profile.id } })).toBe(3);
  });

  it('TC-24: concurrent duplicate submissions create exactly one registration', async () => {
    const results = await Promise.all([1, 2, 3].map(() => requestIds(h.wb, [h.s.noTarget.id])));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(await h.db.workerService.count({ where: { workerId: h.wb.profile.id, serviceId: h.s.noTarget.id } })).toBe(1);
  });

  it('non-approved profiles must use the initial application flow', async () => {
    expect((await requestIds(h.wd, [h.s.fix.id]).expect(409)).body.code).toBe('PROFILE_NOT_APPROVED');
    const res = await mine(h.wd);
    expect(res.body.canRequest).toBe(false);
  });

  it('catalog lists only offered services with my status; registered ones are not selectable', async () => {
    const res = await h.call('get', '/workers/me/service-catalog', h.wa).expect(200);
    const ids = res.body.data.map((x) => x.id);
    expect(ids).not.toContain(h.s.disabled.id);
    expect(ids).not.toContain(h.s.oldTarget.id);
    const byId = Object.fromEntries(res.body.data.map((x) => [x.id, x]));
    expect(byId[h.s.clean.id]).toMatchObject({ selectable: false, registration: { status: 'ACTIVE' } });
    expect(byId[h.s.fix.id]).toMatchObject({ selectable: false, registration: { status: 'PENDING' } });
    expect(byId[h.s.noTarget.id]).toMatchObject({ selectable: true, registration: null, target: null });
  });

  it('TC-14/15/16: pause and resume only my APPROVED services, keeping the review result', async () => {
    const list = await mine(h.wa);
    const clean = list.body.data.find((x) => x.serviceId === h.s.clean.id);
    const pending = list.body.data.find((x) => x.serviceId === h.s.fix.id);
    const off = await h.call('patch', `/workers/me/services/${clean.id}/availability`, h.wa).send({ isAvailable: false }).expect(200);
    expect(off.body).toMatchObject({ changed: true, item: { status: 'INACTIVE', approvalStatus: 'APPROVED' }, activeCount: 0 });
    expect(off.body.warning).toMatch(/không còn dịch vụ/);
    const replay = await h.call('patch', `/workers/me/services/${clean.id}/availability`, h.wa).send({ isAvailable: false }).expect(200);
    expect(replay.body.changed).toBe(false);
    await h.call('patch', `/workers/me/services/${pending.id}/availability`, h.wa).send({ isAvailable: false }).expect(409);
    await h.call('patch', `/workers/me/services/${clean.id}/availability`, h.wb).send({ isAvailable: true }).expect(404);
    await h.call('patch', `/workers/me/services/${clean.id}/availability`, h.wa).send({ isAvailable: 'yes' }).expect(400);
    // A worker can never set review fields: unknown fields are rejected, not ignored.
    await h.call('patch', `/workers/me/services/${pending.id}/availability`, h.wa).send({ isAvailable: true, approvalStatus: 'APPROVED' }).expect(400);
    expect((await h.db.workerService.findUnique({ where: { id: pending.id } })).approvalStatus).toBe('PENDING');
    const on = await h.call('patch', `/workers/me/services/${clean.id}/availability`, h.wa).send({ isAvailable: true }).expect(200);
    expect(on.body.item.status).toBe('ACTIVE');
    const actions = (await h.db.workerServiceAudit.findMany({ where: { workerServiceId: clean.id } })).map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['DEACTIVATED', 'REACTIVATED']));
    expect(actions.filter((a) => a === 'DEACTIVATED')).toHaveLength(1);
  });

  it('cannot reactivate a service the platform stopped offering', async () => {
    const row = await h.db.workerService.findFirst({ where: { workerId: h.wb.profile.id, serviceId: h.s.clean.id } });
    await h.call('patch', `/workers/me/services/${row.id}/availability`, h.wb).send({ isAvailable: false }).expect(200);
    await h.db.service.update({ where: { id: h.s.clean.id }, data: { isActive: false } });
    const res = await h.call('patch', `/workers/me/services/${row.id}/availability`, h.wb).send({ isAvailable: true }).expect(409);
    expect(res.body.code).toBe('WORKER_SERVICE_NOT_REACTIVATABLE');
    expect(statusOf(await mine(h.wb), h.s.clean.id)).toBe('DISABLED');
    await h.db.service.update({ where: { id: h.s.clean.id }, data: { isActive: true } });
  });
});
